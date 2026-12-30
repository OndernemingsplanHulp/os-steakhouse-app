/**
 * Taken & checklists (SPEC §10.5): lijsten zijn registratieformulieren met soort "taak". Zelfde
 * basis en beveiliging als Registraties: rechten in code (laag 1) en RLS via withGebruiker (laag 2).
 * Verschil: elke wijziging wordt direct per regel in het concept bewaard (samenvoegen in de database,
 * zodat collega's elkaar niet overschrijven), en alleen de lijsten van vandaag zijn in te vullen.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, max, or, sql } from "drizzle-orm";
import { z } from "zod";
import { gebruiker, registratie, registratieConcept, registratieFormulier, registratieFormulierVersie, vestiging } from "@/kern/db/schema";
import { withGebruiker, type Tx } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import { GeenToegangFout, isBeheerder, kan, type RolToewijzing } from "@/kern/rechten";
import { context, huidigeVersie, isUniekFout, magFormulierBeheren, vandaag, vestigingOpCode } from "./service";
import {
  AFDELINGEN,
  dagIndex,
  LIJSTTYPES,
  lijstSchema,
  MOMENTEN,
  normMelding,
  passendeTaakWaarden,
  perGroep,
  regelInvoerSchema,
  regelsVoorDag,
  regelType,
  schoonInvoer,
  tePompen,
  voortgang,
  type Lijst,
  type RegelWaarde,
  type TaakWaarden,
} from "./taken";

const id = z.uuid();
const datumSchema = z.iso.date();

type FormulierRij = typeof registratieFormulier.$inferSelect;

function leesLijst(definitie: unknown): Lijst {
  return lijstSchema.parse(definitie);
}

/** Lijst (soort taak) van deze vestiging, niet gearchiveerd; verborgen alleen voor de beheerder. */
async function lijstVoorVestiging(tx: Tx, lijstId: string, vestigingId: string, beheerder: boolean): Promise<FormulierRij> {
  const p = id.safeParse(lijstId);
  if (!p.success) throw new GeenToegangFout();
  const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, p.data));
  if (!f || f.gearchiveerd || f.soort !== "taak" || (f.verborgen && !beheerder) || (f.vestigingId !== null && f.vestigingId !== vestigingId)) {
    throw new GeenToegangFout();
  }
  return f;
}

async function namen(tx: Tx, ids: readonly (string | undefined)[]): Promise<Record<string, string>> {
  const uniek = [...new Set(ids.filter((x): x is string => !!x))];
  if (uniek.length === 0) return {};
  const rijen = await tx.select({ id: gebruiker.id, naam: gebruiker.name }).from(gebruiker).where(inArray(gebruiker.id, uniek));
  return Object.fromEntries(rijen.map((r) => [r.id, r.naam]));
}

/** Laatste versie van de (eventueel gecorrigeerde) afgeronde registratie per lijst op een dag. */
async function afgerondOpDag(tx: Tx, lijstIds: string[], vestigingId: string, datum: string) {
  if (lijstIds.length === 0) return new Map<string, typeof registratie.$inferSelect & { eersteDoor: string; eersteOp: Date }>();
  const rijen = await tx
    .select()
    .from(registratie)
    .where(and(inArray(registratie.formulierId, lijstIds), eq(registratie.vestigingId, vestigingId), eq(registratie.datum, datum)))
    .orderBy(asc(registratie.opgeslagenOp));
  const uit = new Map<string, typeof registratie.$inferSelect & { eersteDoor: string; eersteOp: Date }>();
  for (const r of rijen) {
    const eerste = uit.get(r.formulierId);
    uit.set(r.formulierId, { ...r, eersteDoor: eerste?.eersteDoor ?? r.ingevuldDoor, eersteOp: eerste?.eersteOp ?? r.opgeslagenOp });
  }
  return uit;
}

// ---------------------------------------------------------------- navigatie en overzicht

