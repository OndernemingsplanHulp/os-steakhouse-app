import { describe, expect, it } from "vitest";
import { metNummer, nummering } from "./nummering";

const pag = (id: string, hoofdstukId: string, titel: string, vestigingNaam: string | null = null) => ({
  id,
  hoofdstukId,
  titel,
  vestigingNaam,
});

describe("nummering", () => {
  const hoofdstukken = [
    { id: "lw", naam: "Leeswijzer" },
    { id: "h1", naam: "Testrol" },
    { id: "h2", naam: "Testlocatie" },
  ];
  const n = nummering(hoofdstukken, [
    pag("a", "lw", "Zo lees je dit"),
    pag("b", "h1", "Testconcept"),
    pag("c", "h1", "Testtaken"),
    pag("d", "h2", "Indeling – Testvestiging A", "Testvestiging A"),
    pag("e", "h2", "Indeling — testvestiging B", "Testvestiging B"),
    pag("f", "h2", "Afval"),
    pag("g", "h2", "Afval – Testvestiging A", "Testvestiging A"),
    pag("h", "h2", "Afval – Testvestiging B", "Testvestiging B"),
    pag("i", "h2", "Alleen hier – Testvestiging A", "Testvestiging A"),
  ]);

  it("Leeswijzer zonder nummer, daarna 1, 2 …", () => {
    expect(n.get("lw")).toBeUndefined();
    expect(n.get("a")).toBeUndefined();
    expect([n.get("h1"), n.get("b"), n.get("c")]).toEqual(["1", "1.1", "1.2"]);
  });

  it("vestigingspagina's onder één onderwerp: 2.1.1, 2.1.2", () => {
    expect([n.get("d"), n.get("e")]).toEqual(["2.1.1", "2.1.2"]);
  });

  it("algemene pagina is het onderwerp zelf, vestigingen eronder", () => {
    expect([n.get("f"), n.get("g"), n.get("h"), n.get("i")]).toEqual(["2.2", "2.2.1", "2.2.2", "2.3.1"]);
  });

  it("titel zonder vestigingsnaam en dubbele algemene titels krijgen een eigen nummer", () => {
    const m = nummering([{ id: "h", naam: "Test" }], [
      pag("x", "h", "Kassa", "Testvestiging A"),
      pag("y", "h", "Kassa"),
      pag("z", "h", "Kassa"),
    ]);
    expect([m.get("x"), m.get("y"), m.get("z")]).toEqual(["1.1", "1.2", "1.3"]);
    expect(metNummer("1.2", "Kassa")).toBe("1.2 Kassa");
    expect(metNummer(null, "Kassa")).toBe("Kassa");
  });
});
