/**
 * Vaste rekenwijzen van registraties (harde eis: rekensystematiek alleen via code + tests).
 * Elk rekenmodel noemt de velden die het nodig heeft; die zijn in het beheer vergrendeld
 * (naam aanpasbaar, niet te verwijderen of van type te veranderen). Bedragen in centen.
 */
import { euro, type Definitie, type Veld, type Waarden } from "./definitie";

export type Uitkomsten = Record<string, number>;
export type Rekenresultaat = { uitkomsten: Uitkomsten; meldingen: Record<string, string> };

type Invoer = { type: Veld["type"]; verplicht?: boolean; coupures?: readonly number[] };

export type Rekenmodel = {
  naam: string;
  invoer: Record<string, Invoer>;
  uitkomsten: Record<string, string>;
  bereken: (w: Waarden) => Rekenresultaat;
};

const HEI_COUPURES = [10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5] as const;
const HHW_COUPURES = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5] as const;

/** Waarde van een bedragveld in centen; leeg telt als 0. */
const b = (w: Waarden, k: string) => (typeof w[k] === "number" ? (w[k] as number) : 0);

/** Totaal van een telling: som van coupure × aantal. */
export function tellingTotaal(telling: unknown): number {
  if (!telling || typeof telling !== "object") return 0;
  return Object.entries(telling as Record<string, number>).reduce(
    (t, [coupure, aantal]) => t + Number(coupure) * (Number.isInteger(aantal) ? aantal : 0),
    0,
  );
}

const POSITIEF = (bedrag: number) =>
  `Het bedrag is positief (${euro(bedrag)}). Tel de kas nog een keer na.`;

export const REKENMODELLEN: Record<string, Rekenmodel> = {
  /** Kastellingsformulier Heiloo, zoals op het papieren formulier. */
  kastelling_heiloo: {
    naam: "Kastelling Heiloo",
    invoer: {
      telling: { type: "kastelling", coupures: HEI_COUPURES },
      omzet: { type: "bedrag", verplicht: true },
      paynl: { type: "bedrag", verplicht: false },
      pax: { type: "bedrag", verplicht: false },
    },
    uitkomsten: {
      tellingTotaal: "Totaal van de telling",
      contantGeld: "Contant geld (totaal van de telling)",
      totaal: "Omzet − (Pay.nl + PAX + contant geld)",
      fooi: "Totaal zonder minteken",
    },
    bereken(w) {
      const tellingTotaalC = tellingTotaal(w.telling);
      // Besluit eigenaar 2026-12-07: contant geld = het totaal van de telling.
      const contantGeld = tellingTotaalC;
      const totaal = b(w, "omzet") - (b(w, "paynl") + b(w, "pax") + contantGeld);
      const fooi = totaal < 0 ? -totaal : 0;
      return {
        uitkomsten: { tellingTotaal: tellingTotaalC, contantGeld, totaal, fooi },
        meldingen: totaal > 0 ? { totaal: POSITIEF(totaal)} : ({} as Record<string, string>),
      };
    },
  },
  /** Kastellingsformulier Heerhugowaard, zoals op het papieren formulier. */
  kastelling_heerhugowaard: {
    naam: "Kastelling Heerhugowaard",
    invoer: {
      telling: { type: "kastelling", coupures: HHW_COUPURES },
      startsaldo: { type: "bedrag", verplicht: true },
      omzet: { type: "bedrag", verplicht: true },
      verkochteCadeaubonnen: { type: "bedrag", verplicht: false },
      ideal: { type: "bedrag", verplicht: false },
      winkelbonnen: { type: "bedrag", verplicht: false },
      verzilverdeCadeaubonnen: { type: "bedrag", verplicht: false },
      pax: { type: "bedrag", verplicht: false },
      paynl: { type: "bedrag", verplicht: false },
    },
    uitkomsten: {
      tellingTotaal: "Totaal geteld",
      contantGeld: "Totaal geteld − startsaldo",
      benodigd: "Omzet + verkochte cadeaubonnen",
      resultaat: "Benodigd − (iDEAL + winkelbonnen + verzilverde cadeaubonnen + PAX + Pay.nl + contant geld)",
      fooi: "Resultaat zonder minteken",
      inTeVullen: "PAX + Pay.nl + contant geld + startsaldo",
    },
    bereken(w) {
      const geteld = tellingTotaal(w.telling);
      const start = b(w, "startsaldo");
      const contantGeld = geteld - start;
      const benodigd = b(w, "omzet") + b(w, "verkochteCadeaubonnen");
      const resultaat =
        benodigd -
        (b(w, "ideal") + b(w, "winkelbonnen") + b(w, "verzilverdeCadeaubonnen") + b(w, "pax") + b(w, "paynl") + contantGeld);
      return {
        uitkomsten: {
          tellingTotaal: geteld,
          contantGeld,
          benodigd,
          resultaat,
          fooi: resultaat < 0 ? -resultaat : 0,
          inTeVullen: b(w, "pax") + b(w, "paynl") + contantGeld + start,
        },
        meldingen: resultaat > 0 ? { resultaat: POSITIEF(resultaat)} : ({} as Record<string, string>),
      };
    },
  },
};