export async function takenVestigingen(gebruikerId: string) {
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

export type LijstStand = {
  id: string;
  naam: string;
  type: Lijst["type"];
  /** Namen van de groepen die op deze dag op de lijst staan. */
  groepen: string[];
  afdeling: Lijst["afdeling"];
  moment: Lijst["moment"];
  voorMorgen: boolean;
  afvinken: boolean;
  verborgen: boolean;
  klaar: number;
  totaal: number;
  stand: "afgerond" | "bezig" | null;
  laatst: { naam: string; op: Date } | null;
  melding: ReturnType<typeof normMelding>;
};

/** Alle lijsten van een vestiging die op deze dag gelden, met hun stand. `null` = geen toegang. */
export async function takenOverzicht(gebruikerId: string, code: string, datum?: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const v = await vestigingOpCode(tx, code);
    if (!v || !kan(t, "registraties.invoeren", v.id)) return null;
    const dag = datum && datumSchema.safeParse(datum).success ? datum : vandaag();
    const d = dagIndex(dag);

    const formulieren = await tx
      .select()
      .from(registratieFormulier)
      .where(
        and(
          eq(registratieFormulier.soort, "taak"),
          eq(registratieFormulier.gearchiveerd, false),
          or(isNull(registratieFormulier.vestigingId), eq(registratieFormulier.vestigingId, v.id)),
          beheerder ? undefined : eq(registratieFormulier.verborgen, false),
        ),
      )
      .orderBy(asc(registratieFormulier.volgorde), asc(registratieFormulier.naam));
    const ids = formulieren.map((f) => f.id);
    const versies = ids.length
      ? await tx
          .select()
          .from(registratieFormulierVersie)
          .where(inArray(registratieFormulierVersie.formulierId, ids))
          .orderBy(desc(registratieFormulierVersie.versienummer))
      : [];
    const concepten = ids.length
      ? await tx
          .select()
          .from(registratieConcept)
          .where(and(inArray(registratieConcept.formulierId, ids), eq(registratieConcept.vestigingId, v.id), eq(registratieConcept.datum, dag)))
      : [];
    const afgerond = kan(t, "registraties.bekijken", v.id) ? await afgerondOpDag(tx, ids, v.id, dag) : new Map();
    const wie = await namen(tx, [...concepten.map((c) => c.bijgewerktDoor), ...[...afgerond.values()].map((r) => r.eersteDoor)]);

    const lijsten: LijstStand[] = [];
    for (const f of formulieren) {
      const versie = versies.find((x) => x.formulierId === f.id);
      const r = afgerond.get(f.id);
      // Afgerond: tel met de versie waarmee is afgerond.
      const def = lijstSchema.safeParse(r ? versies.find((x) => x.id === r.formulierVersieId)?.definitie : versie?.definitie);
      if (!def.success || (!r && !def.data.dagen[d])) continue;
      const c = concepten.find((x) => x.formulierId === f.id);
      const w = passendeTaakWaarden(def.data, d, r ? r.waarden : c?.waarden);
      const { klaar, totaal } = voortgang(def.data, d, w);
      lijsten.push({
        id: f.id,
        naam: f.naam,
        type: def.data.type,
        groepen: perGroep(def.data, regelsVoorDag(def.data, d)).flatMap((g) => g.naam || []),
        afdeling: def.data.afdeling,
        moment: def.data.moment,
        voorMorgen: def.data.voorMorgen,
        afvinken: f.afvinken,
        verborgen: f.verborgen,
        klaar,
        totaal,
        stand: r ? "afgerond" : c ? "bezig" : null,
        laatst: r ? { naam: wie[r.eersteDoor] ?? "", op: r.eersteOp } : c ? { naam: wie[c.bijgewerktDoor] ?? "", op: c.bijgewerktOp } : null,
        melding: r ? null : normMelding(def.data, d),
      });
    }
    return { vestiging: v, datum: dag, vandaag: vandaag(), lijsten, magBeheren: magFormulierBeheren(t, v.id) };
  });
}

