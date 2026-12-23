/**
 * Basis-seed voor lokaal en test (nepdata). Draait met `--conditions=react-server`
 * (vanwege `server-only`) en verwacht DATABASE_URL_APP in de omgeving.
 *
 * Volgorde volgt de echte rechten: alleen de eerste beheerdersrol wordt met de beheerrol
 * gezet (gebruiker_rol heeft geen FORCE RLS); vestigingen, overige rollen en handboekinhoud gaan
 * via de app-rol met `withGebruiker`, dus door RLS heen.
 */
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { TEST_GEBRUIKERS, TEST_VESTIGINGEN, TEST_WACHTWOORD, testTaken, type TestGebruiker } from "../tests/helpers/testdata";

const LOKAAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/** Weigert alles behalve een lokale database buiten productie. */
export function controleerLokaal(url: string): void {
  if (process.env.NODE_ENV === "production") throw new Error("Seed is niet toegestaan in productie.");
  const host = new URL(url).hostname;
  if (!LOKAAL.has(host)) throw new Error(`Seed alleen op een lokale database (nu: ${host}).`);
}

// 1×1-pixel PNG als nepafbeelding.
const NEP_PNG = Uint8Array.from(
  Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"),
);

const tekst = (t: string) => ({ type: "paragraph" as const, content: [{ type: "text" as const, text: t }] });

export type SeedResultaat = {
  gebruikers: Record<string, string>;
  vestigingen: Record<string, string>;
  /** Afbeelding per vestiging (HHW/HEI), op de gepubliceerde vestigingspagina. */
  bijlagen: Record<string, string>;
  /** Pagina-ids: algemeen, HHW, HEI (gepubliceerd) en conceptHHW (nooit gepubliceerd). */
  paginas: Record<string, string>;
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
  const handboek = await import("../src/modules/handboek/service");
  const registraties = await import("../src/modules/registraties/service");
  const taken = await import("../src/modules/registraties/taken-service");

  const beheerPool = new Pool({ connectionString: beheerUrl, max: 1 });
  const beheer = drizzle(beheerPool, { casing: "snake_case" });
  try {
    if (opties.opnieuw) {
      await beheer.execute(sql`truncate logboek, inlog_poging, startscherm_tegel, registratie, registratie_concept, registratie_formulier_versie, registratie_formulier, handboek_publicatie, handboek_bijlage, handboek_versie, handboek_import, handboek_pagina, handboek_hoofdstuk, gebruiker_rol, vestiging,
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

    // Registraties: de standaardformulieren (FOH-logboek, kastelling) per vestiging.
    await registraties.installeerStandaardFormulieren(beheerderId);
    // Taken & checklists: nep-lijsten per vestiging.
    for (const v of TEST_VESTIGINGEN) await taken.importeerLijsten(beheerderId, testTaken(v.code));
    // Startstand is afvinken uit (SPEC §13.28); de testopenlijst staat aan, de rest is werkdocument.
    const openlijsten = (await taken.beheerbareLijsten(beheerderId)).regels.filter((r) => r.naam === "Test openlijst");
    await taken.zetLijstInstelling(beheerderId, { ids: openlijsten.map((r) => r.id), afvinken: true });

    // Handboek: één testhoofdstuk met nep-inhoud (geen echte bedrijfsprocedures).
    const hoofdstuk = await handboek.maakHoofdstuk(beheerderId, {
      naam: "Testhoofdstuk",
      icoon: "info",
      omschrijving: "Nep-inhoud voor de test",
    });
    const paginas: Record<string, string> = {};
    const bijlagen: Record<string, string> = {};
    const pagina = async (sleutel: string, titel: string, vestigingId: string | null, publiceren: boolean) => {
      const p = await handboek.maakPagina(beheerderId, { hoofdstukId: hoofdstuk.id, titel, vestigingId });
      paginas[sleutel] = p.id;
      const inhoud: Record<string, unknown>[] = [tekst(`Nep-inhoud van ${titel}.`)];
      if (sleutel === "HHW" || sleutel === "HEI") {
        const { url } = await handboek.uploadAfbeelding(beheerderId, p.id, {
          naam: `test-${sleutel.toLowerCase()}.png`,
          type: "image/png",
          data: NEP_PNG,
        });
        bijlagen[sleutel] = url.split("/").pop()!;
        inhoud.push({ type: "image", attrs: { src: url, alt: `Testafbeelding ${sleutel}` } });
      }
      const v = await handboek.slaPaginaOp(beheerderId, p.id, {
        titel,
        inhoud: { type: "doc", content: inhoud } as never,
        basisVersie: 1,
      });
      if (publiceren) await handboek.publiceer(beheerderId, p.id, v.id, true);
    };
    await pagina("algemeen", "Testpagina algemeen", null, true);
    await pagina("HHW", "Testpagina HHW", vestigingen.HHW!, true);
    await pagina("HEI", "Testpagina HEI", vestigingen.HEI!, true);
    await pagina("conceptHHW", "Testconcept HHW", vestigingen.HHW!, false);

    return { gebruikers, vestigingen, bijlagen, paginas };
  } finally {
    await beheerPool.end();
  }
}
