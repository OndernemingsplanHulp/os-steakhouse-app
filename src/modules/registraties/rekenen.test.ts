/** Berekeningen en invoercontrole van registraties (unit-tests, randgevallen). */
import { describe, expect, it } from "vitest";
import { controleerWaarden, definitieSchema, euro, leesBedrag, passendeWaarden, type Definitie } from "./definitie";
import { bereken, controleerRekenmodel, REKENMODELLEN, tellingTotaal } from "./rekenen";
import { fohLogboek, KASTELLING_HEERHUGOWAARD, KASTELLING_HEILOO } from "./standaard";

const kopie = (d: Definitie): Definitie => JSON.parse(JSON.stringify(d));

describe("bedragen", () => {
  it("leest Nederlandse en eenvoudige notaties als centen", () => {
    expect(leesBedrag("1.234,56")).toBe(123456);
    expect(leesBedrag("€ 12,5")).toBe(1250);
    expect(leesBedrag("12.50")).toBe(1250);
    expect(leesBedrag("1.500")).toBe(150000);
    expect(leesBedrag("0")).toBe(0);
    expect(leesBedrag("")).toBeNull();
    expect(leesBedrag("12,345")).toBeNull();
    expect(leesBedrag("-5")).toBeNull();
    expect(leesBedrag("abc")).toBeNull();
  });
  it("toont centen als euro, ook negatief en groot", () => {
    expect(euro(0)).toBe("€ 0,00");
    expect(euro(-4235)).toBe("− € 42,35");
    expect(euro(123456789)).toBe("€ 1.234.567,89");
  });
});

describe("telling", () => {
  it("telt coupure × aantal in centen", () => {
    expect(tellingTotaal({ 5000: 2, 5: 3, 10: 0 })).toBe(10015);
    expect(tellingTotaal({})).toBe(0);
    expect(tellingTotaal(undefined)).toBe(0);
    expect(tellingTotaal({ 10000: 1_000_000 })).toBe(10_000_000_000);
  });
});

describe("kastelling Heiloo", () => {
  const m = REKENMODELLEN.kastelling_heiloo!;
  it("totaal = omzet − (Pay.nl + PAX + contant geld); fooi = totaal zonder minteken", () => {
    // Telling 354,80; omzet 2.330,50; Pay.nl 612,30; PAX 1.405,75 → totaal −42,35.
    const telling = { 5000: 2, 2000: 6, 1000: 7, 500: 5, 200: 12, 100: 9, 50: 8, 20: 10, 10: 6, 5: 4 };
    const r = m.bereken({ telling, omzet: 233050, paynl: 61230, pax: 140575 });
    expect(r.uitkomsten).toEqual({ tellingTotaal: 35480, contantGeld: 35480, totaal: -4235, fooi: 4235 });
    expect(r.meldingen).toEqual({});
  });
  it("lege velden tellen als 0; positief totaal geeft een melding en geen fooi", () => {
    const r = m.bereken({ omzet: 1000 });
    expect(r.uitkomsten).toMatchObject({ totaal: 1000, fooi: 0 });
    expect(r.meldingen.totaal).toMatch(/Tel de kas nog een keer na/);
  });
  it("precies 0 is geen melding en geen fooi", () => {
    const r = m.bereken({ telling: { 100: 5 }, omzet: 500 });
    expect(r.uitkomsten).toMatchObject({ totaal: 0, fooi: 0 });
    expect(r.meldingen).toEqual({});
  });
});

describe("kastelling Heerhugowaard", () => {
  const m = REKENMODELLEN.kastelling_heerhugowaard!;
  it("volgt het formulier: contant = geteld − startsaldo, resultaat, fooi en in te vullen", () => {
    const telling = { 5000: 3, 2000: 9, 1000: 8, 500: 6, 200: 15, 100: 12, 50: 10, 20: 10, 10: 8, 5: 6 }; // 490,10
    const r = m.bereken({
      telling,
      startsaldo: 15000,
      omzet: 298040,
      verkochteCadeaubonnen: 5000,
      ideal: 42000,
      winkelbonnen: 1295,
      verzilverdeCadeaubonnen: 2500,
      pax: 189060,
      paynl: 35520,
    });
    expect(r.uitkomsten).toEqual({
      tellingTotaal: 49010,
      contantGeld: 34010,
      benodigd: 303040,
      resultaat: -1345,
      fooi: 1345,
      inTeVullen: 189060 + 35520 + 34010 + 15000,
    });
  });
  it("startsaldo hoger dan de telling geeft een negatief contant bedrag (geen afronding)", () => {
    const r = m.bereken({ telling: { 5: 1 }, startsaldo: 15000, omzet: 0 });
    expect(r.uitkomsten.contantGeld).toBe(-14995);
    expect(r.uitkomsten.resultaat).toBe(14995);
    expect(r.meldingen.resultaat).toBeDefined();
  });
});