// ---------------------------------------------------------------- één lijst

/**
 * Eén lijst op een dag: de regels met normen van die dagkaart, en wat er is ingevuld (concept of
 * afgerond). Alleen vandaag en nog niet afgerond is `bewerkbaar`. `null` = geen toegang.
 */
export async function takenLijst(gebruikerId: string, code: string, lijstId: string, datum?: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const v = await vestigingOpCode(tx, code);
    if (!v || !kan(t, "registraties.invoeren", v.id)) return null;
    let f: FormulierRij;
    try {
      f = await lijstVoorVestiging(tx, lijstId, v.id, beheerder);
    } catch {
      return null;
    }
    const nu = vandaag();
    const dag = datum && datumSchema.safeParse(datum).success ? datum : nu;
    const d = dagIndex(dag);
    const huidig = await huidigeVersie(tx, f.id);
    const r = kan(t, "registraties.bekijken", v.id) ? (await afgerondOpDag(tx, [f.id], v.id, dag)).get(f.id) : undefined;
    const [versie] = r
      ? await tx.select().from(registratieFormulierVersie).where(eq(registratieFormulierVersie.id, r.formulierVersieId))
      : [huidig];
    const lijst = leesLijst(versie!.definitie);
    const [c] = r
      ? []
      : await tx
          .select()
          .from(registratieConcept)
          .where(and(eq(registratieConcept.formulierId, f.id), eq(registratieConcept.vestigingId, v.id), eq(registratieConcept.datum, dag)));
    const waarden = passendeTaakWaarden(lijst, d, r ? r.waarden : c?.waarden);
    const wie = await namen(tx, [...Object.values(waarden.regels).map((w) => w.door), r?.eersteDoor, r?.ingevuldDoor, c?.bijgewerktDoor]);
    return {
      vestiging: v,
      lijst: { id: f.id, naam: versie!.naam, versieId: versie!.id, ...lijst, afvinken: f.afvinken, verborgen: f.verborgen },
      datum: dag,
      vandaag: nu,
      regels: regelsVoorDag(lijst, d),
      waarden,
      namen: wie,
      bewerkbaar: dag === nu && !r,
      concept: c ? { door: wie[c.bijgewerktDoor] ?? "", op: c.bijgewerktOp } : null,
      afgerond: r
        ? {
            id: r.id,
            door: wie[r.eersteDoor] ?? "",
            op: r.eersteOp,
            gecorrigeerd: r.vorigeId ? { door: wie[r.ingevuldDoor] ?? "", op: r.opgeslagenOp, reden: r.correctieReden ?? "" } : null,
          }
        : null,
      magCorrigeren: !!r && kan(t, "registraties.corrigeren", v.id),
      melding: r ? null : normMelding(lijst, d),
    };
  });
}

// ---------------------------------------------------------------- invullen (automatisch bewaren)

const doelInvoer = z.object({ vestigingId: id, lijstId: id, versieId: id, datum: datumSchema });
type Doel = z.infer<typeof doelInvoer>;

/** Controle voor elke wijziging: recht, lijst, actuele versie, vandaag en nog niet afgerond. */
async function voorbereiden(tx: Tx, gebruikerId: string, doel: Doel) {
  const { t, beheerder } = await context(tx, gebruikerId);
  if (!kan(t, "registraties.invoeren", doel.vestigingId)) throw new GeenToegangFout();
  const f = await lijstVoorVestiging(tx, doel.lijstId, doel.vestigingId, beheerder);
  if (doel.datum !== vandaag()) throw new GebruikersFout("Alleen de takenlijsten van vandaag zijn in te vullen.");
  const versie = await huidigeVersie(tx, f.id);
  if (versie.id !== doel.versieId) throw new GebruikersFout("De takenlijst is intussen gewijzigd. Laad de pagina opnieuw; wat je al hebt ingevuld blijft bewaard.");
  const [klaar] = await tx
    .select({ id: registratie.id })
    .from(registratie)
    .where(and(eq(registratie.formulierId, f.id), eq(registratie.vestigingId, doel.vestigingId), eq(registratie.datum, doel.datum)))
    .limit(1);
  if (klaar) throw new GebruikersFout("Deze takenlijst is vandaag al afgerond.");
  return { f, versie, lijst: leesLijst(versie.definitie) };
}

