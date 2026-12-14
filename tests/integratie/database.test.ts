/**
 * Autorisatie op databaseniveau: app-rol zonder bypass, RLS dwingt vestigingsafscherming
 * en "schrijven alleen beheerder" af, ook als de code zou falen (hier met handboekpagina's).
 */
import { eq, isNull, or, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, pool } from "@/kern/db/client";
import { gebruikerRol, handboekPagina, vestiging } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import * as handboek from "@/modules/handboek/service";
import { maakBasis, type Basis } from "../helpers/database";

let b: Basis;
let hoofdstukId: string;

beforeAll(async () => {
  b = await maakBasis();
  const h = await handboek.maakHoofdstuk(b.beheerder, { naam: "Test", icoon: "info", omschrijving: "" });
  hoofdstukId = h.id;
  for (const [titel, vestigingId] of [
    ["Item HHW", b.hhw],
    ["Item HEI", b.hei],
  ] as const) {
    const p = await handboek.maakPagina(b.beheerder, { hoofdstukId: h.id, titel, vestigingId });
    const { versie } = (await handboek.paginaWeergave(b.beheerder, p.id))!;
    await handboek.publiceer(b.beheerder, p.id, versie.id, true);
  }
});
afterAll(() => pool.end());

describe("app-databaserol", () => {
  it("heeft geen SUPERUSER en geen BYPASSRLS", async () => {
    const res = await db.execute<{ rolsuper: boolean; rolbypassrls: boolean }>(
      sql`select rolsuper, rolbypassrls from pg_roles where rolname = current_user`,
    );
    expect(res.rows[0]).toEqual({ rolsuper: false, rolbypassrls: false });
  });

  it("vestigingstabellen hebben ENABLE + FORCE ROW LEVEL SECURITY", async () => {
    const res = await db.execute<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      sql`select relname, relrowsecurity, relforcerowsecurity from pg_class
          where relname in ('vestiging', 'handboek_pagina', 'handboek_versie', 'handboek_bijlage') order by relname`,
    );
    expect(res.rows).toHaveLength(4);
    for (const r of res.rows) expect([r.relname, r.relrowsecurity, r.relforcerowsecurity]).toEqual([r.relname, true, true]);
  });

  it("is geen eigenaar van de tabellen", async () => {
    const res = await db.execute<{ aantal: number }>(
      sql`select count(*)::int as aantal from pg_tables where schemaname = 'public' and tableowner = current_user`,
    );
    expect(res.rows[0]?.aantal).toBe(0);
  });
});

describe("RLS zonder gebruikerscontext", () => {
  it("geeft 0 rijen terug", async () => {
    expect(await db.select().from(vestiging)).toHaveLength(0);
    expect(await db.select().from(handboekPagina)).toHaveLength(0);
    expect(await db.select().from(gebruikerRol)).toHaveLength(0);
  });

  it("kan niet schrijven", async () => {
    await expect(db.insert(vestiging).values({ code: "XXX", naam: "Nep" })).rejects.toThrow();
  });

  it("context blijft niet hangen na de transactie", async () => {
    await withGebruiker(b.beheerder, async () => undefined);
    expect(await db.select().from(handboekPagina)).toHaveLength(0);
  });
});

describe("RLS met gebruikerscontext (via withGebruiker)", () => {
  it("manager HHW ziet 0 HEI-rijen, ook zonder filter in de query", async () => {
    const items = await withGebruiker(b.managerHhw, (tx) => tx.select().from(handboekPagina));
    expect(items.map((i) => i.titel)).toEqual(["Item HHW"]);
    const vestigingen = await withGebruiker(b.managerHhw, (tx) => tx.select().from(vestiging));
    expect(vestigingen.map((v) => v.code)).toEqual(["HHW"]);
  });

  it("manager HEI ziet alleen HEI", async () => {
    const items = await withGebruiker(b.managerHei, (tx) => tx.select().from(handboekPagina));
    expect(items.map((i) => i.titel)).toEqual(["Item HEI"]);
  });

  it("beheerder ziet beide vestigingen", async () => {
    const items = await withGebruiker(b.beheerder, (tx) => tx.select().from(handboekPagina));
    expect(items.map((i) => i.titel).sort()).toEqual(["Item HEI", "Item HHW"]);
  });

  it("gebruiker zonder rol ziet niets", async () => {
    expect(await withGebruiker(b.zonderRol, (tx) => tx.select().from(handboekPagina))).toHaveLength(0);
  });

  it("manager kan geen algemene of andere-vestigingspagina invoegen (eigen vestiging wel)", async () => {
    const nieuw = (vestigingId: string | null) =>
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(handboekPagina).values({
          hoofdstukId,
          vestigingId,
          titel: "Mag niet",
          volgorde: 99,
          aangemaaktDoor: b.managerHhw,
        }),
      );
    await expect(nieuw(null)).rejects.toThrow();
    await expect(nieuw(b.hei)).rejects.toThrow();
  });

  it("manager wijzigt geen algemene of HEI-pagina's en verwijdert niets (0 rijen geraakt)", async () => {
    const gewijzigd = await withGebruiker(b.managerHhw, (tx) =>
      tx
        .update(handboekPagina)
        .set({ titel: "Gekaapt" })
        .where(or(isNull(handboekPagina.vestigingId), eq(handboekPagina.vestigingId, b.hei)))
        .returning(),
    );
    expect(gewijzigd).toHaveLength(0);
    const verwijderd = await withGebruiker(b.managerHhw, (tx) => tx.delete(handboekPagina).returning());
    expect(verwijderd).toHaveLength(0);
  });

  it("manager kan zichzelf geen extra rol geven", async () => {
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(gebruikerRol).values({ gebruikerId: b.managerHhw, rol: "vestigingsmanager", vestigingId: b.hei }),
      ),
    ).rejects.toThrow();
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(gebruikerRol).values({ gebruikerId: b.managerHhw, rol: "org_beheerder" }),
      ),
    ).rejects.toThrow();
  });

  it("manager ziet geen rollen van de andere vestiging", async () => {
    const rollen = await withGebruiker(b.managerHhw, (tx) => tx.select().from(gebruikerRol));
    expect(rollen.every((r) => r.vestigingId === b.hhw)).toBe(true);
  });

  it("withGebruiker weigert een lege gebruiker", async () => {
    await expect(withGebruiker("", async () => 1)).rejects.toThrow();
  });
});
