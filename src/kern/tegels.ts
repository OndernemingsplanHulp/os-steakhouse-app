/**
 * Tegels van het startscherm (SPEC §13.29): de beheerder kiest per tegel voor welke rollen hij
 * verborgen is. Verbergen beperkt alleen: een verborgen onderdeel is voor die rol ook dicht
 * (pagina's, acties en downloads). De beheerder ziet altijd alles. Alleen de beheerder stelt in.
 */
import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { startschermTegel, vestiging } from "@/kern/db/schema";
import { withGebruiker, type Tx } from "@/kern/db/withGebruiker";
import { GeenToegangFout, isBeheerder, type Rol, type RolToewijzing } from "@/kern/rechten";
import { rolToewijzingen } from "@/kern/rechten/toewijzingen";

export const TEGELS = ["inklokken", "handboek", "taken", "registraties"] as const;
export type Tegel = (typeof TEGELS)[number];
export const TEGEL_NAAM: Record<Tegel, string> = {
  inklokken: "Inklokken (Nostradamus)",
  handboek: "Handboek",
  taken: "Taken & checklists",
  registraties: "Registraties",
};
/** Rollen waarvoor je een tegel kunt verbergen (de beheerder ziet altijd alles). */
export const VERBERGBARE_ROLLEN = ["vestigingsmanager", "medewerker"] as const satisfies readonly Rol[];

async function instellingen(tx: Tx): Promise<Map<string, Rol[]>> {
  const rijen = await tx.select().from(startschermTegel);
  return new Map(rijen.map((r) => [r.sleutel, r.verborgenVoor]));
}

/** Zichtbaar als minstens één rol van de gebruiker de tegel niet verborgen heeft. */
function zichtbaarVoor(t: readonly RolToewijzing[], verborgen: readonly Rol[] | undefined): boolean {
  return isBeheerder(t) || t.some((x) => !(verborgen ?? []).includes(x.rol));
}

/** Welke tegels de gebruiker ziet. */
export async function zichtbareTegels(tx: Tx, gebruikerId: string): Promise<Set<Tegel>> {
  const t = await rolToewijzingen(tx, gebruikerId);
  const inst = await instellingen(tx);
  return new Set(TEGELS.filter((k) => zichtbaarVoor(t, inst.get(k))));
}

/** Gooit `GeenToegangFout` als het onderdeel voor alle rollen van de gebruiker verborgen is. */
export async function vereisOnderdeel(gebruikerId: string, tegel: Tegel): Promise<void> {
  const zichtbaar = await withGebruiker(gebruikerId, (tx) => zichtbareTegels(tx, gebruikerId));
  if (!zichtbaar.has(tegel)) throw new GeenToegangFout();
}

/** Mag de gebruiker het onderdeel openen? (voor pagina's: `false` → "niet gevonden") */
export async function magOnderdeel(gebruikerId: string, tegel: Tegel): Promise<boolean> {
  return vereisOnderdeel(gebruikerId, tegel).then(
    () => true,
    () => false,
  );
}

/** Startscherm: zichtbare tegels en de Nostradamus-links van de eigen vestigingen. */
export async function startscherm(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const tegels = await zichtbareTegels(tx, gebruikerId);
    // RLS: alleen vestigingen waarop de gebruiker een rol heeft (beheerder: alle).
    const inklokken = tegels.has("inklokken")
      ? (
          await tx
            .select({ naam: vestiging.naam, url: vestiging.nostradamusUrl })
            .from(vestiging)
            .where(eq(vestiging.actief, true))
            .orderBy(asc(vestiging.naam))
        ).flatMap((v) => (v.url ? [{ naam: v.naam, url: v.url }] : []))
      : [];
    return { tegels, inklokken };
  });
}

// ---------------------------------------------------------------- beheer (alleen beheerder)

async function vereisBeheerder(tx: Tx, gebruikerId: string) {
  if (!isBeheerder(await rolToewijzingen(tx, gebruikerId))) throw new GeenToegangFout();
}

export async function tegelBeheer(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    if (!isBeheerder(await rolToewijzingen(tx, gebruikerId))) return null;
    const inst = await instellingen(tx);
    const vestigingen = await tx
      .select({ id: vestiging.id, naam: vestiging.naam, nostradamusUrl: vestiging.nostradamusUrl })
      .from(vestiging)
      .where(eq(vestiging.actief, true))
      .orderBy(asc(vestiging.naam));
    return { tegels: TEGELS.map((k) => ({ sleutel: k, naam: TEGEL_NAAM[k], verborgenVoor: inst.get(k) ?? [] })), vestigingen };
  });
}

const tegelInvoer = z.object({ sleutel: z.enum(TEGELS), verborgenVoor: z.array(z.enum(VERBERGBARE_ROLLEN)).max(2) });

export async function zetTegel(gebruikerId: string, invoer: z.input<typeof tegelInvoer>) {
  const i = tegelInvoer.parse(invoer);
  const rollen = [...new Set(i.verborgenVoor)];
  return withGebruiker(gebruikerId, async (tx) => {
    await vereisBeheerder(tx, gebruikerId);
    await tx
      .insert(startschermTegel)
      .values({ sleutel: i.sleutel, verborgenVoor: rollen })
      .onConflictDoUpdate({ target: startschermTegel.sleutel, set: { verborgenVoor: rollen, gewijzigdOp: new Date() } });
    return null;
  });
}

const linkSchema = z
  .string()
  .trim()
  .max(500)
  .refine((s) => s === "" || /^https:\/\/[^\s]+$/i.test(s), "Gebruik een volledige link die begint met https://.")
  .refine((s) => s === "" || URL.canParse(s), "Dit is geen geldige link.");

/** Nostradamus-link per vestiging (leeg = knop "binnenkort"). */
export async function zetNostradamusLinks(gebruikerId: string, invoer: { vestigingId: string; url: string }[]) {
  const i = z.array(z.object({ vestigingId: z.uuid(), url: linkSchema })).min(1).max(50).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    await vereisBeheerder(tx, gebruikerId);
    const bestaand = await tx.select({ id: vestiging.id }).from(vestiging).where(inArray(vestiging.id, i.map((x) => x.vestigingId)));
    if (bestaand.length !== new Set(i.map((x) => x.vestigingId)).size) throw new GeenToegangFout();
    for (const x of i) await tx.update(vestiging).set({ nostradamusUrl: x.url || null }).where(eq(vestiging.id, x.vestigingId));
    return null;
  });
}
