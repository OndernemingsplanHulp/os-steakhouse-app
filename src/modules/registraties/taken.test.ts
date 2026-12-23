import { describe, expect, it } from "vitest";
import {
  dagIndex,
  lijstSchema,
  normMelding,
  numeriekeNorm,
  passendeTaakWaarden,
  perBlad,
  perGroep,
  regelsVoorDag,
  schoonInvoer,
  tePompen,
  verschuif,
  voortgang,
  type Lijst,
} from "./taken";

const alle = [true, true, true, true, true, true, true];
const lijst = (l: Partial<Lijst>): Lijst =>
  lijstSchema.parse({ type: "hoeveelheden", afdeling: "keuken", moment: "overdag", dagen: alle, regels: [], ...l });

describe("dagen", () => {
  it("dagIndex: maandag 0 … zondag 6", () => {
    expect(dagIndex("2026-12-07")).toBe(0);
    expect(dagIndex("2026-12-09")).toBe(2);
    expect(dagIndex("2026-12-13")).toBe(6);
  });
  it("verschuif over maand- en jaargrens", () => {
    expect(verschuif("2026-12-31", 1)).toBe("2027-01-01");
    expect(verschuif("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("weeklijst", () => {
  const l = lijst({
    regels: [
      { id: "R001", tekst: "Flat iron", normen: ["", "50", "", "60", "50", "", "40"], dagen: alle, bron: [] },
      { id: "R002", tekst: "Oven delen (ZA+ZO)", normen: ["", "", "", "", "", "x", "x"], dagen: [false, false, false, false, false, true, true], bron: [] },
    ],
  });
  it("geeft de regels en normen van de dagkaart; regels buiten hun dagen vallen weg", () => {
    expect(regelsVoorDag(l, 3)).toEqual([{ id: "R001", tekst: "Flat iron", norm: "60" }]);
    expect(regelsVoorDag(l, 6).map((r) => r.id)).toEqual(["R001", "R002"]);
  });
  it("lege dagkaart en ontbrekende normen; Leeg is juist haalt de melding weg", () => {
    expect(normMelding(l, 2)).toEqual({ soort: "leeg" });
    expect(normMelding(l, 1)).toBeNull();
    expect(normMelding({ ...l, leegJuist: [false, false, true, false, false, false, false] }, 2)).toBeNull();
    const deels = lijst({ regels: [l.regels[0]!, { ...l.regels[0]!, id: "R003", normen: ["", "", "", "", "", "", ""] }] });
    expect(normMelding(deels, 1)).toEqual({ soort: "ontbreekt", aantal: 1 });
  });
  it("een checklist heeft geen normen en dus geen melding", () => {
    expect(normMelding({ ...l, type: "checklist" }, 2)).toBeNull();
  });
  it("dubbele regelsleutels worden geweigerd", () => {
    expect(lijstSchema.safeParse({ ...l, regels: [l.regels[0], l.regels[0]] }).success).toBe(false);
  });
});

describe("te pompen (sauzen)", () => {
  it("alleen bij een eenduidige norm: getal met eenheid", () => {
    expect(numeriekeNorm("12 kratten")).toBe(12);
    expect(numeriekeNorm("1,5 krat")).toBe(1.5);
    expect(numeriekeNorm("1 krat ruim vol")).toBeNull();
    expect(numeriekeNorm("")).toBeNull();
  });
  it("max(0, norm − voorraad); leeg zolang de voorraad leeg is", () => {
    expect(tePompen("12 kratten", 5)).toBe(7);
    expect(tePompen("12 kratten", 14)).toBe(0);
    expect(tePompen("4 kratten", 1.5)).toBe(2.5);
    expect(tePompen("12 kratten", undefined)).toBeNull();
    expect(tePompen("1 krat ruim vol", 0)).toBeNull();
  });
});

describe("invoer", () => {
  it("houdt alleen de velden van het lijsttype over", () => {
    expect(schoonInvoer("bestel", { klaar: true, bestel: "2 dozen" })).toEqual({ bestel: "2 dozen" });
    expect(schoonInvoer("checklist", { klaar: false, bestel: "x" })).toEqual({});
    expect(schoonInvoer("inventaris", { voorraad: 0, klaar: true })).toEqual({ voorraad: 0, klaar: true });
  });
  it("waarden van onbekende regels of regels buiten de dag vallen weg; ongeldige invoer ook", () => {
    const l = lijst({
      type: "checklist",
      regels: [
        { id: "R001", tekst: "a", normen: ["", "", "", "", "", "", ""], dagen: alle, bron: [] },
        { id: "R002", tekst: "b", normen: ["", "", "", "", "", "", ""], dagen: [false, false, false, false, false, false, true], bron: [] },
      ],
    });
    const w = passendeTaakWaarden(l, 0, { regels: { R001: { klaar: true, door: "x" }, R002: { klaar: true }, R999: { klaar: true } }, toelichting: " t " });
    expect(w).toEqual({ regels: { R001: { klaar: true, door: "x" } }, toelichting: "t" });
    expect(passendeTaakWaarden(l, 0, { regels: { R001: { klaar: "ja" } } })).toEqual({ regels: {} });
    expect(passendeTaakWaarden(l, 0, null)).toEqual({ regels: {} });
  });
  it("voortgang: bestellijst telt ingevulde regels, checklist afgevinkte", () => {
    const r = { id: "R001", tekst: "a", normen: ["1", "1", "1", "1", "1", "1", "1"], dagen: alle, bron: [] };
    const b = lijst({ type: "bestel", regels: [r, { ...r, id: "R002" }] });
    expect(voortgang(b, 0, { regels: { R001: { bestel: "3" } } }).klaar).toBe(1);
    expect(voortgang({ ...b, type: "checklist" }, 0, { regels: { R001: { klaar: true }, R002: {} } })).toMatchObject({ klaar: 1, totaal: 2 });
  });
});

describe("groepen", () => {
  const r = (id: string, groep?: string) => ({ id, tekst: id, normen: ["1", "1", "1", "1", "1", "1", "1"], dagen: alle, bron: [], ...(groep ? { groep } : {}) });
  const l = lijst({
    type: "bestel",
    groepen: [{ id: "G1", naam: "Test leverancier A", notitie: "Test notitie" }, { id: "G2", naam: "Test leverancier B", notitie: "" }],
    regels: [r("R001", "G2"), r("R002", "G1"), r("R003"), r("R004", "G9")],
  });
  it("volgorde van de groepen; regels zonder of met onbekende groep staan eerst en gaan niet verloren", () => {
    expect(perGroep(l, regelsVoorDag(l, 0)).map((g) => [g.naam, g.regels.map((x) => x.id)])).toEqual([
      ["", ["R003", "R004"]],
      ["Test leverancier A", ["R002"]],
      ["Test leverancier B", ["R001"]],
    ]);
  });
  it("een lijst zonder groepen blijft één blok; lege groepen vallen weg", () => {
    expect(perGroep({}, l.regels)).toHaveLength(1);
    expect(perGroep(l, [r("R001", "G2")]).map((g) => g.id)).toEqual(["G2"]);
  });
});

describe("dagkaart", () => {
  const n = (x: string) => [x, x, x, x, x, x, x];
  const r = (id: string, groep: string, normen = n("")) => ({ id, tekst: id, normen, dagen: alle, bron: [], groep });
  const g = (id: string, type: "checklist" | "hoeveelheden" | "bestel", blad: number, kant: "links" | "rechts") => ({ id, naam: `Test ${id}`, notitie: "", type, blad, kant });
  const l = lijst({
    type: "dagkaart",
    groepen: [g("TAAK", "checklist", 1, "links"), g("UIT", "hoeveelheden", 1, "rechts"), g("BEST", "bestel", 2, "links")],
    regels: [r("T1", "TAAK", n("x")), r("U1", "UIT", n("2")), r("U2", "UIT"), r("B1", "BEST"), r("B2", "BEST")],
  });
  it("de groep bepaalt hoe een regel werkt: vinkje of bestelling", () => {
    const w = passendeTaakWaarden(l, 0, { regels: { T1: { klaar: true, bestel: "x" }, B1: { klaar: true, bestel: "2" }, B2: { klaar: true } } });
    expect(w.regels).toEqual({ T1: { klaar: true }, B1: { bestel: "2" } });
    expect(voortgang(l, 0, w)).toMatchObject({ klaar: 2, totaal: 5 });
  });
  it("taken hebben geen norm; hoeveelheden en bestellingen wel", () => {
    expect(regelsVoorDag(l, 0).map((x) => x.norm)).toEqual(["", "2", "", "", ""]);
  });
  it("melding: lege groep apart van losse ontbrekende normen; Leeg is juist per groep en dag", () => {
    expect(normMelding(l, 0)).toEqual({ soort: "ontbreekt", aantal: 1, leegIn: ["Test BEST"] });
    const juist = { ...l, groepen: l.groepen!.map((x) => (x.id === "BEST" ? { ...x, leegJuist: [true, false, false, false, false, false, false] } : x)) };
    expect(normMelding(juist, 0)).toEqual({ soort: "ontbreekt", aantal: 1 });
    expect(normMelding(juist, 1)).toMatchObject({ leegIn: ["Test BEST"] });
  });
  it("verdeelt de groepen over bladen, links en rechts", () => {
    expect(perBlad(l, l.regels).map((b) => [b.blad, b.links.map((x) => x.id), b.rechts.map((x) => x.id)])).toEqual([
      [1, ["TAAK"], ["UIT"]],
      [2, ["BEST"], []],
    ]);
  });
});
