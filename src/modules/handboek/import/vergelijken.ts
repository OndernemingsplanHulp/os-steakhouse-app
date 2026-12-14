/**
 * Vergelijkt de pagina's uit een Word-document met wat er al in het handboek staat en maakt
 * een plan (SPEC §10.1.1, besluit 2026-12-07). Puur rekenwerk, geen database: makkelijk te testen.
 *
 * Herkenning, in deze volgorde:
 * 1. dezelfde onthouden kop (hoofdstuk + titel + vestiging) → dezelfde pagina;
 * 2. zelfde titel en vestiging in een ander hoofdstuk → verplaatst;
 * 3. exact dezelfde (niet-lege) inhoud onder een andere kop → hernoemd/verplaatst;
 * 4. sterk gelijkende inhoud → twijfel: de beheerder kiest;
 * 5. de rest is nieuw. Wat in het handboek overblijft is "verdwenen" en wordt alleen gemeld.
 */
import { normaliseer } from "./tekst";

export type NieuwePagina = {
  ref: string;
  hoofdstuk: string;
  titel: string;
  vestigingId: string | null;
  vingerafdruk: string;
  tekst: string;
  leeg: boolean;
};

export type BestaandePagina = {
  id: string;
  hoofdstukNaam: string;
  titel: string;
  vestigingId: string | null;
  importSleutel: string;
  gearchiveerd: boolean;
  laatsteVersienummer: number;
  /** Is de laatste versie de versie uit een import? Zo niet, dan is de pagina in de app gewijzigd. */
  laatsteIsImport: boolean;
  /** Gegevens van de laatste versie uit een import. */
  importTitel: string;
  importVingerafdruk: string;
  importTekst: string;
};

export type Keuzes = {
  /** Twijfel: koppelen aan een bestaande pagina (id) of als nieuwe pagina. */
  koppelen?: Record<string, string>;
  /** Conflict (pagina in de app gewijzigd): overslaan (standaard) of toch bijwerken. */
  conflicten?: Record<string, "overslaan" | "bijwerken">;
  /** Vervangen algemene pagina (paginaId): weghalen of laten staan; zonder keuze geldt het voorstel. */
  opruimen?: Record<string, "weghalen" | "laten">;
};

export type PlanRegel = {
  ref: string;
  hoofdstuk: string;
  titel: string;
  vestigingId: string | null;
  sleutel: string;
  leeg: boolean;
  /** Bestaande pagina waaraan deze sectie gekoppeld is. */
  paginaId: string | null;
  soort: "nieuw" | "gewijzigd" | "ongewijzigd" | "conflict" | "gearchiveerd" | "twijfel";
  verplaatst: boolean;
  titelGewijzigd: boolean;
  /** Twijfel: mogelijke bestaande pagina's. */
  kandidaten: { id: string; titel: string; hoofdstuk: string }[];
  actie: "aanmaken" | "nieuwe-versie" | "alleen-plaats" | "niets" | "overslaan" | "kiezen";
  basisVersienummer: number | null;
};

export type Verdwenen = {
  id: string;
  titel: string;
  hoofdstuk: string;
  vestigingId: string | null;
  /** Algemene pagina die in Word is opgesplitst per vestiging: titels van de vestigingspagina's. */
  vervangenDoor: string[];
  /** Wordt bij importeren weggehaald (voorstel: alleen als de pagina leeg is en nooit in de app gewijzigd). */
  weghalen: boolean;
};

export function importSleutel(
  hoofdstuk: string,
  titel: string,
  vestigingId: string | null,
): string {
  return [normaliseer(hoofdstuk), normaliseer(titel), vestigingId ?? "algemeen"].join(" | ");
}

function woorden(tekst: string): Set<string> {
  return new Set(
    normaliseer(tekst)
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length >= 3),
  );
}

/** Overeenkomst 0..1 op basis van gedeelde woorden (Jaccard). */
export function gelijkenis(a: string, b: string): number {
  const wa = woorden(a);
  const wb = woorden(b);
  if (wa.size === 0 || wb.size === 0) return 0;
  let gedeeld = 0;
  for (const w of wa) if (wb.has(w)) gedeeld++;
  return gedeeld / (wa.size + wb.size - gedeeld);
}

export const TWIJFEL_DREMPEL = 0.6;

