/** Bestanden in de database: afgeschermd per vestiging, ook bij rechtstreekse SQL (SPEC §8). */
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pool } from "@/kern/db/client";
import { handboekBestand, handboekBijlage } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { standaardOpslag } from "@/kern/opslag";
import { haalBestand, maakHoofdstuk, maakPagina, uploadAfbeelding } from "@/modules/handboek/service";
import { maakBasis, type Basis } from "../helpers/database";

const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
let b: Basis;
let sleutel: string;
let bestandId: string;

beforeAll(async () => {
  b = await maakBasis();
  const h = await maakHoofdstuk(b.beheerder, { naam: "Test", icoon: "info", omschrijving: "" });
  const p = await maakPagina(b.beheerder, { hoofdstukId: h.id, titel: "Test HEI", vestigingId: b.hei });
  bestandId = (await uploadAfbeelding(b.beheerder, p.id, { naam: "x.png", type: "image/png", data: PNG })).url.split("/").pop()!;
  const [r] = await withGebruiker(b.beheerder, (tx) => tx.select({ s: handboekBijlage.opslagSleutel }).from(handboekBijlage).where(eq(handboekBijlage.id, bestandId)));
  sleutel = r!.s;
});
afterAll(() => pool.end());

describe("bestanden in de database", () => {
  it("komt byte voor byte terug", async () => {
    expect(Buffer.from((await haalBestand(b.managerHei, bestandId)).data).equals(Buffer.from(PNG))).toBe(true);
  });

  it("andere vestiging en gebruiker zonder rol lezen niets, ook niet met de sleutel", async () => {
    for (const wie of [b.managerHhw, b.zonderRol]) {
      expect(await withGebruiker(wie, (tx) => tx.select().from(handboekBestand))).toHaveLength(0);
      await expect(withGebruiker(wie, (tx) => standaardOpslag.lees(tx, sleutel))).rejects.toThrow();
    }
  });

  it("nooit overschrijven, wijzigen, wissen of los toevoegen", async () => {
    await expect(withGebruiker(b.beheerder, (tx) => standaardOpslag.bewaar(tx, sleutel, new Uint8Array([9])))).rejects.toThrow();
    await expect(withGebruiker(b.beheerder, (tx) => tx.update(handboekBestand).set({ data: new Uint8Array([9]) }))).rejects.toThrow();
    await expect(withGebruiker(b.beheerder, (tx) => tx.delete(handboekBestand))).rejects.toThrow();
    await expect(withGebruiker(b.beheerder, (tx) => standaardOpslag.bewaar(tx, "onbekend", new Uint8Array([9])))).rejects.toThrow();
  });
});
