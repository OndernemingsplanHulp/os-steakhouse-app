/**
 * Startscherm-tegels (SPEC §13.29): de beheerder verbergt tegels per rol (dan is het onderdeel
 * voor die rol ook dicht) en zet de Nostradamus-link per vestiging. Managers mogen dit niet,
 * ook niet direct in SQL.
 */
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { pool } from "@/kern/db/client";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { GeenToegangFout } from "@/kern/rechten";
import { magOnderdeel, startscherm, tegelBeheer, vereisOnderdeel, zetNostradamusLinks, zetTegel } from "@/kern/tegels";
import { maakBasis, type Basis } from "../helpers/database";

let b: Basis;
beforeAll(async () => {
  b = await maakBasis();
});
afterAll(() => pool.end());

describe("tegels per rol", () => {
  it("standaard ziet iedereen met een rol alle tegels; zonder rol niets", async () => {
    expect([...(await startscherm(b.managerHhw)).tegels].sort()).toEqual(["handboek", "inklokken", "registraties", "taken"]);
    expect((await startscherm(b.zonderRol)).tegels.size).toBe(0);
  });

  it("verborgen voor managers: tegel weg en onderdeel dicht; beheerder ziet alles", async () => {
    await zetTegel(b.beheerder, { sleutel: "taken", verborgenVoor: ["vestigingsmanager"] });
    try {
      expect((await startscherm(b.managerHhw)).tegels.has("taken")).toBe(false);
      await expect(vereisOnderdeel(b.managerHei, "taken")).rejects.toThrow(GeenToegangFout);
      expect(await magOnderdeel(b.managerHhw, "handboek")).toBe(true);
      expect((await startscherm(b.beheerder)).tegels.has("taken")).toBe(true);
      await vereisOnderdeel(b.beheerder, "taken");
      expect((await tegelBeheer(b.beheerder))!.tegels.find((t) => t.sleutel === "taken")!.verborgenVoor).toEqual(["vestigingsmanager"]);
    } finally {
      await zetTegel(b.beheerder, { sleutel: "taken", verborgenVoor: [] });
    }
    expect(await magOnderdeel(b.managerHhw, "taken")).toBe(true);
  });

  it("alleen de beheerder stelt in; ongeldige invoer wordt geweigerd", async () => {
    await expect(zetTegel(b.managerHhw, { sleutel: "taken", verborgenVoor: ["vestigingsmanager"] })).rejects.toThrow(GeenToegangFout);
    await expect(zetTegel(b.zonderRol, { sleutel: "handboek", verborgenVoor: [] })).rejects.toThrow(GeenToegangFout);
    expect(await tegelBeheer(b.managerHhw)).toBeNull();
    // De beheerder kan zichzelf niet buitensluiten en onbekende tegels bestaan niet.
    await expect(zetTegel(b.beheerder, { sleutel: "taken", verborgenVoor: ["org_beheerder" as "medewerker"] })).rejects.toThrow(ZodError);
    await expect(zetTegel(b.beheerder, { sleutel: "beheer" as "taken", verborgenVoor: [] })).rejects.toThrow(ZodError);
  });

  it("RLS: manager kan de tegelinstellingen niet in SQL wijzigen", async () => {
    await expect(
      withGebruiker(b.managerHhw, (tx) => tx.execute(sql`insert into startscherm_tegel (sleutel, verborgen_voor) values ('handboek', '{vestigingsmanager}')`)),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    expect((await startscherm(b.managerHhw)).tegels.has("handboek")).toBe(true);
  });
});

describe("Nostradamus-link per vestiging", () => {
  it("beheerder zet links; manager ziet alleen de link van de eigen vestiging", async () => {
    await zetNostradamusLinks(b.beheerder, [
      { vestigingId: b.hhw, url: "https://voorbeeld.test/hhw" },
      { vestigingId: b.hei, url: "https://voorbeeld.test/hei" },
    ]);
    expect((await startscherm(b.managerHhw)).inklokken).toEqual([{ naam: expect.any(String), url: "https://voorbeeld.test/hhw" }]);
    expect((await startscherm(b.beheerder)).inklokken).toHaveLength(2);
    await zetNostradamusLinks(b.beheerder, [{ vestigingId: b.hei, url: "" }]);
    expect((await startscherm(b.managerHei)).inklokken).toEqual([]);
  });

  it("alleen https; manager mag niet, ook niet in SQL; verborgen tegel = geen link", async () => {
    await expect(zetNostradamusLinks(b.beheerder, [{ vestigingId: b.hhw, url: "http://voorbeeld.test" }])).rejects.toThrow(ZodError);
    await expect(zetNostradamusLinks(b.beheerder, [{ vestigingId: b.hhw, url: "javascript:alert(1)" }])).rejects.toThrow(ZodError);
    await expect(zetNostradamusLinks(b.managerHhw, [{ vestigingId: b.hhw, url: "https://x.test" }])).rejects.toThrow(GeenToegangFout);
    const n = await withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update vestiging set nostradamus_url = 'https://x.test' where id = ${b.hhw}`));
    expect(n.rowCount).toBe(0);
    expect((await startscherm(b.managerHhw)).inklokken[0]?.url).toBe("https://voorbeeld.test/hhw");
    await zetTegel(b.beheerder, { sleutel: "inklokken", verborgenVoor: ["vestigingsmanager"] });
    expect((await startscherm(b.managerHhw)).inklokken).toEqual([]);
    await zetTegel(b.beheerder, { sleutel: "inklokken", verborgenVoor: [] });
  });
});