/** Voegt `deel` samen met het concept van vandaag (maakt het concept aan als het er nog niet is). */
async function bewaarInConcept(tx: Tx, gebruikerId: string, doel: Doel, deel: Record<string, unknown>) {
  const json = JSON.stringify(deel);
  const [rij] = await tx
    .insert(registratieConcept)
    .values({
      formulierId: doel.lijstId,
      formulierVersieId: doel.versieId,
      vestigingId: doel.vestigingId,
      datum: doel.datum,
      waarden: sql`${json}::jsonb`,
      bijgewerktDoor: gebruikerId,
    })
    .onConflictDoUpdate({
      target: [registratieConcept.formulierId, registratieConcept.vestigingId, registratieConcept.datum],
      set: {
        // Per sleutel samenvoegen: regels worden per regel vervangen, de rest per veld.
        waarden: sql`${registratieConcept.waarden} || jsonb_build_object('regels', coalesce(${registratieConcept.waarden}->'regels', '{}'::jsonb) || coalesce(${json}::jsonb->'regels', '{}'::jsonb)) || (${json}::jsonb - 'regels')`,
        formulierVersieId: doel.versieId,
        bijgewerktDoor: gebruikerId,
        bijgewerktOp: new Date(),
      },
    })
    .returning({ op: registratieConcept.bijgewerktOp });
  return rij!.op;
}

/** Eén regel bijwerken (vinkje, bestelling, voorraad). Wordt direct bewaard. */
export async function bewaarTaakRegel(gebruikerId: string, invoer: Doel & { regelId: string; waarde: unknown }) {
  const i = doelInvoer.extend({ regelId: z.string().max(40), waarde: regelInvoerSchema }).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { f, lijst } = await voorbereiden(tx, gebruikerId, i);
    const regel = regelsVoorDag(lijst, dagIndex(i.datum)).find((r) => r.id === i.regelId);
    if (!regel) throw new GebruikersFout("Deze regel staat vandaag niet op de takenlijst.");
    const w = schoonInvoer(regelType(lijst, regel), i.waarde);
    if (w.tePompen !== undefined && tePompen(regel.norm, 0) !== null) delete w.tePompen; // rekent de app zelf
    if (!f.afvinken) delete w.klaar; // afvinken uit: alleen de invulvelden
    const op = new Date();
    const waarde: RegelWaarde = { ...w, door: gebruikerId, op: op.toISOString() };
    await bewaarInConcept(tx, gebruikerId, i, { regels: { [regel.id]: waarde } });
    return { op };
  });
}

export async function bewaarTaakToelichting(gebruikerId: string, invoer: Doel & { toelichting: string }) {
  const i = doelInvoer.extend({ toelichting: z.string().max(2000) }).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    await voorbereiden(tx, gebruikerId, i);
    return { op: await bewaarInConcept(tx, gebruikerId, i, { toelichting: i.toelichting.trim() }) };
  });
}

/** Uitkomsten voor de historie: voortgang en (sauzen) het berekende Te pompen. */
function uitkomsten(lijst: Lijst, dag: number, w: TaakWaarden) {
  const { klaar, totaal } = voortgang(lijst, dag, w);
  const pompen: Record<string, number> = {};
  if (lijst.type === "inventaris") {
    for (const r of regelsVoorDag(lijst, dag)) {
      const x = tePompen(r.norm, w.regels[r.id]?.voorraad);
      if (x !== null) pompen[r.id] = x;
    }
  }
  return { klaar, totaal, ...(Object.keys(pompen).length ? { tePompen: pompen } : {}) };
}

