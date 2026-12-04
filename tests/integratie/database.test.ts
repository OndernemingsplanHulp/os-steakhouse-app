/**
 * Autorisatieproef op databaseniveau (M0): app-rol zonder bypass, RLS dwingt
 * vestigingsafscherming en "schrijven alleen beheerder" af, ook als de code zou falen.
 */
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, pool } from "@/kern/db/client";
import { gebruikerRol, proefItem, vestiging } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { maakBasis, type Basis } from "../helpers/database";

let b: Basis;

beforeAll(async () => {
  b = await maakBasis();
  await withGebruiker(b.beheerder, (tx) =>
    tx.insert(proefItem).values([
      { vestigingId: b.hhw, titel: "Item HHW", aangemaaktDoor: b.beheerder },
      { vestigingId: b.hei, titel: "Item HEI", aangemaaktDoor: b.beheerder },
    ]),
  );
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
          where relname in ('vestiging', 'proef_item', 'proef_bijlage') order by relname`,
    );
    expect(res.rows).toHaveLength(3);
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
    expect(await db.select().from(proefItem)).toHaveLength(0);
    expect(await db.select().from(gebruikerRol)).toHaveLength(0);
  });

  it("kan niet schrijven", async () => {
    await expect(db.insert(vestiging).values({ code: "XXX", naam: "Nep" })).rejects.toThrow();
  });

  it("context blijft niet hangen na de transactie", async () => {
    await withGebruiker(b.beheerder, async () => undefined);
    expect(await db.select().from(proefItem)).toHaveLength(0);
  });
});

describe("RLS met gebruikerscontext (via withGebruiker)", () => {
  it("manager HHW ziet 0 HEI-rijen, ook zonder filter in de query", async () => {
    const items = await withGebruiker(b.managerHhw, (tx) => tx.select().from(proefItem));
    expect(items.map((i) => i.titel)).toEqual(["Item HHW"]);
    const vestigingen = await withGebruiker(b.managerHhw, (tx) => tx.select().from(vestiging));
    expect(vestigingen.map((v) => v.code)).toEqual(["HHW"]);
  });

  it("manager HEI ziet alleen HEI", async () => {
    const items = await withGebruiker(b.managerHei, (tx) => tx.select().from(proefItem));
    expect(items.map((i) => i.titel)).toEqual(["Item HEI"]);
  });

  it("beheerder ziet beide vestigingen", async () => {
    const items = await withGebruiker(b.beheerder, (tx) => tx.select().from(proefItem));
    expect(items.map((i) => i.titel).sort()).toEqual(["Item HEI", "Item HHW"]);
  });

  it("gebruiker zonder rol ziet niets", async () => {
    expect(await withGebruiker(b.zonderRol, (tx) => tx.select().from(proefItem))).toHaveLength(0);
  });

  it("manager kan niet schrijven, ook niet op de eigen vestiging", async () => {
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(proefItem).values({ vestigingId: b.hhw, titel: "Mag niet", aangemaaktDoor: b.managerHhw }),
      ),
    ).rejects.toThrow();
  });

  it("manager kan niet wijzigen of verwijderen (0 rijen geraakt)", async () => {
    const gewijzigd = await withGebruiker(b.managerHhw, (tx) =>
      tx.update(proefItem).set({ titel: "Gekaapt" }).returning(),
    );
    expect(gewijzigd).toHaveLength(0);
    const verwijderd = await withGebruiker(b.managerHhw, (tx) => tx.delete(proefItem).returning());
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
