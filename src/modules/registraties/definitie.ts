/**
 * Formulierdefinitie (sjabloon) en invoerwaarden van registraties (SPEC §10.2).
 * De veldtypes staan vast in code; beheerders en managers kiezen alleen uit deze bouwstenen.
 * Dit bestand is zuiver (geen database), zodat de browser het ook kan gebruiken.
 */
import { z } from "zod";

export const VELDTYPES = [
  "tekst",
  "langeTekst",
  "getal",
  "bedrag",
  "jaNee",
  "namen",
  "voertuigen",
  "aantallen",
  "notities",
  "kastelling",
  "berekend",
  "instructie",
] as const;
export type Veldtype = (typeof VELDTYPES)[number];

/** Veldtypes die een beheerder of manager zelf kan toevoegen (kastelling/berekend alleen via code). */
export const TOE_TE_VOEGEN: readonly { type: Veldtype; naam: string }[] = [
  { type: "tekst", naam: "Tekst (één regel)" },
  { type: "langeTekst", naam: "Tekst (meerdere regels)" },
  { type: "getal", naam: "Getal" },
  { type: "bedrag", naam: "Bedrag (€)" },
  { type: "jaNee", naam: "Ja/nee" },
  { type: "namen", naam: "Namen (lijst)" },
  { type: "voertuigen", naam: "Voertuigen met bestuurders" },
  { type: "aantallen", naam: "Aantallen per product" },
  { type: "notities", naam: "Klachten en notities" },
  { type: "instructie", naam: "Instructie (alleen tekst)" },
];

const sleutel = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/, "Ongeldige veldsleutel.");
const label = z.string().trim().min(1, "Elk veld heeft een naam nodig.").max(120);
const hint = z.string().trim().max(300).optional();
const lijst = z.array(z.string().trim().min(1).max(80)).max(60);

const basis = { sleutel, label, hint };

export const veldSchema = z.discriminatedUnion("type", [
  z.object({ ...basis, type: z.literal("tekst"), verplicht: z.boolean().default(false) }),
  z.object({ ...basis, type: z.literal("langeTekst"), verplicht: z.boolean().default(false) }),
  z.object({ ...basis, type: z.literal("getal"), verplicht: z.boolean().default(false) }),
  z.object({
    ...basis,
    type: z.literal("bedrag"),
    verplicht: z.boolean().default(false),
    // Vooraf ingevuld bedrag in centen (bijv. startsaldo), per keer aan te passen.
    standaard: z.number().int().min(0).max(100_000_000).optional(),
  }),
  z.object({ ...basis, type: z.literal("jaNee") }),
  z.object({ ...basis, type: z.literal("namen"), verplicht: z.boolean().default(false) }),
  z.object({ ...basis, type: z.literal("voertuigen"), voertuigen: lijst }),
  z.object({ ...basis, type: z.literal("aantallen"), items: lijst, anderToestaan: z.boolean().default(true) }),
  z.object({ ...basis, type: z.literal("notities"), soorten: lijst.min(1, "Geef minstens één soort.") }),
  z.object({
    ...basis,
    type: z.literal("kastelling"),
    coupures: z.array(z.number().int().positive()).min(1).max(20),
  }),
  z.object({ ...basis, type: z.literal("berekend"), uitkomst: sleutel }),
  z.object({
    sleutel,
    type: z.literal("instructie"),
    label: z.string().trim().max(120).default(""),
    tekst: z.string().trim().min(1, "Een instructie heeft tekst nodig.").max(2000),
    hint,
  }),
]);
export type Veld = z.infer<typeof veldSchema>;

export const sectieSchema = z.object({
  sleutel,
  titel: z.string().trim().min(1, "Elke sectie heeft een titel nodig.").max(120),
  breedte: z.enum(["vol", "half"]).default("vol"),
  velden: z.array(veldSchema).max(60),
});
export type Sectie = z.infer<typeof sectieSchema>;

export const definitieSchema = z
  .object({ secties: z.array(sectieSchema).min(1, "Een registratieformulier heeft minstens één sectie.").max(30) })
  .superRefine((d, ctx) => {
    const secties = new Set<string>();
    const gezien = new Set<string>();
    for (const s of d.secties) {
      if (secties.has(s.sleutel)) ctx.addIssue({ code: "custom", message: "Dubbele sectiesleutel." });
      secties.add(s.sleutel);
      for (const v of s.velden) {
        if (gezien.has(v.sleutel)) ctx.addIssue({ code: "custom", message: "Dubbele veldsleutel." });
        gezien.add(v.sleutel);
      }
    }
  });
export type Definitie = z.infer<typeof definitieSchema>;

