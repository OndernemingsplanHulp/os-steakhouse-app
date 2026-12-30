/**
 * Tegels van het startscherm (SPEC §13.29): de beheerder kiest per tegel voor welke rollen hij
 * verborgen is. Verbergen beperkt alleen: een verborgen onderdeel is voor die rol ook dicht
 * (pagina's, acties en downloads). De beheerder ziet altijd alles. Alleen de beheerder stelt dat in.
 * De volgorde van de tegels stelt een manager in voor de eigen vestiging en een beheerder voor alle.
 */
import "server-only";
import { asc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { startschermTegel, startschermVolgorde, vestiging } from "@/kern/db/schema";
import { withGebruiker, type Tx } from "@/kern/db/withGebruiker";
import { GeenToegangFout, isBeheerder, kan, vereisRecht, type Rol, type RolToewijzing } from "@/kern/rechten";
import { rolToewijzingen } from "@/kern/rechten/toewijzingen";

export const TEGELS = ["inklokken", "handboek", "taken", "registraties"] as const;
export type Tegel = (typeof TEGELS)[number];
export const TEGEL_NAAM: Record<Tegel, string> = {
  inklokken: "Inklokken (Nostradamus)",
  handboek: "Handboek",
  taken: "Taken & checklists",
  registraties: "Registraties",
};
/** Tegels met een plek in de volgorde (Inklokken staat vast bovenaan). Dit is ook de standaardvolgorde. */
export const ORDENBAAR = ["handboek", "taken", "registraties", "financieel"] as const;
export type Ordenbaar = (typeof ORDENBAAR)[number];
const ORDENBAAR_NAAM: Record<Ordenbaar, string> = { handboek: "Handboek", taken: "Taken & checklists", registraties: "Registraties", financieel: "Financieel dashboard" };

/** Bewaarde volgorde, zonder onbekende of dubbele tegels en aangevuld met wat ontbreekt. */
function volledig(volgorde: readonly string[] = []): Ordenbaar[] {
  return [...new Set([...volgorde, ...ORDENBAAR])].filter((k): k is Ordenbaar => (ORDENBAAR as readonly string[]).includes(k));
}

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

/** Startscherm: zichtbare tegels, hun volgorde en de Nostradamus-links van de eigen vestigingen. */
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
    // Eén vestiging: de volgorde van die vestiging; anders (beheerder) die voor alle vestigingen.
    const t = await rolToewijzingen(tx, gebruikerId);
    const eigen = [...new Set(t.map((x) => x.vestigingId))];
    const van = eigen.length === 1 ? eigen[0]! : null;
    const [rij] = await tx
      .select({ volgorde: startschermVolgorde.volgorde })
      .from(startschermVolgorde)
      .where(van ? eq(startschermVolgorde.vestigingId, van) : isNull(startschermVolgorde.vestigingId));
    return { tegels, inklokken, volgorde: volledig(rij?.volgorde) };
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

// ---------------------------------------------------------------- volgorde (manager: eigen vestiging)

/** Volgordes die deze gebruiker mag aanpassen; leeg = geen recht. Verborgen tegels noemen we niet. */
export async function volgordeBeheer(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const t = await rolToewijzingen(tx, gebruikerId);
    const beheerder = isBeheerder(t);
    const vestigingen = (
      await tx.select({ id: vestiging.id, code: vestiging.code, naam: vestiging.naam }).from(vestiging).where(eq(vestiging.actief, true)).orderBy(asc(vestiging.naam))
    ).filter((v) => kan(t, "startscherm.ordenen", v.id));
    const rijen = await tx.select().from(startschermVolgorde);
    const zichtbaar = await zichtbareTegels(tx, gebruikerId);
    const voor = (vestigingId: string | null, code: string, naam: string) => ({
      vestigingId,
      code,
      naam,
      tegels: volledig(rijen.find((r) => r.vestigingId === vestigingId)?.volgorde)
        // Financieel dashboard is er alleen voor beheerders.
        .filter((k) => (k === "financieel" ? vestigingId === null : zichtbaar.has(k)))
        .map((k) => ({ sleutel: k, naam: ORDENBAAR_NAAM[k] })),
    });
    return [...vestigingen.map((v) => voor(v.id, v.code, v.naam)), ...(beheerder ? [voor(null, "beheerders", "Beheerders")] : [])];
  });
}

const volgordeInvoer = z.object({ vestigingId: z.uuid().nullable(), volgorde: z.array(z.enum(ORDENBAAR)).min(1).max(ORDENBAAR.length) });

export async function zetVolgorde(gebruikerId: string, invoer: z.input<typeof volgordeInvoer>) {
  const i = volgordeInvoer.parse(invoer);
  const volgorde = volledig(i.volgorde);
  return withGebruiker(gebruikerId, async (tx) => {
    if (i.vestigingId) vereisRecht(await rolToewijzingen(tx, gebruikerId), "startscherm.ordenen", i.vestigingId);
    else await vereisBeheerder(tx, gebruikerId);
    await tx
      .insert(startschermVolgorde)
      .values({ vestigingId: i.vestigingId, volgorde })
      .onConflictDoUpdate({ target: startschermVolgorde.vestigingId, set: { volgorde, gewijzigdOp: new Date() } });
    return null;
  });
}
