/**
 * Registraties (SPEC §10.2). Elke functie controleert rechten in code (laag 1) en loopt via
 * withGebruiker (laag 2: RLS). Afgeronde registraties en formulierversies zijn onveranderbaar;
 * een correctie is een nieuwe versie met reden. Een concept mag worden bijgewerkt tot afronden.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, lt, max, or, sql } from "drizzle-orm";
import { z } from "zod";
import {
  gebruiker,
  registratie,
  registratieConcept,
  registratieFormulier,
  registratieFormulierVersie,
  vestiging,
} from "@/kern/db/schema";
import { withGebruiker, type Tx } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import { GeenToegangFout, isBeheerder, kan, type RolToewijzing } from "@/kern/rechten";
import { rolToewijzingen } from "@/kern/rechten/toewijzingen";
import {
  alleVelden,
  beginWaarden,
  controleerWaarden,
  definitieSchema,
  passendeWaarden,
  samenvatting,
  leesBestuurder,
  toonWaarde,
  type Bestuurder,
  type Definitie,
  type Waarden,
} from "./definitie";
import { bereken, controleerRekenmodel } from "./rekenen";
import { standaardFormulieren } from "./standaard";

// ---------------------------------------------------------------- hulpfuncties

const id = z.uuid();
const datumSchema = z.iso.date({ message: "Ongeldige datum." });

/** Vandaag in Nederlandse tijd als JJJJ-MM-DD. */
export function vandaag(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(new Date());
}

function controleerDatum(datum: string): string {
  const d = datumSchema.parse(datum);
  if (d > vandaag()) throw new GebruikersFout("Een registratie kan niet in de toekomst liggen.");
  return d;
}

/** Mag de gebruiker dit formulier (sjabloon) aanpassen? Algemeen: beheerder; vestiging: ook de manager. */
export function magFormulierBeheren(t: readonly RolToewijzing[], vestigingId: string | null): boolean {
  return vestigingId === null ? kan(t, "algemeen.bewerken", null) : kan(t, "formulieren.beheren", vestigingId);
}

export async function context(tx: Tx, gebruikerId: string) {
  const t = await rolToewijzingen(tx, gebruikerId);
  return { t, beheerder: isBeheerder(t) };
}

type FormulierRij = typeof registratieFormulier.$inferSelect;
type VersieRij = typeof registratieFormulierVersie.$inferSelect;

export async function huidigeVersie(tx: Tx, formulierId: string): Promise<VersieRij> {
  const [v] = await tx
    .select()
    .from(registratieFormulierVersie)
    .where(eq(registratieFormulierVersie.formulierId, formulierId))
    .orderBy(desc(registratieFormulierVersie.versienummer))
    .limit(1);
  if (!v) throw new Error("Formulier zonder versie.");
  return v;
}

/** Vestiging op code (hoofdletterongevoelig), alleen als de gebruiker er een rol heeft (RLS). */
export async function vestigingOpCode(tx: Tx, code: string) {
  const c = z.string().max(20).safeParse(code);
  if (!c.success) return null;
  const [v] = await tx
    .select({ id: vestiging.id, code: vestiging.code, naam: vestiging.naam })
    .from(vestiging)
    .where(and(sql`upper(${vestiging.code}) = upper(${c.data})`, eq(vestiging.actief, true)));
  return v ?? null;
}

/** Formulier dat bij deze vestiging hoort (eigen of algemeen), niet gearchiveerd; verborgen alleen voor de beheerder. */
async function formulierVoorVestiging(tx: Tx, formulierId: string, vestigingId: string, t: readonly RolToewijzing[]): Promise<FormulierRij> {
  const p = id.safeParse(formulierId);
  if (!p.success) throw new GeenToegangFout();
  const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, p.data));
  if (!f || f.gearchiveerd || f.soort !== "formulier" || (f.verborgen && !isBeheerder(t))) throw new GeenToegangFout();
  if (f.vestigingId !== null && f.vestigingId !== vestigingId) throw new GeenToegangFout();
  return f;
}

function leesDefinitie(v: VersieRij): Definitie {
  return definitieSchema.parse(v.definitie);
}

// ---------------------------------------------------------------- navigatie

export type VestigingKeuze = { id: string; code: string; naam: string };

/** Vestigingen waarvoor de gebruiker registraties mag invullen (beheerder: alle actieve). */
export async function registratieVestigingen(gebruikerId: string): Promise<VestigingKeuze[]> {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const rijen = await tx
      .select({ id: vestiging.id, code: vestiging.code, naam: vestiging.naam })
      .from(vestiging)
      .where(eq(vestiging.actief, true))
      .orderBy(asc(vestiging.naam));
    return rijen.filter((v) => kan(t, "registraties.invoeren", v.id));
  });
}

export type FormulierTegel = { id: string; naam: string; verborgen: boolean; vandaag: "afgerond" | "concept" | null };

