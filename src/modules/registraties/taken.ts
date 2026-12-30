/**
 * Taken & checklists (SPEC §10.5): de definitie van een lijst (weeklijst) en de pure regels
 * eromheen. Een lijst is een registratieformulier met soort "taak". Per regel staan de normen per
 * dagkaart (ma–zo) en op welke dagen de regel geldt. Lege norm = "norm ontbreekt", nooit nul.
 */
import { z } from "zod";

export const DAGEN = ["ma", "di", "wo", "do", "vr", "za", "zo"] as const;
export const DAGNAMEN = ["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"] as const;
export const LIJSTTYPES = ["checklist", "hoeveelheden", "bestel", "inventaris", "dagkaart"] as const;
/** Wat een groep op een dagkaart kan zijn. */
export const GROEPTYPES = ["checklist", "hoeveelheden", "bestel"] as const;
export const AFDELINGEN = ["foh", "keuken"] as const;
export const MOMENTEN = ["opening", "overdag", "sluiting"] as const;

export type Lijsttype = (typeof LIJSTTYPES)[number];
/** Hoe je een regel invult; op een dagkaart bepaalt de groep dat. */
export type Regeltype = Exclude<Lijsttype, "dagkaart">;
export type Afdeling = (typeof AFDELINGEN)[number];

export const AFDELING_NAAM: Record<Afdeling, string> = { foh: "Front of house", keuken: "Keuken" };
export const MOMENT_NAAM: Record<(typeof MOMENTEN)[number], string> = { opening: "Openen", overdag: "Voorbereiden", sluiting: "Sluiten" };
export const TYPE_NAAM: Record<Lijsttype, string> = {
  checklist: "Checklist",
  hoeveelheden: "Hoeveelhedenlijst",
  bestel: "Bestellijst",
  inventaris: "Inventarisatielijst",
  dagkaart: "Dagkaart",
};

const week = <T extends z.ZodType>(s: T) => z.array(s).length(7);

export const regelSchema = z.object({
  /** Vaste sleutel binnen de lijst (bijv. "R001"); waarden en een latere herimport hangen eraan. */
  id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/, "Ongeldige regelsleutel."),
  tekst: z.string().trim().min(1, "Een regel heeft tekst nodig.").max(500),
  /** Norm per dagkaart ma–zo; "" = norm ontbreekt. Alleen bij lijsten met een normkolom. */
  normen: week(z.string().trim().max(200)),
  /** Op welke dagen de regel op de lijst staat. */
  dagen: week(z.boolean()),
  /** Bron-ID's uit het Word-document (Lijst-ID/Regel-ID), voor een latere herimport. */
  bron: z.array(z.string().max(80)).max(14).default([]),
  /** Sleutel van de groep waar de regel in staat; leeg = zonder groep. */
  groep: z.string().max(40).optional(),
});

/** Blok regels met een eigen kop (bijv. een leverancier), een vaste tekst eronder en een plek op het blad. */
export const groepSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/, "Ongeldige groepsleutel."),
  naam: z.string().trim().min(1, "Een groep heeft een naam nodig.").max(80),
  notitie: z.string().trim().max(500).default(""),
  blad: z.number().int().min(1).max(4).optional(),
  kant: z.enum(["links", "rechts"]).optional(),
  /** Regels nummeren, zoals op papier. */
  nummers: z.boolean().optional(),
  // Alleen op een dagkaart: soort, kop van de normkolom, "voor morgen" en bewust leeg per dag.
  type: z.enum(GROEPTYPES).optional(),
  kolom: z.string().trim().max(40).optional(),
  voorMorgen: z.boolean().optional(),
  leegJuist: week(z.boolean()).optional(),
});

export const lijstSchema = z
  .object({
    type: z.enum(LIJSTTYPES),
    afdeling: z.enum(AFDELINGEN),
    moment: z.enum(MOMENTEN),
    /** Uithalen en bestellen: bedoeld voor morgen, maar met de dagkaart van vandaag (geen verschuiving). */
    voorMorgen: z.boolean().default(false),
    instructie: z.string().trim().max(4000).default(""),
    /** Kop van de normkolom, bijv. "Uithalen", "Nodig", "Totaal nodig". */
    kolom: z.string().trim().max(40).default(""),
    /** Op welke dagen de lijst zelf op het overzicht staat. */
    dagen: week(z.boolean()),
    /** Dagkaart bewust leeg ("Leeg is juist"): dan geen melding meer. */
    leegJuist: week(z.boolean()).default([false, false, false, false, false, false, false]),
    /** Groepen op volgorde, links en rechts op een of meer bladen zoals op papier. */
    groepen: z.array(groepSchema).max(12).optional(),
    regels: z.array(regelSchema).min(1, "Een takenlijst heeft minstens één regel.").max(200),
  })
  .superRefine((l, ctx) => {
    const ids = new Set<string>();
    for (const r of l.regels) {
      if (ids.has(r.id)) ctx.addIssue({ code: "custom", message: `Regelsleutel ${r.id} komt dubbel voor.` });
      ids.add(r.id);
    }
  });

