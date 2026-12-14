import { describe, expect, it } from "vitest";
import {
  gelijkenis,
  importSleutel,
  maakPlan,
  type BestaandePagina,
  type NieuwePagina,
} from "./vergelijken";

const nieuw = (ref: string, titel: string, extra: Partial<NieuwePagina> = {}): NieuwePagina => ({
  ref,
  hoofdstuk: "Testhoofdstuk",
  titel,
  vestigingId: null,
  vingerafdruk: `vingerafdruk ${titel}`,
  tekst: `Testtekst over ${titel} met genoeg testwoorden voor een vergelijking.`,
  leeg: false,
  ...extra,
});

const bestaand = (
  id: string,
  titel: string,
  extra: Partial<BestaandePagina> = {},
): BestaandePagina => ({
  id,
  hoofdstukNaam: "Testhoofdstuk",
  titel,
  vestigingId: null,
  importSleutel: importSleutel("Testhoofdstuk", titel, null),
  gearchiveerd: false,
  laatsteVersienummer: 1,
  laatsteIsImport: true,
  importTitel: titel,
  importVingerafdruk: `vingerafdruk ${titel}`,
  importTekst: `Testtekst over ${titel} met genoeg testwoorden voor een vergelijking.`,
  ...extra,
});

describe("maakPlan", () => {
  it("kop herkent ongeacht hoofdletters, spaties en soort streepje", () => {
    const { regels } = maakPlan(
      [nieuw("p1", "Sauzen  vullen — Testvestiging")],
      [bestaand("a", "sauzen vullen – testvestiging")],
    );
    expect(regels[0]).toMatchObject({ paginaId: "a" });
  });

  it("dezelfde titel bij een andere vestiging is een andere pagina", () => {
    const { regels, verdwenen } = maakPlan(
      [nieuw("p1", "Sluiten", { vestigingId: "v1" })],
      [bestaand("a", "Sluiten")],
    );
    expect(regels[0]!.soort).toBe("nieuw");
    expect(verdwenen.map((v) => v.id)).toEqual(["a"]);
  });

  it("twijfel: keuze 'nieuw' maakt een nieuwe pagina en meldt de oude als verdwenen", () => {
    const n = nieuw("p1", "Rooster nieuw", {
      tekst: "Testtekst over Rooster oud met genoeg testwoorden voor een vergelijking.",
    });
    const b = bestaand("a", "Rooster oud");
    expect(maakPlan([n], [b]).regels[0]!.soort).toBe("twijfel");
    const { regels, verdwenen, blokkades } = maakPlan([n], [b], { koppelen: { p1: "nieuw" } });
    expect(regels[0]!.soort).toBe("nieuw");
    expect(verdwenen.map((v) => v.id)).toEqual(["a"]);
    expect(blokkades).toEqual([]);
  });

  it("een keuze voor een pagina die geen kandidaat is telt niet", () => {
    const n = nieuw("p1", "Rooster nieuw", {
      tekst: "Testtekst over Rooster oud met genoeg testwoorden voor een vergelijking.",
    });
    const { regels } = maakPlan([n], [bestaand("a", "Rooster oud")], {
      koppelen: { p1: "onbekend-id" },
    });
    expect(regels[0]!.soort).toBe("twijfel");
  });

  it("lege pagina's worden nooit op inhoud gekoppeld", () => {
    const leeg = { leeg: true, tekst: "", vingerafdruk: "leeg" };
    const { regels } = maakPlan(
      [nieuw("p1", "Allergenen", leeg)],
      [bestaand("a", "Brandveiligheid", { importVingerafdruk: "leeg", importTekst: "" })],
    );
    expect(regels[0]!.soort).toBe("nieuw");
  });

  it("gearchiveerde pagina wordt herkend maar overgeslagen", () => {
    const { regels } = maakPlan(
      [nieuw("p1", "Oud", { vingerafdruk: "anders" })],
      [bestaand("a", "Oud", { gearchiveerd: true })],
    );
    expect(regels[0]).toMatchObject({ soort: "gearchiveerd", actie: "overslaan" });
  });

  it("in de app gewijzigd maar Word ongewijzigd: niets doen (app-werk blijft)", () => {
    const { regels } = maakPlan(
      [nieuw("p1", "Kassa")],
      [bestaand("a", "Kassa", { laatsteIsImport: false })],
    );
    expect(regels[0]).toMatchObject({ soort: "ongewijzigd", actie: "niets" });
  });

  it("blokkeert een dubbele kop binnen hetzelfde hoofdstuk en bereik", () => {
    const { blokkades } = maakPlan([nieuw("p1", "Kassa"), nieuw("p2", "Kassa")], []);
    expect(blokkades[0]).toContain('"Kassa" staat twee keer');
  });
});

describe("gelijkenis", () => {
  it("is 1 bij dezelfde woorden en 0 zonder overlap", () => {
    expect(gelijkenis("testfriet bakken testolie", "Testolie bakken testfriet")).toBe(1);
    expect(gelijkenis("testfriet bakken", "kassa sluiten")).toBe(0);
    expect(gelijkenis("", "iets")).toBe(0);
  });
});

describe("vervangen algemene pagina's (opgesplitst per vestiging)", () => {
  const word = [
    nieuw("p1", "Testbrandveiligheid – Heiloo", { vestigingId: "hei", hoofdstuk: "Ander hoofdstuk" }),
    nieuw("p2", "Testbrandveiligheid – Heerhugowaard", { vestigingId: "hhw", hoofdstuk: "Ander hoofdstuk" }),
  ];
  const leeg = { importTekst: "", importVingerafdruk: "leeg", importSleutel: "oud" };

  it("stelt voor een lege, nooit gewijzigde algemene pagina weg te halen", () => {
    const { verdwenen } = maakPlan(word, [bestaand("a", "Testbrandveiligheid", leeg)], {}, ["hei", "hhw"]);
    expect(verdwenen[0]).toMatchObject({ id: "a", weghalen: true });
    expect(verdwenen[0]!.vervangenDoor).toHaveLength(2);
  });

  it("niet bij tekst of een wijziging in de app; wel als je het zelf aanvinkt", () => {
    const metTekst = maakPlan(word, [bestaand("a", "Testbrandveiligheid", { importSleutel: "oud" })], {}, ["hei", "hhw"]);
    expect(metTekst.verdwenen[0]).toMatchObject({ weghalen: false });
    expect(metTekst.verdwenen[0]!.vervangenDoor).toHaveLength(2);
    const gewijzigd = maakPlan(word, [bestaand("a", "Testbrandveiligheid", { ...leeg, laatsteIsImport: false })], {}, ["hei", "hhw"]);
    expect(gewijzigd.verdwenen[0]).toMatchObject({ weghalen: false });
    const zelf = maakPlan(word, [bestaand("a", "Testbrandveiligheid", { importSleutel: "oud" })], { opruimen: { a: "weghalen" } }, ["hei", "hhw"]);
    expect(zelf.verdwenen[0]).toMatchObject({ weghalen: true });
    const laten = maakPlan(word, [bestaand("a", "Testbrandveiligheid", leeg)], { opruimen: { a: "laten" } }, ["hei", "hhw"]);
    expect(laten.verdwenen[0]).toMatchObject({ weghalen: false });
  });

  it("niet vervangen als een vestiging geen eigen pagina heeft", () => {
    const { verdwenen } = maakPlan([word[0]!], [bestaand("a", "Testbrandveiligheid", leeg)], { opruimen: { a: "weghalen" } }, ["hei", "hhw"]);
    expect(verdwenen[0]).toMatchObject({ vervangenDoor: [], weghalen: false });
  });
});
