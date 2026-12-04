import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { lokaleOpslag } from "@/kern/opslag";

const map = await mkdtemp(path.join(tmpdir(), "os-opslag-"));
afterAll(() => rm(map, { recursive: true, force: true }));

describe("lokale opslag", () => {
  const opslag = lokaleOpslag(map);
  const sleutel = "3f2b8c1e-0000-4000-8000-000000000001";

  it("bewaart en leest terug", async () => {
    await opslag.bewaar(sleutel, new Uint8Array([1, 2, 3]));
    expect([...(await opslag.lees(sleutel))]).toEqual([1, 2, 3]);
  });

  it("overschrijft nooit een bestaand bestand", async () => {
    await expect(opslag.bewaar(sleutel, new Uint8Array([9]))).rejects.toThrow();
  });

  it("weigert sleutels met padtekens", async () => {
    await expect(opslag.lees("../.env.local")).rejects.toThrow("Ongeldige opslagsleutel.");
    await expect(opslag.bewaar("..\\x", new Uint8Array())).rejects.toThrow("Ongeldige opslagsleutel.");
  });
});