/** Rondt de lijst van vandaag af met wat er in het concept staat (ook met open punten). */
export async function rondTaakAf(gebruikerId: string, invoer: Doel & { toelichting?: string }) {
  const i = doelInvoer.extend({ toelichting: z.string().max(2000).optional() }).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { f, versie, lijst } = await voorbereiden(tx, gebruikerId, i);
    if (!f.afvinken) throw new GebruikersFout("Afvinken staat uit voor deze takenlijst; afronden is niet nodig.");
    const d = dagIndex(i.datum);
    const [c] = await tx
      .select()
      .from(registratieConcept)
      .where(and(eq(registratieConcept.formulierId, f.id), eq(registratieConcept.vestigingId, i.vestigingId), eq(registratieConcept.datum, i.datum)));
    const ruw = { ...((c?.waarden as object) ?? {}), ...(i.toelichting !== undefined ? { toelichting: i.toelichting } : {}) };
    const waarden = passendeTaakWaarden(lijst, d, ruw);
    const nieuwId = randomUUID();
    try {
      await tx.transaction(async (sp) => {
        await sp.insert(registratie).values({
          id: nieuwId,
          origineelId: nieuwId,
          formulierId: f.id,
          formulierVersieId: versie.id,
          vestigingId: i.vestigingId,
          datum: i.datum,
          waarden,
          uitkomsten: uitkomsten(lijst, d, waarden),
          ingevuldDoor: gebruikerId,
        });
      });
    } catch (fout) {
      if (isUniekFout(fout)) throw new GebruikersFout("Deze takenlijst is vandaag al afgerond.");
      throw fout;
    }
    await tx
      .delete(registratieConcept)
      .where(and(eq(registratieConcept.formulierId, f.id), eq(registratieConcept.vestigingId, i.vestigingId), eq(registratieConcept.datum, i.datum)));
    return { id: nieuwId };
  });
}

const correctieInvoer = z.object({
  vorigeId: id,
  regels: z.record(z.string().max(40), regelInvoerSchema),
  toelichting: z.string().max(2000).default(""),
  reden: z.string().trim().min(1, "Geef een reden voor de correctie.").max(1000),
});

/**
 * Correctie op een afgeronde lijst (manager/beheerder): nieuwe versie met reden. Bij gewijzigde
 * regels wordt de corrector "door"; ongewijzigde regels houden hun oorspronkelijke uitvoerder.
 */
export async function corrigeerTaak(gebruikerId: string, invoer: z.input<typeof correctieInvoer>) {
  const i = correctieInvoer.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const [vorige] = await tx.select().from(registratie).where(eq(registratie.id, i.vorigeId));
    if (!vorige || !kan(t, "registraties.corrigeren", vorige.vestigingId)) throw new GeenToegangFout();
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, vorige.formulierId));
    if (f?.soort !== "taak" || (f.verborgen && !isBeheerder(t))) throw new GeenToegangFout();
    const [opvolger] = await tx.select({ id: registratie.id }).from(registratie).where(eq(registratie.vorigeId, vorige.id));
    if (opvolger) throw new GebruikersFout("Er is intussen al een nieuwere versie. Open de takenlijst opnieuw.");
    const [versie] = await tx.select().from(registratieFormulierVersie).where(eq(registratieFormulierVersie.id, vorige.formulierVersieId));
    const lijst = leesLijst(versie!.definitie);
    const d = dagIndex(vorige.datum);
    const oud = passendeTaakWaarden(lijst, d, vorige.waarden);
    const nieuw = passendeTaakWaarden(lijst, d, { regels: i.regels, toelichting: i.toelichting });
    const op = new Date().toISOString();
    for (const [rid, w] of Object.entries(nieuw.regels)) {
      const o = oud.regels[rid];
      const type = regelType(lijst, lijst.regels.find((r) => r.id === rid)!);
      const zelfde = o && JSON.stringify(schoonInvoer(type, o)) === JSON.stringify(schoonInvoer(type, w));
      nieuw.regels[rid] = zelfde ? o : { ...w, door: gebruikerId, op };
    }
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
          waarden: nieuw,
          uitkomsten: uitkomsten(lijst, d, nieuw),
          ingevuldDoor: gebruikerId,
        });
      });
    } catch (fout) {
      if (isUniekFout(fout)) throw new GebruikersFout("Er is intussen al een nieuwere versie. Open de takenlijst opnieuw.");
      throw fout;
    }
    return { id: nieuwId };
  });
}

