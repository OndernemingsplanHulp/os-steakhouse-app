/**
 * Accounts beheren (SPEC §3, §4.3, §6.4): alleen beheerders. Zij maken beheerders en vestigingsmanagers
 * aan en geven een eenmalige link; het wachtwoord kiest de gebruiker zelf.
 * Niemand wijzigt zijn eigen rol of zet zichzelf uit. Omdat wijzigingen na elkaar gaan (`slot`) en de
 * beheerder die iets doet zelf actief moet zijn, blijft er altijd minstens één actieve beheerder.
 */
import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { APIError } from "better-auth/api";
import { and, asc, eq, gt, isNull, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/kern/auth/auth";
import { isGeldigeNaam, normaliseerNaam } from "@/kern/auth/naam";
import { isGeblokkeerd, wisPogingen } from "@/kern/auth/regels";
import { MIN_WACHTWOORD, teMakkelijk } from "@/kern/auth/wachtwoord";
import { account, gebruiker, gebruikerRol, logboek, sessie, tweeFactor, verificatie, vestiging } from "@/kern/db/schema";
import { withGebruiker, type Tx } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import { GeenToegangFout, isBeheerder } from "@/kern/rechten";
import { rolToewijzingen } from "@/kern/rechten/toewijzingen";

export const LINK_DAGEN = 7;
const linkSleutel = (token: string) => `reset-password:${token}`;

export type GebruikerStatus = "actief" | "wacht" | "geblokkeerd" | "uitgezet";

const invoerSchema = z
  .object({
    naam: z
      .string()
      .trim()
      .min(3, "Vul een naam in van minstens 3 tekens.")
      .max(60, "De naam is te lang.")
      .transform((n) => n.replace(/\s+/g, " "))
      .refine(isGeldigeNaam, "Gebruik in de naam alleen letters, cijfers, spaties, punt, streepje en apostrof."),
    email: z.string().trim().toLowerCase().pipe(z.email("Vul een geldig e-mailadres in.")),
    rol: z.enum(["org_beheerder", "vestigingsmanager"]),
    vestigingId: z.uuid().nullable(),
  })
  .refine((i) => i.rol === "org_beheerder" || i.vestigingId, "Kies een vestiging.")
  .transform((i) => ({ ...i, vestigingId: i.rol === "org_beheerder" ? null : i.vestigingId }));
export type GebruikerInvoer = z.input<typeof invoerSchema>;

const nietUitgezet = async (tx: Tx, id: string) =>
  (await tx.select({ id: gebruiker.id }).from(gebruiker).where(and(eq(gebruiker.id, id), isNull(gebruiker.uitgezetOp)))).length > 0;

async function magBeheren(tx: Tx, id: string) {
  return isBeheerder(await rolToewijzingen(tx, id)) && (await nietUitgezet(tx, id));
}

/** Accountwijziging namens een beheerder: één tegelijk, met rechtencontrole. */
function wijzig<T>(doorId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return withGebruiker(doorId, async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('os.accounts'))`);
    if (!(await magBeheren(tx, doorId))) throw new GeenToegangFout();
    return fn(tx);
  });
}

const schrijfLog = (tx: Tx, door: string, actie: string, over: string, details?: string) =>
  tx.insert(logboek).values({ door, actie, over, details });

async function haalGebruiker(tx: Tx, id: string) {
  const [g] = await tx.select().from(gebruiker).where(eq(gebruiker.id, z.string().min(1).max(100).parse(id)));
  if (!g) throw new GebruikersFout("Deze gebruiker bestaat niet (meer).");
  return g;
}

async function controleerUniek(tx: Tx, naam: string, email: string, behalve?: string) {
  const dubbel = await tx
    .select({ username: gebruiker.username })
    .from(gebruiker)
    .where(and(or(eq(gebruiker.username, normaliseerNaam(naam)), eq(gebruiker.email, email)), behalve ? ne(gebruiker.id, behalve) : undefined));
  if (dubbel.some((d) => d.username === normaliseerNaam(naam))) {
    throw new GebruikersFout("Deze naam bestaat al. Voeg bijvoorbeeld een tussenletter toe.");
  }
  if (dubbel.length > 0) throw new GebruikersFout("Dit e-mailadres is al in gebruik.");
}

/** Vervangt de rol; geeft een omschrijving voor het logboek. */
async function zetRol(tx: Tx, doorId: string, id: string, rol: "org_beheerder" | "vestigingsmanager", vestigingId: string | null) {
  let code = "alle vestigingen";
  if (vestigingId) {
    const [v] = await tx.select({ code: vestiging.code }).from(vestiging).where(and(eq(vestiging.id, vestigingId), eq(vestiging.actief, true)));
    if (!v) throw new GebruikersFout("Deze vestiging bestaat niet (meer).");
    code = v.code;
  }
  await tx.delete(gebruikerRol).where(eq(gebruikerRol.gebruikerId, id));
  await tx.insert(gebruikerRol).values({ gebruikerId: id, rol, vestigingId, toegekendDoor: doorId });
  return `${rol}, ${code}`;
}

/** Nieuwe eenmalige link; eerdere links van deze gebruiker vervallen. Bewaard wordt alleen de hash. */
async function nieuweLink(gebruikerId: string): Promise<string> {
  const ctx = await auth.$context;
  const token = randomBytes(24).toString("base64url");
  await ctx.internalAdapter.createVerificationValue({
    identifier: linkSleutel(token),
    value: gebruikerId,
    expiresAt: new Date(Date.now() + LINK_DAGEN * 24 * 60 * 60_000),
  });
  return `${process.env.BETTER_AUTH_URL ?? ""}/welkom/${token}`;
}
const wisLinks = (tx: Tx, id: string) => tx.delete(verificatie).where(eq(verificatie.value, id));

// ---------------------------------------------------------------- lezen

/** Alle accounts met rol, vestiging en status; `null` als de gebruiker geen beheerder is. */
export async function gebruikersOverzicht(doorId: string) {
  return withGebruiker(doorId, async (tx) => {
    if (!(await magBeheren(tx, doorId))) return null;
    const rijen = await tx
      .select({
        id: gebruiker.id,
        naam: gebruiker.name,
        email: gebruiker.email,
        username: gebruiker.username,
        uitgezetOp: gebruiker.uitgezetOp,
        tweeStaps: gebruiker.twoFactorEnabled,
        rol: gebruikerRol.rol,
        vestigingId: gebruikerRol.vestigingId,
        vestigingNaam: vestiging.naam,
        heeftWachtwoord: sql<boolean>`exists (select 1 from ${account} where ${account.userId} = ${gebruiker.id} and ${account.password} is not null)`,
      })
      .from(gebruiker)
      .leftJoin(gebruikerRol, eq(gebruikerRol.gebruikerId, gebruiker.id))
      .leftJoin(vestiging, eq(vestiging.id, gebruikerRol.vestigingId))
      .orderBy(asc(gebruiker.name));
    const links = await tx
      .select({ id: verificatie.value, tot: verificatie.expiresAt })
      .from(verificatie)
      .where(gt(verificatie.expiresAt, new Date()));
    const vestigingen = await tx
      .select({ id: vestiging.id, naam: vestiging.naam })
      .from(vestiging)
      .where(eq(vestiging.actief, true))
      .orderBy(asc(vestiging.naam));
    const gebruikers = await Promise.all(
      [...new Map(rijen.map((r) => [r.id, r])).values()].map(async ({ username, uitgezetOp, heeftWachtwoord, tweeStaps, ...g }) => {
        const status: GebruikerStatus = uitgezetOp
          ? "uitgezet"
          : !heeftWachtwoord
            ? "wacht"
            : (await isGeblokkeerd(username ?? g.naam))
              ? "geblokkeerd"
              : "actief";
        const rollen = rijen.flatMap((r) => (r.id === g.id && r.rol ? [{ rol: r.rol, vestigingId: r.vestigingId }] : []));
        return { ...g, rollen, status, tweeStaps: tweeStaps === true, linkTot: links.find((l) => l.id === g.id)?.tot ?? null, ikzelf: g.id === doorId };
      }),
    );
    return { gebruikers, vestigingen };
  });
}

// ---------------------------------------------------------------- wijzigen (alleen beheerder)

export async function maakGebruiker(doorId: string, invoer: GebruikerInvoer) {
  const i = invoerSchema.parse(invoer);
  const id = await wijzig(doorId, async (tx) => {
    await controleerUniek(tx, i.naam, i.email);
    const nieuwId = randomUUID();
    await tx.insert(gebruiker).values({ id: nieuwId, name: i.naam, email: i.email, username: normaliseerNaam(i.naam), emailVerified: true });
    const rol = await zetRol(tx, doorId, nieuwId, i.rol, i.vestigingId);
    await schrijfLog(tx, doorId, "account aangemaakt", nieuwId, rol);
    return nieuwId;
  });
  return { id, naam: i.naam, link: await nieuweLink(id) };
}

export async function wijzigGebruiker(doorId: string, id: string, invoer: GebruikerInvoer) {
  const i = invoerSchema.parse(invoer);
  return wijzig(doorId, async (tx) => {
    const g = await haalGebruiker(tx, id);
    await controleerUniek(tx, i.naam, i.email, g.id);
    const huidig = await rolToewijzingen(tx, g.id);
    const anders = huidig.length !== 1 || huidig[0]!.rol !== i.rol || huidig[0]!.vestigingId !== i.vestigingId;
    if (anders && g.id === doorId) throw new GebruikersFout("Je kunt je eigen rol niet wijzigen. Vraag een andere beheerder.");
    await tx
      .update(gebruiker)
      .set({ name: i.naam, email: i.email, username: normaliseerNaam(i.naam), updatedAt: new Date() })
      .where(eq(gebruiker.id, g.id));
    const rol = anders ? await zetRol(tx, doorId, g.id, i.rol, i.vestigingId) : undefined;
    await schrijfLog(tx, doorId, anders ? "rol gewijzigd" : "gegevens gewijzigd", g.id, rol);
    return null;
  });
}

/** Link om (opnieuw) een wachtwoord te kiezen. Het oude wachtwoord werkt tot de link is gebruikt. */
export async function maakWachtwoordLink(doorId: string, id: string) {
  const g = await wijzig(doorId, async (tx) => {
    const g = await haalGebruiker(tx, id);
    if (g.uitgezetOp) throw new GebruikersFout("Deze gebruiker staat uit. Zet de gebruiker eerst weer aan.");
    await wisLinks(tx, g.id);
    await schrijfLog(tx, doorId, "wachtwoordlink gemaakt", g.id);
    return g;
  });
  return { id: g.id, naam: g.name, link: await nieuweLink(g.id) };
}

export async function zetGebruikerAan(doorId: string, id: string, aan: boolean) {
  return wijzig(doorId, async (tx) => {
    const g = await haalGebruiker(tx, id);
    if (g.id === doorId) throw new GebruikersFout("Je kunt jezelf niet uitzetten.");
    await tx.update(gebruiker).set({ uitgezetOp: aan ? null : new Date(), updatedAt: new Date() }).where(eq(gebruiker.id, g.id));
    if (!aan) {
      await tx.delete(sessie).where(eq(sessie.userId, g.id));
      await wisLinks(tx, g.id);
    }
    await schrijfLog(tx, doorId, aan ? "account aangezet" : "account uitgezet", g.id);
    return null;
  });
}

export async function hefBlokkadeOp(doorId: string, id: string) {
  return wijzig(doorId, async (tx) => {
    const g = await haalGebruiker(tx, id);
    await wisPogingen(g.username ?? g.name);
    await schrijfLog(tx, doorId, "blokkade opgeheven", g.id);
    return null;
  });
}

/** Nieuwe telefoon: tweestapsverificatie eraf; de gebruiker stelt hem daarna opnieuw in. */
export async function resetTweeStaps(doorId: string, id: string) {
  return wijzig(doorId, async (tx) => {
    const g = await haalGebruiker(tx, id);
    if (g.id === doorId) throw new GebruikersFout("Vraag een andere beheerder om jouw tweestapsverificatie te resetten.");
    await tx.delete(tweeFactor).where(eq(tweeFactor.userId, g.id));
    await tx.update(gebruiker).set({ twoFactorEnabled: false }).where(eq(gebruiker.id, g.id));
    await tx.delete(sessie).where(eq(sessie.userId, g.id));
    await schrijfLog(tx, doorId, "tweestapsverificatie gereset", g.id);
    return null;
  });
}

// ---------------------------------------------------------------- wachtwoord kiezen (via de link, zonder inlog)

/** Van wie is deze link? `null` = ongeldig, gebruikt of verlopen. Bekijken verbruikt de link niet. */
export async function linkGebruiker(token: string): Promise<{ id: string; naam: string } | null> {
  if (!/^[\w-]{20,64}$/.test(token)) return null;
  const ctx = await auth.$context;
  const v = await ctx.internalAdapter.findVerificationValue(linkSleutel(token));
  if (!v || v.expiresAt < new Date()) return null;
  const g = await ctx.internalAdapter.findUserById(v.value);
  return g && !(g as { uitgezetOp?: Date | null }).uitgezetOp ? { id: g.id, naam: g.name } : null;
}

export async function kiesWachtwoord(token: string, wachtwoord: string): Promise<void> {
  const nieuw = z
    .string()
    .min(MIN_WACHTWOORD, `Kies een wachtwoord van minstens ${MIN_WACHTWOORD} tekens.`)
    .max(128, "Het wachtwoord is te lang (maximaal 128 tekens).")
    .parse(wachtwoord);
  const ongeldig = new GebruikersFout("Deze link werkt niet meer. Vraag een beheerder om een nieuwe.");
  const g = await linkGebruiker(z.string().parse(token));
  if (!g) throw ongeldig;
  const bezwaar = teMakkelijk(nieuw, g.naam);
  if (bezwaar) throw new GebruikersFout(bezwaar);
  try {
    // Better Auth hasht, verbruikt de link en beëindigt bestaande sessies.
    await auth.api.resetPassword({ body: { token, newPassword: nieuw } });
  } catch (fout) {
    if (fout instanceof APIError) throw ongeldig;
    throw fout;
  }
  await wisPogingen(g.naam);
  await withGebruiker(g.id, async (tx) => {
    await wisLinks(tx, g.id);
    await schrijfLog(tx, g.id, "wachtwoord ingesteld", g.id);
  });
}