/** De registratietegels van één vestiging, met de stand van vandaag. `null` = geen toegang. */
export async function vestigingFormulieren(gebruikerId: string, code: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const v = await vestigingOpCode(tx, code);
    if (!v || !kan(t, "registraties.invoeren", v.id)) return null;
    const formulieren = await tx
      .select({ id: registratieFormulier.id, naam: registratieFormulier.naam, verborgen: registratieFormulier.verborgen })
      .from(registratieFormulier)
      .where(
        and(
          eq(registratieFormulier.gearchiveerd, false),
          eq(registratieFormulier.soort, "formulier"),
          or(isNull(registratieFormulier.vestigingId), eq(registratieFormulier.vestigingId, v.id)),
          isBeheerder(t) ? undefined : eq(registratieFormulier.verborgen, false),
        ),
      )
      .orderBy(asc(registratieFormulier.volgorde), asc(registratieFormulier.naam));
    const ids = formulieren.map((f) => f.id);
    const dag = vandaag();
    const [concepten, afgerond] = ids.length
      ? await Promise.all([
          tx
            .select({ f: registratieConcept.formulierId })
            .from(registratieConcept)
            .where(and(inArray(registratieConcept.formulierId, ids), eq(registratieConcept.vestigingId, v.id), eq(registratieConcept.datum, dag))),
          kan(t, "registraties.bekijken", v.id)
            ? tx
                .select({ f: registratie.formulierId })
                .from(registratie)
                .where(and(inArray(registratie.formulierId, ids), eq(registratie.vestigingId, v.id), eq(registratie.datum, dag)))
            : Promise.resolve([]),
        ])
      : [[], []];
    const metConcept = new Set(concepten.map((r) => r.f));
    const klaar = new Set(afgerond.map((r) => r.f));
    const tegels: FormulierTegel[] = formulieren.map((f) => ({
      ...f,
      vandaag: klaar.has(f.id) ? "afgerond" : metConcept.has(f.id) ? "concept" : null,
    }));
    return { vestiging: v, formulieren: tegels, magBeheren: magFormulierBeheren(t, v.id), magBekijken: kan(t, "registraties.bekijken", v.id) };
  });
}

// ---------------------------------------------------------------- overzicht en historie

export type RegistratieRegel = {
  origineelId: string;
  id: string;
  datum: string;
  ingevuldDoor: string;
  opgeslagenOp: Date;
  gecorrigeerd: boolean;
  samenvatting: string;
};