// ---------------------------------------------------------------- beheer (weeklijst-editor)

export function magLijstBeheren(t: readonly RolToewijzing[], vestigingId: string | null) {
  return magFormulierBeheren(t, vestigingId);
}

/** Lijsten die de gebruiker mag beheren (beheerder: alle; manager: eigen vestiging). */
export async function beheerbareLijsten(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const rijen = await tx
      .select({
        id: registratieFormulier.id,
        naam: registratieFormulier.naam,
        vestigingId: registratieFormulier.vestigingId,
        vestigingNaam: vestiging.naam,
        gearchiveerd: registratieFormulier.gearchiveerd,
        verborgen: registratieFormulier.verborgen,
        afvinken: registratieFormulier.afvinken,
        versienummer: max(registratieFormulierVersie.versienummer),
      })
      .from(registratieFormulier)
      .leftJoin(vestiging, eq(vestiging.id, registratieFormulier.vestigingId))
      .innerJoin(registratieFormulierVersie, eq(registratieFormulierVersie.formulierId, registratieFormulier.id))
      .where(eq(registratieFormulier.soort, "taak"))
      .groupBy(registratieFormulier.id, vestiging.naam)
      .orderBy(asc(vestiging.naam), asc(registratieFormulier.volgorde), asc(registratieFormulier.naam));
    const ids = rijen.map((r) => r.id);
    const versies = ids.length
      ? await tx.select().from(registratieFormulierVersie).where(inArray(registratieFormulierVersie.formulierId, ids))
      : [];
    const regels = rijen
      .filter((r) => magLijstBeheren(t, r.vestigingId))
      .map((r) => {
        const def = lijstSchema.safeParse(versies.find((x) => x.formulierId === r.id && x.versienummer === r.versienummer)?.definitie);
        const leegOp = def.success ? def.data.dagen.flatMap((aan, d) => (aan && normMelding(def.data, d) ? [d] : [])) : [];
        const d = def.success ? def.data : null;
        return { ...r, versienummer: r.versienummer ?? 1, type: d?.type ?? null, afdeling: d?.afdeling ?? null, moment: d?.moment ?? null, meldingOp: leegOp };
      });
    const vestigingen = (
      await tx.select({ id: vestiging.id, code: vestiging.code, naam: vestiging.naam }).from(vestiging).where(eq(vestiging.actief, true)).orderBy(asc(vestiging.naam))
    ).filter((v) => magLijstBeheren(t, v.id));
    return { regels, vestigingen };
  });
}

export async function lijstVoorBeheer(gebruikerId: string, lijstId: string) {
  const p = id.safeParse(lijstId);
  if (!p.success) return null;
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, p.data));
    if (!f || f.soort !== "taak" || !magLijstBeheren(t, f.vestigingId)) return null;
    const versie = await huidigeVersie(tx, f.id);
    const [v] = f.vestigingId ? await tx.select({ naam: vestiging.naam, code: vestiging.code }).from(vestiging).where(eq(vestiging.id, f.vestigingId)) : [];
    return {
      lijst: { id: f.id, naam: versie.naam, gearchiveerd: f.gearchiveerd, vestigingNaam: v?.naam ?? null, vestigingCode: v?.code ?? null },
      versie: { nummer: versie.versienummer, op: versie.gepubliceerdOp },
      definitie: leesLijst(versie.definitie),
    };
  });
}