export function alleVelden(d: Definitie): Veld[] {
  return d.secties.flatMap((s) => s.velden);
}

// ---------------------------------------------------------------- waarden

/** Een bestuurder is alleen een naam, of een naam met tijden (als er meer bestuurders waren). */
export type Bestuurder = string | { naam: string; van?: string; tot?: string };

/** Leest beide vormen van een bestuurder. */
export function leesBestuurder(b: Bestuurder): { naam: string; van?: string; tot?: string } {
  return typeof b === "string" ? { naam: b } : b;
}

/** "Jan", "Jan (17:00-19:30)", "Jan (vanaf 17:00)" of "Jan (tot 19:30)". */
export function toonBestuurder(b: Bestuurder): string {
  const { naam, van, tot } = leesBestuurder(b);
  if (van && tot) return `${naam} (${van}-${tot})`;
  if (van) return `${naam} (vanaf ${van})`;
  return tot ? `${naam} (tot ${tot})` : naam;
}

export type Waarde =
  | string
  | number
  | boolean
  | null
  | string[]
  | Record<string, Bestuurder[]>
  | { naam: string; aantal: number }[]
  | { soort: string; tekst: string }[]
  | Record<string, number>;
export type Waarden = Record<string, Waarde>;

const naam = z.string().trim().min(1).max(80);
const tijd = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Vul een tijd in als UU:MM.");
const bestuurder = z.union([naam, z.object({ naam, van: tijd.optional(), tot: tijd.optional() }).strict()]);
const centen = z.number().int().min(0).max(100_000_000);

/** Zod-schema voor de waarde van één veld; `null` voor velden zonder invoer. */
function waardeSchema(v: Veld): z.ZodType | null {
  switch (v.type) {
    case "tekst":
      return z.string().max(300);
    case "langeTekst":
      return z.string().max(10_000);
    case "getal":
      return z.number().finite().min(-1_000_000_000).max(1_000_000_000).nullable();
    case "bedrag":
      return centen.nullable();
    case "jaNee":
      return z.boolean();
    case "namen":
      return z.array(naam).max(100);
    case "voertuigen":
      return z.record(z.string().max(80), z.array(bestuurder).max(30));
    case "aantallen":
      return z.array(z.object({ naam, aantal: z.number().int().min(0).max(100_000) }).strict()).max(100);
    case "notities":
      return z
        .array(z.object({ soort: z.enum(v.soorten as [string, ...string[]]), tekst: z.string().max(5_000) }).strict())
        .max(100);
    case "kastelling":
      return z
        .record(z.string(), z.number().int().min(0).max(1_000_000))
        .refine((r) => Object.keys(r).every((k) => v.coupures.includes(Number(k))), "Onbekend kassavak.");
    case "berekend":
    case "instructie":
      return null;
  }
}

/** Is dit veld ingevuld (voor verplichte velden)? */
export function isIngevuld(v: Veld, w: Waarde | undefined): boolean {
  if (w === undefined || w === null) return false;
  if (typeof w === "string") return w.trim().length > 0;
  if (Array.isArray(w)) return w.length > 0;
  return true;
}

/**
 * Controleert waarden tegen een definitie. Onbekende velden worden geweigerd. `streng` = afronden:
 * dan moeten ook de verplichte velden zijn ingevuld.
 */
export function controleerWaarden(d: Definitie, invoer: unknown, streng: boolean): Waarden {
  const vorm: Record<string, z.ZodType> = {};
  for (const v of alleVelden(d)) {
    const s = waardeSchema(v);
    if (s) vorm[v.sleutel] = s.optional();
  }
  const waarden = z.object(vorm).strict().parse(invoer) as Waarden;
  if (streng) {
    for (const v of alleVelden(d)) {
      if ("verplicht" in v && v.verplicht && !isIngevuld(v, waarden[v.sleutel])) {
        throw new z.ZodError([{ code: "custom", path: [v.sleutel], message: `Vul "${v.label}" in.`, input: undefined }]);
      }
    }
  }
  return waarden;
}

/**
 * Neemt van oude waarden (bijv. een concept van een vorige formulierversie) alleen wat nog past
 * bij de huidige definitie. Gebruikt om een concept na een formulierwijziging veilig te openen.
 */
export function passendeWaarden(d: Definitie, oud: unknown): Waarden {
  const uit: Waarden = {};
  if (!oud || typeof oud !== "object") return uit;
  for (const v of alleVelden(d)) {
    const s = waardeSchema(v);
    const w = (oud as Record<string, unknown>)[v.sleutel];
    if (!s || w === undefined) continue;
    const r = s.safeParse(w);
    if (r.success) uit[v.sleutel] = r.data as Waarde;
  }
  return uit;
}