/** Rekent een formulier door. Zonder rekenmodel: alleen de totalen van eventuele tellingen. */
export function bereken(rekenmodel: string | null, d: Definitie, w: Waarden): Rekenresultaat {
  const model = rekenmodel ? REKENMODELLEN[rekenmodel] : undefined;
  if (model) return model.bereken(w);
  const uitkomsten: Uitkomsten = {};
  for (const v of d.secties.flatMap((s) => s.velden)) {
    if (v.type === "kastelling") uitkomsten[v.sleutel] = tellingTotaal(w[v.sleutel]);
  }
  return { uitkomsten, meldingen: {} };
}

/** Sleutels die bij dit rekenmodel horen en dus niet verwijderd of van type veranderd mogen worden. */
export function vergrendeldeSleutels(rekenmodel: string | null, d: Definitie): Set<string> {
  const model = rekenmodel ? REKENMODELLEN[rekenmodel] : undefined;
  const uit = new Set<string>();
  if (!model) return uit;
  for (const k of Object.keys(model.invoer)) uit.add(k);
  for (const v of d.secties.flatMap((s) => s.velden)) if (v.type === "berekend") uit.add(v.sleutel);
  return uit;
}

/**
 * Controleert of een nieuwe definitie het rekenmodel heel laat: alle invoervelden met het juiste
 * type, verplicht-instelling en kassavakken; alle berekende velden van de vorige versie nog aanwezig
 * en ongewijzigd van uitkomst; berekende velden verwijzen alleen naar bestaande uitkomsten.
 * Geeft een foutmelding of null.
 */
export function controleerRekenmodel(rekenmodel: string | null, vorige: Definitie | null, nieuw: Definitie): string | null {
  const velden = new Map(nieuw.secties.flatMap((s) => s.velden).map((v) => [v.sleutel, v]));
  const model = rekenmodel ? REKENMODELLEN[rekenmodel] : undefined;
  for (const v of velden.values()) {
    if (v.type === "berekend" && (!model || !(v.uitkomst in model.uitkomsten))) {
      return "Berekende velden kunnen alleen via een ontwikkelstap worden toegevoegd.";
    }
    if (v.type === "kastelling" && !model) {
      return "Een kastelling met berekening kan alleen via een ontwikkelstap worden toegevoegd.";
    }
  }
  if (!model) return null;
  for (const [k, eis] of Object.entries(model.invoer)) {
    const v = velden.get(k);
    if (!v || v.type !== eis.type) return `Het veld "${v?.label ?? k}" hoort bij de berekening en kan niet weg.`;
    if (eis.verplicht !== undefined && "verplicht" in v && v.verplicht !== eis.verplicht) {
      return `"${v.label}" hoort bij de berekening; verplicht aan of uit kan niet worden gewijzigd.`;
    }
    if (eis.coupures && v.type === "kastelling" && v.coupures.join() !== eis.coupures.join()) {
      return "De kassavakken horen bij de berekening en kunnen niet worden gewijzigd.";
    }
  }
  if (vorige) {
    for (const oud of vorige.secties.flatMap((s) => s.velden)) {
      if (oud.type !== "berekend") continue;
      const v = velden.get(oud.sleutel);
      if (!v || v.type !== "berekend" || v.uitkomst !== oud.uitkomst) {
        return `Het berekende veld "${oud.label}" kan niet weg.`;
      }
    }
  }
  return null;
}