const LIKE_ESCAPE = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`);

/**
 * Eén registratie binnen een vestiging: de stand van vandaag en de eerder afgeronde registraties
 * (laatste versie per registratie). Filter op maand (JJJJ-MM) en zoekwoord. `null` = geen toegang.
 */
export async function formulierOverzicht(
  gebruikerId: string,
  code: string,
  formulierId: string,
  filter: { maand?: string; zoek?: string } = {},
) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const v = await vestigingOpCode(tx, code);
    if (!v || !kan(t, "registraties.invoeren", v.id)) return null;
    let f: FormulierRij;
    try {
      f = await formulierVoorVestiging(tx, formulierId, v.id, t);
    } catch {
      return null;
    }
    const dag = vandaag();
    const [concept] = await tx
      .select({ bijgewerktOp: registratieConcept.bijgewerktOp })
      .from(registratieConcept)
      .where(and(eq(registratieConcept.formulierId, f.id), eq(registratieConcept.vestigingId, v.id), eq(registratieConcept.datum, dag)));
    const magBekijken = kan(t, "registraties.bekijken", v.id);
    if (!magBekijken) {
      return { vestiging: v, formulier: f, vandaag: dag, concept: concept ?? null, vandaagAfgerond: null, magBekijken, regels: [] };
    }

    const maand = z.string().regex(/^\d{4}-\d{2}$/).safeParse(filter.maand);
    const zoek = z.string().trim().min(1).max(80).safeParse(filter.zoek);
    const voorwaarden = [eq(registratie.formulierId, f.id), eq(registratie.vestigingId, v.id)];
    if (maand.success) {
      const [j, m] = maand.data.split("-").map(Number) as [number, number];
      const volgende = m === 12 ? `${j + 1}-01-01` : `${j}-${String(m + 1).padStart(2, "0")}-01`;
      voorwaarden.push(gte(registratie.datum, `${maand.data}-01`), lt(registratie.datum, volgende));
    }
    // Laatste versie per registratie: een versie zonder opvolger.
    const opvolger = sql`not exists (select 1 from registratie o where o.vorige_id = ${registratie.id})`;
    const rijen = await tx
      .select({
        id: registratie.id,
        origineelId: registratie.origineelId,
        datum: registratie.datum,
        waarden: registratie.waarden,
        uitkomsten: registratie.uitkomsten,
        vorigeId: registratie.vorigeId,
        opgeslagenOp: registratie.opgeslagenOp,
        definitie: registratieFormulierVersie.definitie,
        ingevuldDoor: gebruiker.name,
      })
      .from(registratie)
      .innerJoin(registratieFormulierVersie, eq(registratieFormulierVersie.id, registratie.formulierVersieId))
      .innerJoin(gebruiker, eq(gebruiker.id, registratie.ingevuldDoor))
      .where(
        and(
          ...voorwaarden,
          opvolger,
          zoek.success
            ? sql`(${registratie.waarden}::text ilike ${`%${LIKE_ESCAPE(zoek.data)}%`} or ${gebruiker.name} ilike ${`%${LIKE_ESCAPE(zoek.data)}%`})`
            : undefined,
        ),
      )
      .orderBy(desc(registratie.datum))
      .limit(maand.success ? 62 : 60);
    // Wie de registratie oorspronkelijk invulde (niet de corrector).
    const origIds = rijen.map((r) => r.origineelId);
    const origineel = origIds.length
      ? await tx
          .select({ id: registratie.id, door: gebruiker.name, op: registratie.opgeslagenOp })
          .from(registratie)
          .innerJoin(gebruiker, eq(gebruiker.id, registratie.ingevuldDoor))
          .where(inArray(registratie.id, origIds))
      : [];
    const orig = new Map(origineel.map((o) => [o.id, o]));
    const regels: RegistratieRegel[] = rijen.map((r) => {
      const def = definitieSchema.safeParse(r.definitie);
      return {
        id: r.id,
        origineelId: r.origineelId,
        datum: r.datum,
        ingevuldDoor: orig.get(r.origineelId)?.door ?? r.ingevuldDoor,
        opgeslagenOp: orig.get(r.origineelId)?.op ?? r.opgeslagenOp,
        gecorrigeerd: r.vorigeId !== null,
        samenvatting: def.success
          ? samenvatting(def.data, r.waarden as Waarden, r.uitkomsten as Record<string, number>)
          : "",
      };
    });
    const [vandaagRij] = await tx
      .select({ id: registratie.id })
      .from(registratie)
      .where(and(eq(registratie.formulierId, f.id), eq(registratie.vestigingId, v.id), eq(registratie.datum, dag), isNull(registratie.vorigeId)));
    const vandaagAfgerond = vandaagRij?.id ?? null;
    return { vestiging: v, formulier: f, vandaag: dag, concept: concept ?? null, vandaagAfgerond, magBekijken, regels };
  });
}

// ---------------------------------------------------------------- invullen

/** Namen die eerder in dit formulier bij deze vestiging zijn gebruikt (voor snelle keuze). */
async function bekendeNamen(tx: Tx, formulierId: string, vestigingId: string, d: Definitie): Promise<string[]> {
  const rijen = await tx
    .select({ waarden: registratie.waarden })
    .from(registratie)
    .where(and(eq(registratie.formulierId, formulierId), eq(registratie.vestigingId, vestigingId)))
    .orderBy(desc(registratie.datum))
    .limit(60);
  const namen = new Map<string, number>();
  const tel = (n: unknown) => {
    if (typeof n === "string" && n.trim()) namen.set(n.trim(), (namen.get(n.trim()) ?? 0) + 1);
  };
  for (const r of rijen) {
    const w = r.waarden as Record<string, unknown>;
    for (const v of alleVelden(d)) {
      const x = w[v.sleutel];
      if (v.type === "namen" && Array.isArray(x)) x.forEach(tel);
      if (v.type === "voertuigen" && x && typeof x === "object") {
        Object.values(x as Record<string, Bestuurder[]>).flat().forEach((b) => tel(leesBestuurder(b).naam));
      }
    }
  }
  return [...namen.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n).slice(0, 60);
}

/**
 * Alles om een registratie in te vullen voor een datum: huidige formulierversie, een eventueel
 * concept, en of er voor die dag al een afgeronde registratie is. `null` = geen toegang.
 */
export async function invulGegevens(gebruikerId: string, code: string, formulierId: string, datum?: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const v = await vestigingOpCode(tx, code);
    if (!v || !kan(t, "registraties.invoeren", v.id)) return null;
    let f: FormulierRij;
    try {
      f = await formulierVoorVestiging(tx, formulierId, v.id, t);
    } catch {
      return null;
    }
    const dag = datum && datumSchema.safeParse(datum).success && datum <= vandaag() ? datum : vandaag();
    const versie = await huidigeVersie(tx, f.id);
    const definitie = leesDefinitie(versie);
    const [concept] = await tx
      .select()
      .from(registratieConcept)
      .where(and(eq(registratieConcept.formulierId, f.id), eq(registratieConcept.vestigingId, v.id), eq(registratieConcept.datum, dag)));
    const [afgerond] = kan(t, "registraties.bekijken", v.id)
      ? await tx
          .select({ id: registratie.id })
          .from(registratie)
          .where(and(eq(registratie.formulierId, f.id), eq(registratie.vestigingId, v.id), eq(registratie.datum, dag), isNull(registratie.vorigeId)))
      : [];
    return {
      vestiging: v,
      formulier: { id: f.id, naam: versie.naam, rekenmodel: f.rekenmodel },
      versieId: versie.id,
      definitie,
      datum: dag,
      waarden: concept ? passendeWaarden(definitie, concept.waarden) : beginWaarden(definitie),
      concept: concept ? { bijgewerktOp: concept.bijgewerktOp } : null,
      afgerondId: afgerond?.id ?? null,
      namen: await bekendeNamen(tx, f.id, v.id, definitie),
    };
  });
}

const invulInvoer = z.object({
  vestigingId: id,
  formulierId: id,
  versieId: id,
  datum: z.string(),
  waarden: z.unknown(),
  /** Stand van het concept waarop deze invoer voortbouwt (null = er was nog geen). Zonder: geen controle op botsing. */
  basis: z.date().nullable().optional(),
});
export type InvulInvoer = z.input<typeof invulInvoer>;

async function voorbereiden(tx: Tx, gebruikerId: string, invoer: InvulInvoer, streng: boolean) {
  const i = invulInvoer.parse(invoer);
  const { t } = await context(tx, gebruikerId);
  if (!kan(t, "registraties.invoeren", i.vestigingId)) throw new GeenToegangFout();
  const f = await formulierVoorVestiging(tx, i.formulierId, i.vestigingId, t);
  const versie = await huidigeVersie(tx, f.id);
  const definitie = leesDefinitie(versie);
  const datum = controleerDatum(i.datum);
  // Formulier intussen gewijzigd: een concept bewaren mag nog (gecontroleerd met de versie op het scherm), afronden niet.
  const verouderd = versie.id !== i.versieId;
  let schermDefinitie = definitie;
  if (verouderd) {
    if (streng) throw new GebruikersFout("Het registratieformulier is intussen gewijzigd. Laad de pagina opnieuw; wat je hebt ingevuld is bewaard.");
    const [oud] = await tx
      .select()
      .from(registratieFormulierVersie)
      .where(and(eq(registratieFormulierVersie.id, i.versieId), eq(registratieFormulierVersie.formulierId, f.id)));
    if (!oud) throw new GeenToegangFout();
    schermDefinitie = leesDefinitie(oud);
  }
  const waarden = controleerWaarden(schermDefinitie, i.waarden, streng);
  // Vergrendeld tot het einde van de transactie: opslaan en afronden wachten op elkaar.
  const concept = await leesConcept(tx, f.id, i.vestigingId, datum);
  const botst = !!concept && i.basis !== undefined && concept.bijgewerktOp.getTime() !== i.basis?.getTime();
  return { i, f, versie, definitie, datum, waarden, verouderd, concept, botst };
}

async function leesConcept(tx: Tx, formulierId: string, vestigingId: string, datum: string) {
  const [c] = await tx
    .select({ waarden: registratieConcept.waarden, bijgewerktOp: registratieConcept.bijgewerktOp, door: gebruiker.name })
    .from(registratieConcept)
    .innerJoin(gebruiker, eq(gebruiker.id, registratieConcept.bijgewerktDoor))
    .where(and(eq(registratieConcept.formulierId, formulierId), eq(registratieConcept.vestigingId, vestigingId), eq(registratieConcept.datum, datum)))
    .for("update", { of: registratieConcept });
  return c;
}

/** Het concept is intussen door iemand anders bewaard: dit staat er nu. */
export type Botsing = { waarden: Waarden; bijgewerktOp: Date; door: string };
export type Bewaard = { bijgewerktOp: Date; verouderd: boolean; botsing?: undefined } | { botsing: Botsing };

/**
 * Bewaart (of werkt bij) het concept van deze dag. Verplichte velden hoeven nog niet ingevuld.
 * Is het concept sinds `basis` door een ander gewijzigd, dan wordt er niets overschreven (`botsing`).
 */
export async function slaConceptOp(gebruikerId: string, invoer: InvulInvoer): Promise<Bewaard> {
  return withGebruiker(gebruikerId, async (tx) => {
    const { i, f, versie, definitie, datum, waarden: nieuw, verouderd, concept, botst } = await voorbereiden(tx, gebruikerId, invoer, false);
    const [bestaand] = await tx
      .select({ id: registratie.id })
      .from(registratie)
      .where(and(eq(registratie.formulierId, f.id), eq(registratie.vestigingId, i.vestigingId), eq(registratie.datum, datum), isNull(registratie.vorigeId)));
    if (bestaand) throw new GebruikersFout("Voor deze dag is al een registratie afgerond.");
    const botsing = (c: Omit<Botsing, "waarden"> & { waarden: unknown }) => ({ botsing: { ...c, waarden: passendeWaarden(definitie, c.waarden) } });
    if (concept && botst) return botsing(concept);
    const waarden = verouderd ? passendeWaarden(definitie, { ...(concept?.waarden as Waarden), ...nieuw }) : nieuw;
    const stand = { waarden, formulierVersieId: versie.id, bijgewerktDoor: gebruikerId, bijgewerktOp: new Date() };
    const [rij] = await tx
      .insert(registratieConcept)
      .values({ formulierId: f.id, vestigingId: i.vestigingId, datum, ...stand })
      .onConflictDoUpdate({
        target: [registratieConcept.formulierId, registratieConcept.vestigingId, registratieConcept.datum],
        set: stand,
        // Was er net nog geen concept, dan heeft een ander het tegelijk aangemaakt: niet overschrijven.
        setWhere: concept ? undefined : sql`false`,
      })
      .returning({ bijgewerktOp: registratieConcept.bijgewerktOp });
    if (!rij) return botsing((await leesConcept(tx, f.id, i.vestigingId, datum))!);
    return { bijgewerktOp: rij.bijgewerktOp, verouderd };
  });
}

/** Rondt de registratie af: controleert alles, rekent door en legt hem onveranderbaar vast. */
export async function rondAf(gebruikerId: string, invoer: InvulInvoer) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { i, f, versie, definitie, datum, waarden, concept, botst } = await voorbereiden(tx, gebruikerId, invoer, true);
    if (botst) throw new GebruikersFout(`Deze registratie is intussen gewijzigd door ${concept!.door}. Laad de pagina opnieuw.`);
    const { uitkomsten } = bereken(f.rekenmodel, definitie, waarden);
    const nieuwId = randomUUID();
    try {
      await tx.transaction(async (sp) => {
        await sp.insert(registratie).values({
          id: nieuwId,
          origineelId: nieuwId,
          formulierId: f.id,
          formulierVersieId: versie.id,
          vestigingId: i.vestigingId,
          datum,
          waarden,
          uitkomsten,
          ingevuldDoor: gebruikerId,
        });
      });
    } catch (fout) {
      if (isUniekFout(fout)) throw new GebruikersFout("Voor deze dag is al een registratie afgerond.");
      throw fout;
    }
    await tx
      .delete(registratieConcept)
      .where(and(eq(registratieConcept.formulierId, f.id), eq(registratieConcept.vestigingId, i.vestigingId), eq(registratieConcept.datum, datum)));
    return { id: nieuwId };
  });
}

export function isUniekFout(fout: unknown): boolean {
  let f: unknown = fout;
  for (let n = 0; n < 4 && f; n++) {
    if (typeof f === "object" && f !== null && (f as { code?: string }).code === "23505") return true;
    f = (f as { cause?: unknown }).cause;
  }
  return false;
}

/** Gooit het concept van een dag weg (bijv. verkeerd begonnen). Afgeronde registraties blijven. */
export async function verwijderConcept(gebruikerId: string, invoer: { vestigingId: string; formulierId: string; datum: string }) {
  return withGebruiker(gebruikerId, async (tx) => {
    const i = z.object({ vestigingId: id, formulierId: id, datum: datumSchema }).parse(invoer);
    const { t } = await context(tx, gebruikerId);
    if (!kan(t, "registraties.invoeren", i.vestigingId)) throw new GeenToegangFout();
    await tx
      .delete(registratieConcept)
      .where(and(eq(registratieConcept.formulierId, i.formulierId), eq(registratieConcept.vestigingId, i.vestigingId), eq(registratieConcept.datum, i.datum)));
  });
}

// ---------------------------------------------------------------- terugkijken en corrigeren

export type Wijziging = { label: string; oud: string; nieuw: string };

/** Eén registratie met al haar versies (nieuwste eerst) en de verschillen per correctie. */
export async function registratieDetail(gebruikerId: string, registratieId: string) {
  const p = id.safeParse(registratieId);
  if (!p.success) return null;
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const [r] = await tx.select().from(registratie).where(eq(registratie.id, p.data));
    if (!r || !kan(t, "registraties.bekijken", r.vestigingId)) return null;
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, r.formulierId));
    if (f?.soort !== "formulier" || (f.verborgen && !isBeheerder(t))) return null;
    const rijen = await tx
      .select({
        r: registratie,
        door: gebruiker.name,
        definitie: registratieFormulierVersie.definitie,
        versienummer: registratieFormulierVersie.versienummer,
        formulierNaam: registratieFormulierVersie.naam,
        gepubliceerdOp: registratieFormulierVersie.gepubliceerdOp,
      })
      .from(registratie)
      .innerJoin(gebruiker, eq(gebruiker.id, registratie.ingevuldDoor))
      .innerJoin(registratieFormulierVersie, eq(registratieFormulierVersie.id, registratie.formulierVersieId))
      .where(eq(registratie.origineelId, r.origineelId))
      .orderBy(desc(registratie.opgeslagenOp));
    const [v] = await tx.select({ code: vestiging.code, naam: vestiging.naam }).from(vestiging).where(eq(vestiging.id, r.vestigingId));
    const versies = rijen.map((x, n) => {
      const def = definitieSchema.parse(x.definitie);
      const vorige = rijen[n + 1];
      const wijzigingen: Wijziging[] = [];
      if (vorige) {
        for (const veld of alleVelden(def)) {
          if (veld.type === "berekend" || veld.type === "instructie") continue;
          const a = toonWaarde(veld, (vorige.r.waarden as Waarden)[veld.sleutel]);
          const b = toonWaarde(veld, (x.r.waarden as Waarden)[veld.sleutel]);
          if (a !== b) wijzigingen.push({ label: veld.label, oud: a, nieuw: b });
        }
      }
      return {
        id: x.r.id,
        door: x.door,
        op: x.r.opgeslagenOp,
        reden: x.r.correctieReden,
        isCorrectie: x.r.vorigeId !== null,
        definitie: def,
        waarden: x.r.waarden as Waarden,
        uitkomsten: x.r.uitkomsten as Record<string, number>,
        formulierVersie: { nummer: x.versienummer, naam: x.formulierNaam, op: x.gepubliceerdOp },
        wijzigingen,
      };
    });
    return {
      vestiging: v!,
      formulier: { id: f!.id, naam: f!.naam, rekenmodel: f!.rekenmodel, verwijderd: f!.gearchiveerd },
      datum: r.datum,
      versies,
      gevraagd: versies.find((x) => x.id === r.id) ?? versies[0]!,
      magCorrigeren: kan(t, "registraties.corrigeren", r.vestigingId),
    };
  });
}

const correctieInvoer = z.object({
  vorigeId: id,
  waarden: z.unknown(),
  reden: z.string().trim().min(1, "Geef een reden voor de correctie.").max(1000),
});

/** Correctie: een nieuwe versie met reden. Alleen op de laatste versie; het origineel blijft. */
export async function corrigeer(gebruikerId: string, invoer: z.input<typeof correctieInvoer>) {
  const i = correctieInvoer.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const [vorige] = await tx.select().from(registratie).where(eq(registratie.id, i.vorigeId));
    if (!vorige || !kan(t, "registraties.corrigeren", vorige.vestigingId)) throw new GeenToegangFout();
    const [opvolger] = await tx.select({ id: registratie.id }).from(registratie).where(eq(registratie.vorigeId, vorige.id));
    if (opvolger) throw new GebruikersFout("Er is intussen al een nieuwere versie. Open de registratie opnieuw.");
    const [versie] = await tx.select().from(registratieFormulierVersie).where(eq(registratieFormulierVersie.id, vorige.formulierVersieId));
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, vorige.formulierId));
    if (f?.soort !== "formulier" || (f.verborgen && !isBeheerder(t))) throw new GeenToegangFout();
    const definitie = leesDefinitie(versie!);
    const waarden = controleerWaarden(definitie, i.waarden, true);
    const { uitkomsten } = bereken(f!.rekenmodel, definitie, waarden);
    const nieuwId = randomUUID();
    try {
      await tx.transaction(async (sp) => {
        await sp.insert(registratie).values({
          id: nieuwId,
          origineelId: vorige.origineelId,
          vorigeId: vorige.id,
          correctieReden: i.reden,
          formulierId: vorige.formulierId,
          formulierVersieId: vorige.formulierVersieId,
          vestigingId: vorige.vestigingId,
          datum: vorige.datum,
          waarden,
          uitkomsten,
          ingevuldDoor: gebruikerId,
        });
      });
    } catch (fout) {
      if (isUniekFout(fout)) throw new GebruikersFout("Er is intussen al een nieuwere versie. Open de registratie opnieuw.");
      throw fout;
    }
    return { id: nieuwId };
  });
}

// ---------------------------------------------------------------- beheer van formulieren

export type BeheerRegel = {
  id: string;
  naam: string;
  vestigingId: string | null;
  vestigingNaam: string | null;
  gearchiveerd: boolean;
  verborgen: boolean;
  versienummer: number;
  rekenmodel: string | null;
};

/** Formulieren die de gebruiker mag aanpassen (beheerder: alle; manager: eigen vestiging). */
export async function beheerbareFormulieren(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const rijen = await tx
      .select({
        id: registratieFormulier.id,
        naam: registratieFormulier.naam,
        vestigingId: registratieFormulier.vestigingId,
        vestigingNaam: vestiging.naam,
        gearchiveerd: registratieFormulier.gearchiveerd,
        verborgen: registratieFormulier.verborgen,
        rekenmodel: registratieFormulier.rekenmodel,
        versienummer: max(registratieFormulierVersie.versienummer),
      })
      .from(registratieFormulier)
      .leftJoin(vestiging, eq(vestiging.id, registratieFormulier.vestigingId))
      .innerJoin(registratieFormulierVersie, eq(registratieFormulierVersie.formulierId, registratieFormulier.id))
      .where(eq(registratieFormulier.soort, "formulier"))
      .groupBy(registratieFormulier.id, vestiging.naam)
      .orderBy(asc(vestiging.naam), asc(registratieFormulier.volgorde), asc(registratieFormulier.naam));
    const regels: BeheerRegel[] = rijen
      .filter((r) => magFormulierBeheren(t, r.vestigingId))
      .map((r) => ({ ...r, versienummer: r.versienummer ?? 1 }));
    const vestigingen = (
      await tx.select({ id: vestiging.id, naam: vestiging.naam }).from(vestiging).where(eq(vestiging.actief, true)).orderBy(asc(vestiging.naam))
    ).filter((v) => magFormulierBeheren(t, v.id));
    return { regels, vestigingen, magAlgemeen: beheerder };
  });
}

/** Eén formulier om aan te passen: huidige versie en welke velden vastliggen. `null` = geen toegang. */
export async function formulierVoorBeheer(gebruikerId: string, formulierId: string) {
  const p = id.safeParse(formulierId);
  if (!p.success) return null;
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, p.data));
    if (!f || f.soort !== "formulier" || !magFormulierBeheren(t, f.vestigingId)) return null;
    const versie = await huidigeVersie(tx, f.id);
    const [v] = f.vestigingId
      ? await tx.select({ naam: vestiging.naam }).from(vestiging).where(eq(vestiging.id, f.vestigingId))
      : [];
    return {
      formulier: { id: f.id, naam: versie.naam, rekenmodel: f.rekenmodel, gearchiveerd: f.gearchiveerd, vestigingNaam: v?.naam ?? null },
      versie: { id: versie.id, nummer: versie.versienummer, op: versie.gepubliceerdOp },
      definitie: leesDefinitie(versie),
    };
  });
}

const naamSchema = z.string().trim().min(1, "Geef het registratieformulier een naam.").max(80);

/** Nieuw formulier (zonder berekening) voor een vestiging of algemeen, met één lege sectie. */
export async function maakFormulier(gebruikerId: string, invoer: { naam: string; vestigingId: string | null }) {
  const i = z.object({ naam: naamSchema, vestigingId: id.nullable() }).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    if (!magFormulierBeheren(t, i.vestigingId)) throw new GeenToegangFout();
    const [f] = await tx
      .insert(registratieFormulier)
      .values({ naam: i.naam, vestigingId: i.vestigingId, aangemaaktDoor: gebruikerId, volgorde: 100 })
      .returning({ id: registratieFormulier.id });
    const definitie: Definitie = {
      secties: [
        { sleutel: "algemeen", titel: "Algemeen", breedte: "vol", velden: [{ sleutel: "naam", type: "tekst", label: "Naam", verplicht: true }] },
      ],
    };
    await tx.insert(registratieFormulierVersie).values({
      formulierId: f!.id,
      versienummer: 1,
      naam: i.naam,
      definitie,
      gepubliceerdDoor: gebruikerId,
    });
    return { id: f!.id };
  });
}

/**
 * Publiceert een aangepaste versie. Eerdere registraties blijven naar hun eigen versie wijzen.
 * `basisVersie` voorkomt dat twee mensen elkaars wijzigingen overschrijven.
 */
export async function publiceerFormulier(
  gebruikerId: string,
  formulierId: string,
  invoer: { naam: string; definitie: unknown; basisVersie: number },
) {
  const i = z.object({ naam: naamSchema, definitie: definitieSchema, basisVersie: z.number().int().positive() }).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const p = id.safeParse(formulierId);
    if (!p.success) throw new GeenToegangFout();
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, p.data));
    if (!f || f.soort !== "formulier" || !magFormulierBeheren(t, f.vestigingId)) throw new GeenToegangFout();
    const vorige = await huidigeVersie(tx, f.id);
    if (vorige.versienummer !== i.basisVersie) {
      throw new GebruikersFout("Iemand anders heeft dit registratieformulier intussen gewijzigd. Laad de pagina opnieuw.");
    }
    const fout = controleerRekenmodel(f.rekenmodel, leesDefinitie(vorige), i.definitie);
    if (fout) throw new GebruikersFout(fout);
    const nummer = vorige.versienummer + 1;
    await tx.insert(registratieFormulierVersie).values({
      formulierId: f.id,
      versienummer: nummer,
      naam: i.naam,
      definitie: i.definitie,
      gepubliceerdDoor: gebruikerId,
    });
    if (i.naam !== f.naam) {
      // Oude naam onthouden, zodat verwijzingen vanuit het handboek blijven werken.
      const aliassen = [...new Set([...f.aliassen, f.naam])];
      await tx.update(registratieFormulier).set({ naam: i.naam, aliassen }).where(eq(registratieFormulier.id, f.id));
    }
    return { versienummer: nummer };
  });
}

/**
 * Verbergen voor managers (SPEC §13.28): niet meer in te vullen of te openen; ingevulde
 * registraties blijven bewaard. Beheerder alles, manager formulieren van de eigen vestiging.
 */
export async function zetFormulierVerborgen(gebruikerId: string, invoer: { ids: string[]; verborgen: boolean }) {
  const i = z.object({ ids: z.array(id).min(1).max(200), verborgen: z.boolean() }).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const rijen = await tx.select().from(registratieFormulier).where(inArray(registratieFormulier.id, i.ids));
    if (rijen.length !== new Set(i.ids).size || rijen.some((f) => f.soort !== "formulier" || !magFormulierBeheren(t, f.vestigingId))) {
      throw new GeenToegangFout();
    }
    await tx.update(registratieFormulier).set({ verborgen: i.verborgen }).where(inArray(registratieFormulier.id, i.ids));
    return null;
  });
}

/** Archiveren: verdwijnt uit de tegels; ingevulde registraties blijven bewaard. */
export async function zetFormulierGearchiveerd(gebruikerId: string, formulierId: string, gearchiveerd: boolean) {
  const p = id.parse(formulierId);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, p));
    if (!f || !magFormulierBeheren(t, f.vestigingId)) throw new GeenToegangFout();
    await tx.update(registratieFormulier).set({ gearchiveerd }).where(eq(registratieFormulier.id, f.id));
  });
}

// ---------------------------------------------------------------- verwijzingen vanuit het handboek

/** `namen` leeg = het takenoverzicht van die vestiging (als geen lijst precies zo heet). */
export type RegistratieVerwijzing = { onderdeel: "registraties" | "taken"; namen: string[]; vestigingNamen: string[]; url: string };

/**
 * Alle registraties en werklijsten die de gebruiker kan openen, met hun (oude) namen en vestiging,
 * zodat een handboekregel "Verwijzing: Registraties → Naam (Vestiging)" of "Verwijzing: Taken &
 * checklists → Naam (Vestiging)" een link kan worden.
 */
export async function registratieVerwijzingen(gebruikerId: string): Promise<RegistratieVerwijzing[]> {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const vestigingen = (await tx.select().from(vestiging).where(eq(vestiging.actief, true))).filter((v) =>
      kan(t, "registraties.invoeren", v.id),
    );
    if (vestigingen.length === 0) return [];
    const formulieren = await tx
      .select()
      .from(registratieFormulier)
      .where(
        and(
          eq(registratieFormulier.gearchiveerd, false),
          beheerder ? undefined : eq(registratieFormulier.verborgen, false),
        ),
      );
    const versieNamen = await tx
      .select({ f: registratieFormulierVersie.formulierId, naam: registratieFormulierVersie.naam })
      .from(registratieFormulierVersie);
    const uit: RegistratieVerwijzing[] = [];
    for (const f of formulieren) {
      const namen = [...new Set([f.naam, ...f.aliassen, ...versieNamen.filter((n) => n.f === f.id).map((n) => n.naam)])];
      for (const v of vestigingen) {
        if (f.vestigingId !== null && f.vestigingId !== v.id) continue;
        const code = v.code.toLowerCase();
        uit.push(
          f.soort === "taak"
            ? { onderdeel: "taken", namen, vestigingNamen: [v.naam, v.code], url: `/taken/${code}/${f.id}` }
            : { onderdeel: "registraties", namen, vestigingNamen: [v.naam, v.code], url: `/registraties/${code}/${f.id}` },
        );
      }
    }
    for (const v of vestigingen) uit.push({ onderdeel: "taken", namen: [], vestigingNamen: [v.naam, v.code], url: `/taken/${v.code.toLowerCase()}` });
    return uit;
  });
}

// ---------------------------------------------------------------- installatie

/**
 * Zet de standaardformulieren (FOH-logboek, kastelling) klaar voor elke vestiging die ze nog niet
 * heeft. Idempotent: bestaande formulieren (ook aangepaste) blijven ongemoeid. Alleen beheerder.
 */
export async function installeerStandaardFormulieren(gebruikerId: string): Promise<number> {
  return withGebruiker(gebruikerId, async (tx) => {
    const { beheerder } = await context(tx, gebruikerId);
    if (!beheerder) throw new GeenToegangFout();
    const vestigingen = await tx.select().from(vestiging);
    const bestaand = await tx.select({ vestigingId: registratieFormulier.vestigingId, naam: registratieFormulier.naam, aliassen: registratieFormulier.aliassen }).from(registratieFormulier);
    let aantal = 0;
    for (const v of vestigingen) {
      for (const s of standaardFormulieren(v.code)) {
        const al = bestaand.some((b) => b.vestigingId === v.id && (b.naam === s.naam || b.aliassen.includes(s.naam)));
        if (al) continue;
        definitieSchema.parse(s.definitie);
        if (controleerRekenmodel(s.rekenmodel, null, s.definitie)) throw new Error(`Standaardformulier ${s.naam} klopt niet.`);
        const [f] = await tx
          .insert(registratieFormulier)
          .values({ vestigingId: v.id, naam: s.naam, rekenmodel: s.rekenmodel, aliassen: s.aliassen, volgorde: s.volgorde, aangemaaktDoor: gebruikerId })
          .returning({ id: registratieFormulier.id });
        await tx.insert(registratieFormulierVersie).values({
          formulierId: f!.id,
          versienummer: 1,
          naam: s.naam,
          definitie: s.definitie,
          gepubliceerdDoor: gebruikerId,
        });
        aantal++;
      }
    }
    return aantal;
  });
}
