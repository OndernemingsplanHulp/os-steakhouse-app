/**
 * Autorisatieproef op serviceniveau (laag 1 in code) incl. bestanden:
 * de rechtencontrole zit vóór elke database- en bestandsactie.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { pool } from "@/kern/db/client";
import type { Opslag } from "@/kern/opslag";
import { GeenToegangFout } from "@/kern/rechten";
import { haalBijlage, lijstItems, maakItem, MAX_BESTAND, vestigingenVoorBewerken } from "@/modules/proef/service";
import { maakBasis, type Basis } from "../helpers/database";

function geheugenOpslag(): Opslag & { bestanden: Map<string, Uint8Array> } {
  const bestanden = new Map<string, Uint8Array>();
  return {
    bestanden,
    async bewaar(sleutel, data) {
      bestanden.set(sleutel, data);
    },
    async lees(sleutel) {
      const data = bestanden.get(sleutel);
      if (!data) throw new Error("niet gevonden");
      return data;
    },
  };
}

const pdf = (naam = "test.pdf") => ({ naam, type: "application/pdf", data: new TextEncoder().encode("%PDF-1.4 nep") });

let b: Basis;
const opslag = geheugenOpslag();
let bijlageHhw: string;
let bijlageHei: string;

beforeAll(async () => {
  b = await maakBasis();
  await maakItem(b.beheerder, { vestigingId: b.hhw, titel: "Item HHW", bestand: pdf("hhw.pdf") }, opslag);
  await maakItem(b.beheerder, { vestigingId: b.hei, titel: "Item HEI", bestand: pdf("hei.pdf") }, opslag);
  const alle = await lijstItems(b.beheerder);
  bijlageHhw = alle.find((i) => i.titel === "Item HHW")!.bijlagen[0]!.id;
  bijlageHei = alle.find((i) => i.titel === "Item HEI")!.bijlagen[0]!.id;
});
afterAll(() => pool.end());

describe("lijstItems", () => {
  it("beheerder ziet alles", async () => {
    expect((await lijstItems(b.beheerder)).map((i) => i.titel)).toEqual(["Item HHW", "Item HEI"]);
  });
  it("manager HHW ziet alleen HHW", async () => {
    const items = await lijstItems(b.managerHhw);
    expect(items.map((i) => i.titel)).toEqual(["Item HHW"]);
    expect(items[0]!.bijlagen).toHaveLength(1);
  });
  it("gebruiker zonder rol ziet niets", async () => {
    expect(await lijstItems(b.zonderRol)).toEqual([]);
  });
});

describe("maakItem", () => {
  it("beheerder mag aanmaken; bestand wordt opgeslagen", async () => {
    const voor = opslag.bestanden.size;
    await maakItem(b.beheerder, { vestigingId: b.hhw, titel: "Nieuw", bestand: pdf() }, opslag);
    expect(opslag.bestanden.size).toBe(voor + 1);
  });

  it("manager mag niet aanmaken op eigen vestiging; er wordt geen bestand geschreven", async () => {
    const voor = opslag.bestanden.size;
    await expect(
      maakItem(b.managerHhw, { vestigingId: b.hhw, titel: "Mag niet", bestand: pdf() }, opslag),
    ).rejects.toThrow(GeenToegangFout);
    expect(opslag.bestanden.size).toBe(voor);
  });

  it("manager met gemanipuleerd vestiging_id (HEI) krijgt geen toegang", async () => {
    await expect(maakItem(b.managerHhw, { vestigingId: b.hei, titel: "Mag niet" }, opslag)).rejects.toThrow(
      GeenToegangFout,
    );
  });

  it("vestigingenVoorBewerken: alleen beheerder krijgt opties", async () => {
    expect(await vestigingenVoorBewerken(b.beheerder)).toHaveLength(2);
    expect(await vestigingenVoorBewerken(b.managerHhw)).toEqual([]);
  });

  it("weigert een niet-toegestaan bestandstype", async () => {
    await expect(
      maakItem(b.beheerder, { vestigingId: b.hhw, titel: "Exe", bestand: { naam: "x.exe", type: "application/x-msdownload", data: new Uint8Array(1) } }, opslag),
    ).rejects.toThrow(ZodError);
  });

  it("weigert een te groot bestand", async () => {
    await expect(
      maakItem(b.beheerder, { vestigingId: b.hhw, titel: "Groot", bestand: { naam: "g.pdf", type: "application/pdf", data: new Uint8Array(MAX_BESTAND + 1) } }, opslag),
    ).rejects.toThrow(ZodError);
  });

  it("weigert ongeldige invoer (geen uuid, lege titel)", async () => {
    await expect(maakItem(b.beheerder, { vestigingId: "HHW", titel: "x" }, opslag)).rejects.toThrow(ZodError);
    await expect(maakItem(b.beheerder, { vestigingId: b.hhw, titel: "  " }, opslag)).rejects.toThrow(ZodError);
  });

  it("schoont de bestandsnaam op", async () => {
    await maakItem(b.beheerder, { vestigingId: b.hei, titel: "Naam", bestand: pdf("../../etc/<x>.pdf") }, opslag);
    const item = (await lijstItems(b.beheerder)).find((i) => i.titel === "Naam")!;
    expect(item.bijlagen[0]!.bestandsnaam).not.toMatch(/[/<>\\]/);
  });
});

describe("haalBijlage (bestandsniveau)", () => {
  it("manager HHW mag eigen bijlage downloaden", async () => {
    const res = await haalBijlage(b.managerHhw, bijlageHhw, opslag);
    expect(res.bestandsnaam).toBe("hhw.pdf");
    expect(res.data.byteLength).toBeGreaterThan(0);
  });

  it("manager HHW mag HEI-bijlage niet downloaden", async () => {
    await expect(haalBijlage(b.managerHhw, bijlageHei, opslag)).rejects.toThrow(GeenToegangFout);
  });

  it("onbekend of ongeldig id geeft dezelfde fout als geen recht", async () => {
    await expect(haalBijlage(b.managerHhw, "00000000-0000-4000-8000-000000000000", opslag)).rejects.toThrow(GeenToegangFout);
    await expect(haalBijlage(b.managerHhw, "../geheim", opslag)).rejects.toThrow(GeenToegangFout);
  });

  it("beheerder mag alle bijlagen downloaden", async () => {
    await expect(haalBijlage(b.beheerder, bijlageHei, opslag)).resolves.toBeDefined();
  });
});