const naamSchema = z.string().trim().min(1, "Geef de takenlijst een naam.").max(80);

/**
 * Afvinken aan/uit of verbergen voor een of meer lijsten (SPEC §13.28). Beheerder: alle lijsten;
 * manager: alleen die van de eigen vestiging. Geldt meteen; ingevulde lijsten blijven bewaard.
 */
export async function zetLijstInstelling(gebruikerId: string, invoer: { ids: string[]; afvinken?: boolean; verborgen?: boolean }) {
  const i = z
    .object({ ids: z.array(id).min(1).max(200), afvinken: z.boolean().optional(), verborgen: z.boolean().optional() })
    .refine((x) => x.afvinken !== undefined || x.verborgen !== undefined)
    .parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const rijen = await tx.select().from(registratieFormulier).where(inArray(registratieFormulier.id, i.ids));
    if (rijen.length !== new Set(i.ids).size || rijen.some((f) => f.soort !== "taak" || !magLijstBeheren(t, f.vestigingId))) {
      throw new GeenToegangFout();
    }
    const set = { ...(i.afvinken !== undefined ? { afvinken: i.afvinken } : {}), ...(i.verborgen !== undefined ? { verborgen: i.verborgen } : {}) };
    await tx.update(registratieFormulier).set(set).where(inArray(registratieFormulier.id, i.ids));
    return null;
  });
}

/** Nieuwe volgorde van lijsten van één vestiging (de volgorde van `ids`). */
export async function zetLijstVolgorde(gebruikerId: string, ids: string[]) {
  const i = z.array(id).min(1).max(200).parse(ids);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const rijen = await tx.select().from(registratieFormulier).where(inArray(registratieFormulier.id, i));
    const vestigingen = new Set(rijen.map((f) => f.vestigingId));
    if (rijen.length !== new Set(i).size || vestigingen.size !== 1 || rijen.some((f) => f.soort !== "taak" || !magLijstBeheren(t, f.vestigingId))) {
      throw new GeenToegangFout();
    }
    for (const [n, lijstId] of i.entries()) await tx.update(registratieFormulier).set({ volgorde: (n + 1) * 10 }).where(eq(registratieFormulier.id, lijstId));
    return null;
  });
}

/** Nieuwe lijst voor een vestiging, met één lege regel. */
export async function maakLijst(
  gebruikerId: string,
  invoer: { naam: string; vestigingId: string; type: string; afdeling: string; moment: string },
) {
  const i = z
    .object({ naam: naamSchema, vestigingId: id, type: z.enum(LIJSTTYPES), afdeling: z.enum(AFDELINGEN), moment: z.enum(MOMENTEN) })
    .parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    if (!magLijstBeheren(t, i.vestigingId)) throw new GeenToegangFout();
    const alle = [true, true, true, true, true, true, true];
    const definitie: Lijst = {
      type: i.type,
      afdeling: i.afdeling,
      moment: i.moment,
      voorMorgen: false,
      instructie: "",
      kolom: i.type === "bestel" ? "Nodig" : i.type === "inventaris" ? "Totaal nodig" : i.type === "hoeveelheden" ? "Hoeveelheid" : "",
      dagen: alle,
      leegJuist: alle.map(() => false),
      regels: [{ id: "R001", tekst: "Nieuwe regel", normen: ["", "", "", "", "", "", ""], dagen: alle, bron: [] }],
    };
    const [f] = await tx
      .insert(registratieFormulier)
      .values({ naam: i.naam, soort: "taak", vestigingId: i.vestigingId, aangemaaktDoor: gebruikerId, volgorde: 1000 })
      .returning({ id: registratieFormulier.id });
    await tx.insert(registratieFormulierVersie).values({ formulierId: f!.id, versienummer: 1, naam: i.naam, definitie, gepubliceerdDoor: gebruikerId });
    return { id: f!.id };
  });
}