export type Lijst = z.infer<typeof lijstSchema>;
export type Regel = z.infer<typeof regelSchema>;
export type Groep = z.infer<typeof groepSchema>;

export const heeftNormen = (type: Lijsttype) => type !== "checklist";

/** Hoe een regel werkt: het lijsttype, of op een dagkaart het type van zijn groep. */
export function regelType(l: Pick<Lijst, "type" | "groepen">, r: { groep?: string }): Regeltype {
  if (l.type !== "dagkaart") return l.type;
  return l.groepen?.find((g) => g.id === r.groep)?.type ?? "checklist";
}

// ---------------------------------------------------------------- dagen

/** Index 0–6 (ma–zo) van een datum JJJJ-MM-DD. */
export function dagIndex(datum: string): number {
  const d = new Date(`${datum}T12:00:00Z`).getUTCDay(); // 0 = zondag
  return (d + 6) % 7;
}

export function verschuif(datum: string, dagen: number): string {
  const d = new Date(`${datum}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dagen);
  return d.toISOString().slice(0, 10);
}

/** De regels die op deze dag op de lijst staan, met de norm van die dagkaart. */
export function regelsVoorDag(l: Lijst, dag: number) {
  return l.regels.filter((r) => r.dagen[dag]).map((r) => ({ id: r.id, tekst: r.tekst, norm: heeftNormen(regelType(l, r)) ? r.normen[dag]! : "", ...(r.groep ? { groep: r.groep } : {}) }));
}
export type DagRegel = ReturnType<typeof regelsVoorDag>[number];

/** Regels per groep, in de volgorde van de groepen; regels zonder (bekende) groep eerst. Lege groepen vallen weg. */
export function perGroep<R extends { groep?: string }>(l: Pick<Lijst, "groepen">, regels: readonly R[]) {
  const groepen = l.groepen ?? [];
  const los: Groep & { regels: R[] } = { id: "", naam: "", notitie: "", regels: regels.filter((r) => !groepen.some((g) => g.id === r.groep)) };
  return [los, ...groepen.map((g) => ({ ...g, regels: regels.filter((r) => r.groep === g.id) }))].filter((g) => g.regels.length > 0);
}

/** Groepen per blad, verdeeld over links en rechts. */
export function perBlad<R extends { groep?: string }>(l: Pick<Lijst, "groepen">, regels: readonly R[]) {
  const alle = perGroep(l, regels);
  return [...new Set(alle.map((g) => g.blad ?? 1))]
    .sort((a, b) => a - b)
    .map((blad) => {
      const hier = alle.filter((g) => (g.blad ?? 1) === blad);
      return { blad, links: hier.filter((g) => g.kant !== "rechts"), rechts: hier.filter((g) => g.kant === "rechts") };
    });
}

/** `leegIn`: groepen op een dagkaart zonder enige norm op deze dag. */
export type NormMelding = { soort: "leeg" } | { soort: "ontbreekt"; aantal: number; leegIn?: string[] } | null;

/** Melding voor managers en beheerders: dagkaart helemaal leeg, of een aantal normen ontbreekt. */
export function normMelding(l: Lijst, dag: number): NormMelding {
  if (!heeftNormen(l.type)) return null;
  const regels = regelsVoorDag(l, dag);
  if (l.type === "dagkaart") {
    const leegIn: string[] = [];
    let aantal = 0;
    for (const g of perGroep(l, regels)) {
      if (!heeftNormen(regelType(l, { groep: g.id }))) continue;
      const n = g.regels.filter((r) => !r.norm).length;
      if (n < g.regels.length) aantal += n;
      else if (!g.leegJuist?.[dag]) leegIn.push(g.naam);
    }
    return aantal || leegIn.length ? { soort: "ontbreekt", aantal, ...(leegIn.length ? { leegIn } : {}) } : null;
  }
  const leeg = regels.filter((r) => !r.norm).length;
  if (leeg === 0 || regels.length === 0) return null;
  if (leeg === regels.length) return l.leegJuist[dag] ? null : { soort: "leeg" };
  return { soort: "ontbreekt", aantal: leeg };
}

// ---------------------------------------------------------------- invoer

/** Wat je per regel invult. `door`/`op` zet de server: wie het laatst iets aan de regel deed. */
export const regelInvoerSchema = z
  .object({
    klaar: z.boolean().optional(),
    bestel: z.string().trim().max(100).optional(),
    voorraad: z.number().min(0).max(100000).optional(),
    tePompen: z.number().min(0).max(100000).optional(),
  })
  .strict();
export type RegelInvoer = z.infer<typeof regelInvoerSchema>;
export type RegelWaarde = RegelInvoer & { door?: string; op?: string };
export type TaakWaarden = { regels: Record<string, RegelWaarde>; toelichting?: string };

const VELDEN: Record<Regeltype, readonly (keyof RegelInvoer)[]> = {
  checklist: ["klaar"],
  hoeveelheden: ["klaar"],
  bestel: ["bestel"],
  inventaris: ["voorraad", "tePompen", "klaar"],
};

/** Houdt alleen de velden over die bij dit lijsttype horen; lege tekst = niet ingevuld. */
export function schoonInvoer(type: Regeltype, invoer: RegelInvoer): RegelInvoer {
  const uit: RegelInvoer = {};
  for (const k of VELDEN[type]) {
    const v = invoer[k];
    if (v === undefined || v === "" || v === false) continue;
    (uit as Record<string, unknown>)[k] = v;
  }
  return uit;
}

const leeg = (w: RegelInvoer | undefined) => !w || Object.keys(w).filter((k) => k !== "door" && k !== "op").length === 0;

/** Ruwe (concept)waarden → alleen geldige invoer voor de regels van deze dag. */
export function passendeTaakWaarden(l: Lijst, dag: number, ruw: unknown): TaakWaarden {
  const r = (ruw && typeof ruw === "object" ? ruw : {}) as { regels?: Record<string, unknown>; toelichting?: unknown };
  const regels: Record<string, RegelWaarde> = {};
  for (const regel of regelsVoorDag(l, dag)) {
    const x = r.regels?.[regel.id] as Record<string, unknown> | undefined;
    if (!x) continue;
    const p = regelInvoerSchema.safeParse({ klaar: x.klaar, bestel: x.bestel, voorraad: x.voorraad, tePompen: x.tePompen });
    if (!p.success) continue;
    const w = schoonInvoer(regelType(l, regel), p.data);
    if (leeg(w)) continue;
    regels[regel.id] = { ...w, ...(typeof x.door === "string" ? { door: x.door } : {}), ...(typeof x.op === "string" ? { op: x.op } : {}) };
  }
  const toelichting = typeof r.toelichting === "string" ? r.toelichting.trim().slice(0, 2000) : "";
  return toelichting ? { regels, toelichting } : { regels };
}

/** Is de regel "klaar"? Bestellijst: iets ingevuld bij Bestel. */
export function regelKlaar(type: Regeltype, w: RegelWaarde | undefined): boolean {
  if (!w) return false;
  return type === "bestel" ? !!w.bestel : w.klaar === true;
}

export function voortgang(l: Lijst, dag: number, w: TaakWaarden) {
  const regels = regelsVoorDag(l, dag);
  const klaar = regels.filter((r) => regelKlaar(regelType(l, r), w.regels[r.id])).length;
  return { klaar, totaal: regels.length, open: regels.filter((r) => !regelKlaar(regelType(l, r), w.regels[r.id])) };
}

// ---------------------------------------------------------------- sauzen: te pompen

/** Een eenduidige norm is een getal met eenheid, bijv. "12 kratten" of "1,5 krat". */
export function numeriekeNorm(norm: string): number | null {
  const m = /^(\d+(?:[.,]\d+)?)\s*[a-zA-Z]+$/.exec(norm.trim());
  return m ? Number(m[1]!.replace(",", ".")) : null;
}

/** Te pompen = max(0, norm − voorraad); `null` als de norm niet eenduidig is of de voorraad leeg. */
export function tePompen(norm: string, voorraad: number | undefined): number | null {
  const n = numeriekeNorm(norm);
  if (n === null || voorraad === undefined) return null;
  return Math.max(0, Math.round((n - voorraad) * 100) / 100);
}

/** Getal zoals in Nederland: komma als decimaalteken. */
export const getal = (n: number) => String(n).replace(".", ",");