/** Beginwaarden van een nieuw formulier (bijv. het standaard startsaldo). */
export function beginWaarden(d: Definitie): Waarden {
  const uit: Waarden = {};
  for (const v of alleVelden(d)) {
    if (v.type === "bedrag" && v.standaard !== undefined) uit[v.sleutel] = v.standaard;
  }
  return uit;
}

// ---------------------------------------------------------------- bedragen

/** Centen als "€ 1.234,56" (negatief met minteken). */
export function euro(c: number): string {
  const neg = c < 0;
  const a = Math.abs(Math.round(c));
  const heel = Math.floor(a / 100).toLocaleString("nl-NL");
  return `${neg ? "− " : ""}€ ${heel},${String(a % 100).padStart(2, "0")}`;
}

/** Bedrag zoals op het scherm ingevoerd ("1.234,56", "12,5", "12.50") naar centen; null bij leeg/ongeldig. */
export function leesBedrag(invoer: string): number | null {
  let s = invoer.replace(/[€\s]/g, "");
  if (s === "") return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (!/^\d+\.\d{1,2}$/.test(s)) s = s.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [heel, deel = ""] = s.split(".");
  return Number(heel) * 100 + Number(deel.padEnd(2, "0"));
}

/** Centen als invoertekst zonder euroteken ("1234,56"). */
export function bedragTekst(c: number | null | undefined): string {
  if (c === null || c === undefined) return "";
  return `${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")}`;
}

/** Naam van een kassavak: "50 euro", "20 cent". */
export function coupureNaam(c: number): string {
  return c >= 100 ? `${c / 100} euro` : `${c} cent`;
}

/** Leesbare weergave van één waarde (voor historie en correctieverschillen). */
export function toonWaarde(v: Veld, w: Waarde | undefined): string {
  if (w === undefined || w === null) return "—";
  switch (v.type) {
    case "bedrag":
      return euro(w as number);
    case "jaNee":
      return w ? "Ja" : "Nee";
    case "namen":
      return (w as string[]).join(", ") || "—";
    case "voertuigen":
      return (
        Object.entries(w as Record<string, Bestuurder[]>)
          .filter(([, n]) => n.length > 0)
          .map(([auto, n]) => `${auto}: ${n.map(toonBestuurder).join(", ")}`)
          .join("; ") || "—"
      );
    case "aantallen":
      return (
        (w as { naam: string; aantal: number }[])
          .filter((r) => r.aantal > 0)
          .map((r) => `${r.naam} ${r.aantal}`)
          .join(", ") || "—"
      );
    case "notities":
      return (
        (w as { soort: string; tekst: string }[])
          .filter((n) => n.tekst.trim())
          .map((n) => `${n.soort}: ${n.tekst}`)
          .join(" | ") || "—"
      );
    case "kastelling":
      return euro(Object.entries(w as Record<string, number>).reduce((t, [c, n]) => t + Number(c) * n, 0));
    default:
      return String(w).trim() || "—";
  }
}

/** Korte samenvatting voor de lijst met eerdere registraties. */
export function samenvatting(d: Definitie, w: Waarden, uitkomsten: Record<string, number>): string {
  const delen: string[] = [];
  for (const v of alleVelden(d)) {
    const x = w[v.sleutel];
    if (v.type === "voertuigen" && x) {
      const n = Object.values(x as Record<string, Bestuurder[]>).filter((a) => a.length > 0).length;
      if (n) delen.push(`${n} ${n === 1 ? "voertuig" : "voertuigen"}`);
    } else if (v.type === "namen" && Array.isArray(x) && x.length) {
      delen.push(`${v.label} ${x.length}`);
    } else if (v.type === "aantallen" && Array.isArray(x)) {
      const n = (x as { aantal: number }[]).reduce((t, r) => t + r.aantal, 0);
      if (n) delen.push(`${v.label} ${n}`);
    } else if (v.type === "notities" && Array.isArray(x)) {
      const n = (x as { tekst: string }[]).filter((r) => r.tekst.trim()).length;
      if (n) delen.push(`${v.label} ${n}`);
    } else if (v.type === "berekend" && /fooi/i.test(v.label) && uitkomsten[v.uitkomst] !== undefined) {
      delen.push(`${v.label} ${euro(uitkomsten[v.uitkomst]!)}`);
    }
  }
  return delen.join(" · ") || "Geen bijzonderheden";
}

/** Nieuwe, korte, niet-raadbare sleutel voor een veld of sectie (gebruikers zien deze nooit). */
export function nieuweSleutel(): string {
  return `v${Math.random().toString(36).slice(2, 10)}`;
}
