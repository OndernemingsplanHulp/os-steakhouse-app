/**
 * Basis-seed voor lokaal en test (nepdata). Draait met `--conditions=react-server`
 * (vanwege `server-only`) en verwacht DATABASE_URL_APP in de omgeving.
 *
 * Volgorde volgt de echte rechten: alleen de eerste beheerdersrol wordt met de beheerrol
 * gezet (gebruiker_rol heeft geen FORCE RLS); vestigingen, overige rollen en proefitems gaan
 * via de app-rol met `withGebruiker`, dus door RLS heen.
 */
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { TEST_GEBRUIKERS, TEST_VESTIGINGEN, TEST_WACHTWOORD, type TestGebruiker } from "../tests/helpers/testdata";

const LOKAAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** Weigert alles behalve een lokale database buiten productie. */
export function controleerLokaal(url: string): void {
  if (process.env.NODE_ENV === "production") throw new Error("Seed is niet toegestaan in productie.");
  const host = new URL(url).hostname;
  if (!LOKAAL.has(host)) throw new Error(`Seed alleen op een lokale database (nu: ${host}).`);
}

// Minimale geldige PDF als nepbijlage.
const NEP_PDF = new TextEncoder().encode(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

export type SeedResultaat = {
  gebruikers: Record<string, string>;
  vestigingen: Record<string, string>;
  bijlagen: Record<string, string>;
};

export async function zaaiBasis(
  beheerUrl: string,
  opties: { opnieuw: boolean; extraGebruikers?: readonly TestGebruiker[] },
): Promise<SeedResultaat> {
  controleerLokaal(beheerUrl);
  const appUrl = process.env.DATABASE_URL_APP;
  if (!appUrl) throw new Error("DATABASE_URL_APP ontbreekt.");
  controleerLokaal(appUrl);

  // Dynamisch importeren: de app-modules lezen DATABASE_URL_APP bij het laden.
  const { maakGebruikerMetWachtwoord } = await import("../src/kern/auth/aanmaken");
  const { withGebruiker } = await import("../src/kern/db/withGebruiker");
  const { gebruikerRol, vestiging } = await import("../src/kern/db/schema");
  const { maakItem } = await import("../src/modules/proef/service");

  const beheerPool = new Pool({ connectionString: beheerUrl, max: 1 });
  const beheer = drizzle(beheerPool, { casing: "snake_case" });
  try {
    if (opties.opnieuw) {
      await beheer.execute(sql`truncate handboek_publicatie, handboek_bijlage, handboek_versie, handboek_pagina, handboek_hoofdstuk, proef_bijlage, proef_item, gebruiker_rol, vestiging,
        sessie, account, verificatie, twee_factor, rate_limit, gebruiker cascade`);
    } else {
      const res = await beheer.execute<{ aantal: number }>(sql`select count(*)::int as aantal from gebruiker`);
      if ((res.rows[0]?.aantal ?? 0) > 0) {
        throw new Error("Database bevat al gebruikers. Gebruik --opnieuw om eerst te legen.");
      }
    }

    const alle = [...TEST_GEBRUIKERS, ...(opties.extraGebruikers ?? [])];
    const gebruikers: Record<string, string> = {};
    for (const g of alle) {
      gebruikers[g.sleutel] = await maakGebruikerMetWachtwoord({
        naam: g.naam,
        email: g.email,
        wachtwoord: TEST_WACHTWOORD,
      });
    }

    const beheerderId = gebruikers.beheerder!;
    await beheer.insert(gebruikerRol).values({ gebruikerId: beheerderId, rol: "org_beheerder" });

    const vestigingen: Record<string, string> = {};
    const bijlagen: Record<string, string> = {};
    await withGebruiker(beheerderId, async (tx) => {
      const rijen = await tx
        .insert(vestiging)
        .values(TEST_VESTIGINGEN.map((v) => ({ code: v.code, naam: v.naam })))
        .returning({ id: vestiging.id, code: vestiging.code });
      for (const r of rijen) vestigingen[r.code] = r.id;

      const rollen = alle.filter((g) => g.rol !== "org_beheerder");
      if (rollen.length > 0) {
        await tx.insert(gebruikerRol).values(
          rollen.map((g) => ({
            gebruikerId: gebruikers[g.sleutel]!,
            rol: g.rol,
            vestigingId: vestigingen[g.vestiging!]!,
            toegekendDoor: beheerderId,
          })),
        );
      }
    });

    for (const v of TEST_VESTIGINGEN) {
      await maakItem(beheerderId, {
        vestigingId: vestigingen[v.code]!,
        titel: `Proefitem ${v.code}`,
        bestand: { naam: `proef-${v.code.toLowerCase()}.pdf`, type: "application/pdf", data: NEP_PDF },
      });
      // Id van de zojuist gemaakte bijlage (via de app-rol, als beheerder).
      const res = await withGebruiker(beheerderId, (tx) =>
        tx.execute<{ id: string }>(
          sql`select id from proef_bijlage where vestiging_id = ${vestigingen[v.code]!}`,
        ),
      );
      bijlagen[v.code] = res.rows[0]!.id;
    }

    return { gebruikers, vestigingen, bijlagen };
  } finally {
    await beheerPool.end();
  }
}