/** Publiceert een nieuwe versie van de weeklijst. Eerder ingevulde lijsten blijven bij hun versie. */
export async function publiceerLijst(gebruikerId: string, lijstId: string, invoer: { naam: string; definitie: unknown; basisVersie: number }) {
  const i = z.object({ naam: naamSchema, definitie: lijstSchema, basisVersie: z.number().int().positive() }).parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { t } = await context(tx, gebruikerId);
    const p = id.safeParse(lijstId);
    if (!p.success) throw new GeenToegangFout();
    const [f] = await tx.select().from(registratieFormulier).where(eq(registratieFormulier.id, p.data));
    if (!f || f.soort !== "taak" || !magLijstBeheren(t, f.vestigingId)) throw new GeenToegangFout();
    const vorige = await huidigeVersie(tx, f.id);
    if (vorige.versienummer !== i.basisVersie) throw new GebruikersFout("Iemand anders heeft deze takenlijst intussen gewijzigd. Laad de pagina opnieuw.");
    // Bron-ID's horen bij de import en blijven bewaard, ook als de editor ze niet meestuurt.
    const bron = new Map(leesLijst(vorige.definitie).regels.map((r) => [r.id, r.bron]));
    const definitie: Lijst = { ...i.definitie, regels: i.definitie.regels.map((r) => ({ ...r, bron: bron.get(r.id) ?? r.bron })) };
    const nummer = vorige.versienummer + 1;
    await tx.insert(registratieFormulierVersie).values({ formulierId: f.id, versienummer: nummer, naam: i.naam, definitie, gepubliceerdDoor: gebruikerId });
    if (i.naam !== f.naam) await tx.update(registratieFormulier).set({ naam: i.naam }).where(eq(registratieFormulier.id, f.id));
    return { versienummer: nummer };
  });
}

// ---------------------------------------------------------------- import (eenmalig, beheerder)

export const importSchema = z.object({
  vestiging: z.string().max(20),
  lijsten: z.array(z.object({ naam: naamSchema, aliassen: z.array(naamSchema).default([]), volgorde: z.number().int(), definitie: lijstSchema })).min(1).max(200),
});

/**
 * Zet de lijsten van een vestiging klaar uit een importbestand. Idempotent: een lijst met dezelfde
 * naam bij die vestiging blijft ongemoeid (ook als hij is aangepast). Alleen beheerder.
 */
export async function importeerLijsten(gebruikerId: string, invoer: unknown): Promise<number> {
  const i = importSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const { beheerder } = await context(tx, gebruikerId);
    if (!beheerder) throw new GeenToegangFout();
    const v = await vestigingOpCode(tx, i.vestiging);
    if (!v) throw new GebruikersFout(`Vestiging ${i.vestiging} bestaat niet.`);
    const bestaand = await tx
      .select({ naam: registratieFormulier.naam })
      .from(registratieFormulier)
      .where(and(eq(registratieFormulier.vestigingId, v.id), eq(registratieFormulier.soort, "taak")));
    let aantal = 0;
    for (const l of i.lijsten) {
      if (bestaand.some((b) => b.naam === l.naam)) continue;
      const [f] = await tx
        .insert(registratieFormulier)
        .values({ naam: l.naam, aliassen: l.aliassen, soort: "taak", vestigingId: v.id, volgorde: l.volgorde, aangemaaktDoor: gebruikerId })
        .returning({ id: registratieFormulier.id });
      await tx.insert(registratieFormulierVersie).values({ formulierId: f!.id, versienummer: 1, naam: l.naam, definitie: l.definitie, gepubliceerdDoor: gebruikerId });
      aantal++;
    }
    return aantal;
  });
}
