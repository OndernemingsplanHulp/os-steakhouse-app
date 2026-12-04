import { describe, expect, it } from "vitest";
import { isGeldigeNaam, normaliseerNaam } from "@/kern/auth/naam";

describe("naamnormalisatie", () => {
  it("maakt kleine letters, haalt accenten weg en ruimt spaties op", () => {
    expect(normaliseerNaam("  Test   Manager  HHW ")).toBe("test manager hhw");
    expect(normaliseerNaam("Zoë Ångström")).toBe("zoe angstrom");
  });

  it("accepteert gewone namen", () => {
    expect(isGeldigeNaam("Test Manager HHW")).toBe(true);
    expect(isGeldigeNaam("Test d'Artagnan-Smit")).toBe(true);
  });

  it("weigert vreemde tekens", () => {
    expect(isGeldigeNaam("<script>")).toBe(false);
    expect(isGeldigeNaam(" -begint met streep")).toBe(false);
    expect(isGeldigeNaam("naam; drop table")).toBe(false);
  });
});