describe("standaardformulieren", () => {
  it("zijn geldige definities die hun rekenmodel heel laten", () => {
    for (const [d, model] of [
      [fohLogboek(["Auto 1"]), null],
      [KASTELLING_HEILOO, "kastelling_heiloo"],
      [KASTELLING_HEERHUGOWAARD, "kastelling_heerhugowaard"],
    ] as const) {
      expect(definitieSchema.safeParse(d).success).toBe(true);
      expect(controleerRekenmodel(model, null, d)).toBeNull();
    }
  });
  it("zonder rekenmodel geen kastelling of berekend veld", () => {
    expect(controleerRekenmodel(null, null, KASTELLING_HEILOO)).toMatch(/ontwikkelstap/);
  });
});

describe("vergrendelde velden", () => {
  it("een rekenveld verwijderen of van type veranderen wordt geweigerd", () => {
    const d = kopie(KASTELLING_HEILOO);
    d.secties[3]!.velden = d.secties[3]!.velden.filter((v) => v.sleutel !== "omzet");
    expect(controleerRekenmodel("kastelling_heiloo", KASTELLING_HEILOO, d)).toMatch(/kan niet weg/);
  });
  it("verplicht uitzetten bij een veld in de berekening wordt geweigerd", () => {
    const d = kopie(KASTELLING_HEILOO);
    const omzet = d.secties[3]!.velden.find((v) => v.sleutel === "omzet")!;
    if ("verplicht" in omzet) omzet.verplicht = false;
    expect(controleerRekenmodel("kastelling_heiloo", KASTELLING_HEILOO, d)).toMatch(/verplicht/);
  });
  it("een berekend veld verwijderen of de kassavakken wijzigen wordt geweigerd", () => {
    const a = kopie(KASTELLING_HEILOO);
    a.secties[3]!.velden = a.secties[3]!.velden.filter((v) => v.sleutel !== "fooiVeld");
    expect(controleerRekenmodel("kastelling_heiloo", KASTELLING_HEILOO, a)).toMatch(/Fooi/);
    const b = kopie(KASTELLING_HEILOO);
    const t = b.secties[1]!.velden[0]!;
    if (t.type === "kastelling") t.coupures = [5000];
    expect(controleerRekenmodel("kastelling_heiloo", KASTELLING_HEILOO, b)).toMatch(/kassavakken/);
  });
  it("labels aanpassen en velden toevoegen mag wel", () => {
    const d = kopie(KASTELLING_HEILOO);
    d.secties[3]!.velden[0]!.label = "Omzet volgens de kassa";
    d.secties[4]!.velden.push({ sleutel: "extra", type: "tekst", label: "Envelopnummer", verplicht: false });
    expect(controleerRekenmodel("kastelling_heiloo", KASTELLING_HEILOO, d)).toBeNull();
  });
});

describe("waarden", () => {
  const d = fohLogboek(["Auto 1"]);
  it("weigert onbekende velden en verkeerde types", () => {
    expect(() => controleerWaarden(d, { onbekend: "x" }, false)).toThrow();
    expect(() => controleerWaarden(d, { eters: "geen lijst" }, false)).toThrow();
    expect(() => controleerWaarden(d, { notities: [{ soort: "Onzin", tekst: "x" }] }, false)).toThrow();
  });
  it("concept mag onvolledig; afronden vraagt verplichte velden", () => {
    expect(controleerWaarden(d, {}, false)).toEqual({});
    expect(() => controleerWaarden(d, { naam: "  " }, true)).toThrow(/Naam/);
    expect(controleerWaarden(d, { naam: "Test Medewerker" }, true)).toEqual({ naam: "Test Medewerker" });
  });
  it("bedragen alleen als gehele centen, niet negatief", () => {
    const k = KASTELLING_HEILOO;
    expect(() => controleerWaarden(k, { omzet: 12.5 }, false)).toThrow();
    expect(() => controleerWaarden(k, { omzet: -100 }, false)).toThrow();
    expect(() => controleerWaarden(k, { telling: { 3: 1 } }, false)).toThrow();
    expect(controleerWaarden(k, { omzet: 1250, telling: { 5: 2 } }, false)).toEqual({ omzet: 1250, telling: { 5: 2 } });
  });
  it("een concept van een oudere versie houdt alleen passende waarden", () => {
    expect(passendeWaarden(d, { naam: "A", weg: 1, eters: "fout" })).toEqual({ naam: "A" });
  });
  it("rekent zonder rekenmodel alleen tellingen door", () => {
    expect(bereken(null, d, {}).uitkomsten).toEqual({});
  });
});
