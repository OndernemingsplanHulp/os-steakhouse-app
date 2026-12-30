import { describe, expect, it } from "vitest";
import { inBlokken, opVolgorde } from "./blokken";

const l = (id: string, moment: "opening" | "overdag" | "sluiting", voorMorgen = false, afdeling: "foh" | "keuken" = "foh") => ({ id, moment, voorMorgen, afdeling });

describe("inBlokken", () => {
  it("minder dan vier lijsten: geen blokken", () => {
    expect(inBlokken([l("a", "opening"), l("b", "overdag"), l("c", "sluiting")])).toBeNull();
  });
  it("vanaf vier: in de volgorde van de dag, zonder lege blokken", () => {
    const b = inBlokken([l("s", "sluiting"), l("o1", "opening"), l("o2", "opening"), l("s2", "sluiting")]);
    expect(b?.map((x) => [x.naam, x.lijsten.map((y) => y.id)])).toEqual([
      ["Openen", ["o1", "o2"]],
      ["Sluiten", ["s", "s2"]],
    ]);
  });
  it("werk voor morgen hoort bij Voorbereiden", () => {
    const b = inBlokken([l("a", "opening"), l("b", "overdag"), l("bestel", "sluiting", true), l("c", "sluiting")]);
    expect(b?.find((x) => x.naam === "Voorbereiden")?.lijsten.map((x) => x.id)).toEqual(["b", "bestel"]);
  });
  it("opVolgorde: front of house eerst, dan keuken", () => {
    expect(opVolgorde([l("k", "opening", false, "keuken"), l("f", "sluiting")]).map((x) => x.id)).toEqual(["f", "k"]);
  });
});
