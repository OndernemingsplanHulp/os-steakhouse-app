/** Bestuurders per voertuig: oude vorm (alleen namen) en nieuwe vorm (met tijden). */
import { describe, expect, it } from "vitest";
import { alleVelden, controleerWaarden, passendeWaarden, samenvatting, toonBestuurder, toonWaarde, type Bestuurder } from "./definitie";
import { fohLogboek } from "./standaard";

const d = fohLogboek(["Auto 1"]);
const veld = alleVelden(d).find((v) => v.type === "voertuigen")!;
const metAuto = (b: unknown[]) => ({ [veld.sleutel]: { "Auto 1": b } });
const A = "Test Bezorger A";
const B = "Test Bezorger B";

describe("bestuurders per voertuig", () => {
  it("oude vorm (alleen namen) blijft ongewijzigd werken", () => {
    const oud = metAuto([A, B]);
    expect(controleerWaarden(d, oud, false)).toEqual(oud);
    expect(passendeWaarden(d, oud)).toEqual(oud);
    expect(toonWaarde(veld, { "Auto 1": [A, B] })).toBe(`Auto 1: ${A}, ${B}`);
  });

  it("nieuwe vorm met tijden, ook gemengd, half ingevuld en voorbij middernacht", () => {
    const nieuw = metAuto([{ naam: A, van: "17:00", tot: "00:30" }, { naam: B, van: "19:30" }, "Test Bezorger C"]);
    expect(controleerWaarden(d, nieuw, false)).toEqual(nieuw);
    expect(passendeWaarden(d, nieuw)).toEqual(nieuw);
    expect(samenvatting(d, nieuw as Record<string, Record<string, Bestuurder[]>>, {})).toBe("1 voertuig");
  });

  it("weigert ongeldige tijden, onbekende sleutels en een lege naam", () => {
    for (const van of ["24:00", "9:30", "12:60", "12:00:00", "", "avond", 12]) {
      expect(() => controleerWaarden(d, metAuto([{ naam: A, van }]), false)).toThrow();
    }
    expect(() => controleerWaarden(d, metAuto([{ naam: A, pauze: "12:00" }]), false)).toThrow();
    expect(() => controleerWaarden(d, metAuto([{ naam: " ", van: "12:00" }]), false)).toThrow();
    expect(() => controleerWaarden(d, metAuto([{ van: "12:00" }]), false)).toThrow();
  });

  it("toont tijden leesbaar", () => {
    expect(toonBestuurder(A)).toBe(A);
    expect(toonBestuurder({ naam: A })).toBe(A);
    expect(toonBestuurder({ naam: A, tot: "19:30" })).toBe(`${A} (tot 19:30)`);
    expect(toonWaarde(veld, { "Auto 1": [{ naam: A, van: "17:00", tot: "19:30" }, { naam: B, van: "19:30" }] })).toBe(
      `Auto 1: ${A} (17:00-19:30), ${B} (vanaf 19:30)`,
    );
  });
});