export function maakPlan(
  nieuw: readonly NieuwePagina[],
  bestaand: readonly BestaandePagina[],
  keuzes: Keuzes = {},
  /** Actieve vestigingen: een algemene pagina is "vervangen" als élke vestiging een eigen versie heeft. */
  vestigingIds: readonly string[] = [],
): { regels: PlanRegel[]; verdwenen: Verdwenen[]; blokkades: string[] } {
  const vrij = new Map(bestaand.map((b) => [b.id, b]));
  const perSleutel = new Map(bestaand.map((b) => [b.importSleutel, b]));
  const koppeling = new Map<string, BestaandePagina>();
  const twijfel = new Map<string, BestaandePagina[]>();
  const opties = new Map<string, BestaandePagina[]>(); // ook na een keuze, zodat die te wijzigen is
  const blokkades: string[] = [];

  // Dubbele kop in het document: niet eenduidig te herkennen.
  const gezien = new Map<string, NieuwePagina>();
  for (const n of nieuw) {
    const s = importSleutel(n.hoofdstuk, n.titel, n.vestigingId);
    if (gezien.has(s)) {
      blokkades.push(
        `De pagina "${n.titel}" staat twee keer in het hoofdstuk "${n.hoofdstuk}" (zelfde vestiging). Geef ze in Word een eigen titel.`,
      );
    }
    gezien.set(s, n);
  }

  const koppel = (n: NieuwePagina, b: BestaandePagina) => {
    koppeling.set(n.ref, b);
    vrij.delete(b.id);
  };

  // 1. Zelfde onthouden kop.
  for (const n of nieuw) {
    const b = perSleutel.get(importSleutel(n.hoofdstuk, n.titel, n.vestigingId));
    if (b && vrij.has(b.id)) koppel(n, b);
  }
  // 2. Zelfde titel + vestiging, ander hoofdstuk (alleen als dat eenduidig is).
  for (const n of nieuw) {
    if (koppeling.has(n.ref)) continue;
    const kandidaten = [...vrij.values()].filter(
      (b) => normaliseer(b.importTitel) === normaliseer(n.titel) && b.vestigingId === n.vestigingId,
    );
    if (kandidaten.length === 1) koppel(n, kandidaten[0]!);
  }
  // 3. Exact dezelfde, niet-lege inhoud (eenduidig).
  for (const n of nieuw) {
    if (koppeling.has(n.ref) || n.leeg) continue;
    const kandidaten = [...vrij.values()].filter(
      (b) => b.importVingerafdruk === n.vingerafdruk && b.vestigingId === n.vestigingId,
    );
    if (kandidaten.length === 1) koppel(n, kandidaten[0]!);
  }
  // 4. Twijfel: gelijkende inhoud. De keuze van de beheerder beslist.
  for (const n of nieuw) {
    if (koppeling.has(n.ref) || n.leeg) continue;
    const kandidaten = [...vrij.values()].filter(
      (b) =>
        b.vestigingId === n.vestigingId && gelijkenis(b.importTekst, n.tekst) >= TWIJFEL_DREMPEL,
    );
    if (kandidaten.length === 0) continue;
    opties.set(n.ref, kandidaten);
    const keuze = keuzes.koppelen?.[n.ref];
    const gekozen = kandidaten.find((k) => k.id === keuze);
    if (gekozen) koppel(n, gekozen);
    else if (keuze !== "nieuw") twijfel.set(n.ref, kandidaten);
  }

  const regels = nieuw.map((n): PlanRegel => {
    const sleutel = importSleutel(n.hoofdstuk, n.titel, n.vestigingId);
    const kandidaten = (opties.get(n.ref) ?? []).map((o) => ({
      id: o.id,
      titel: o.titel,
      hoofdstuk: o.hoofdstukNaam,
    }));
    const basis = {
      ref: n.ref,
      hoofdstuk: n.hoofdstuk,
      titel: n.titel,
      vestigingId: n.vestigingId,
      sleutel,
      leeg: n.leeg,
      kandidaten,
      verplaatst: false,
      titelGewijzigd: false,
    };
    if (twijfel.has(n.ref)) {
      return {
        ...basis,
        paginaId: null,
        soort: "twijfel",
        actie: "kiezen",
        basisVersienummer: null,
      };
    }
    const b = koppeling.get(n.ref);
    if (!b)
      return {
        ...basis,
        paginaId: null,
        soort: "nieuw",
        actie: "aanmaken",
        basisVersienummer: null,
      };

    const verplaatst = normaliseer(b.hoofdstukNaam) !== normaliseer(n.hoofdstuk);
    const titelGewijzigd = b.importTitel !== n.titel;
    const inhoudGewijzigd = b.importVingerafdruk !== n.vingerafdruk || titelGewijzigd;
    const gekoppeld = {
      ...basis,
      paginaId: b.id,
      verplaatst,
      titelGewijzigd,
      basisVersienummer: b.laatsteVersienummer,
    };
    if (b.gearchiveerd) return { ...gekoppeld, soort: "gearchiveerd", actie: "overslaan" };
    if (!inhoudGewijzigd) {
      const plaatsAnders = verplaatst || b.importSleutel !== sleutel;
      return {
        ...gekoppeld,
        soort: "ongewijzigd",
        actie: plaatsAnders ? "alleen-plaats" : "niets",
      };
    }
    if (!b.laatsteIsImport) {
      const bijwerken = keuzes.conflicten?.[n.ref] === "bijwerken";
      return { ...gekoppeld, soort: "conflict", actie: bijwerken ? "nieuwe-versie" : "overslaan" };
    }
    return { ...gekoppeld, soort: "gewijzigd", actie: "nieuwe-versie" };
  });

  // Wat nog vrij is en niet als twijfelkandidaat openstaat, is verdwenen uit het document.
  const inTwijfel = new Set([...twijfel.values()].flat().map((b) => b.id));
  const verdwenen = [...vrij.values()]
    .filter((b) => !b.gearchiveerd && !inTwijfel.has(b.id))
    .map((b) => {
      const varianten = b.vestigingId
        ? []
        : nieuw.filter((n) => n.vestigingId && normaliseer(n.titel).startsWith(`${normaliseer(b.titel)} - `));
      const vervangen = vestigingIds.length > 0 && vestigingIds.every((v) => varianten.some((n) => n.vestigingId === v));
      const voorstel = b.laatsteIsImport && b.importTekst.trim() === "";
      const keuze = keuzes.opruimen?.[b.id];
      return {
        id: b.id,
        titel: b.titel,
        hoofdstuk: b.hoofdstukNaam,
        vestigingId: b.vestigingId,
        vervangenDoor: vervangen ? varianten.map((n) => n.titel) : [],
        weghalen: vervangen && (keuze ? keuze === "weghalen" : voorstel),
      };
    });

  if (twijfel.size > 0) blokkades.push("Maak eerst een keuze bij de pagina's met twijfel.");
  return { regels, verdwenen, blokkades };
}
