/**
 * Testopbouw tegen de echte testdatabase. Gebruikers worden direct in de auth-tabel gezet
 * (geen wachtwoord nodig voor service-tests); rollen en vestigingen volgen de echte
 * rechtenpaden, net als de seed.
 */
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { gebruiker, gebruikerRol, vestiging } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";

export function beheerVerbinding() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL_TEST_BEHEER, max: 1 });
  return { pool, db: drizzle(pool, { casing: "snake_case" }) };
}

export type Basis = {
  beheerder: string;
  managerHhw: string;
  managerHei: string;
  zonderRol: string;
  hhw: string;
  hei: string;
};

export async function legeDatabase(): Promise<void> {
  const { pool, db } = beheerVerbinding();
  try {
    await db.execute(sql`truncate logboek, inlog_poging, startscherm_tegel, registratie, registratie_concept, registratie_formulier_versie, registratie_formulier, handboek_publicatie, handboek_bijlage, handboek_versie, handboek_import, handboek_pagina, handboek_hoofdstuk, gebruiker_rol, vestiging,
      sessie, account, verificatie, twee_factor, rate_limit, gebruiker cascade`);
  } finally {
    await pool.end();
  }
}

export async function maakBasis(): Promise<Basis> {
  await legeDatabase();
  const { pool, db } = beheerVerbinding();
  try {
    const nieuw = async (naam: string) => {
      const id = randomUUID();
      await db.insert(gebruiker).values({
        id,
        name: naam,
        email: `${id}@voorbeeld.invalid`,
        username: naam.toLowerCase(),
        emailVerified: true,
      });
      return id;
    };
    const beheerder = await nieuw("Test Beheerder");
    const managerHhw = await nieuw("Test Manager HHW");
    const managerHei = await nieuw("Test Manager HEI");
    const zonderRol = await nieuw("Test Zonder Rol");
    await db.insert(gebruikerRol).values({ gebruikerId: beheerder, rol: "org_beheerder" });

    const { hhw, hei } = await withGebruiker(beheerder, async (tx) => {
      const rijen = await tx
        .insert(vestiging)
        .values([
          { code: "HHW", naam: "Heerhugowaard" },
          { code: "HEI", naam: "Heiloo" },
        ])
        .returning({ id: vestiging.id, code: vestiging.code });
      const hhw = rijen.find((r) => r.code === "HHW")!.id;
      const hei = rijen.find((r) => r.code === "HEI")!.id;
      await tx.insert(gebruikerRol).values([
        { gebruikerId: managerHhw, rol: "vestigingsmanager", vestigingId: hhw },
        { gebruikerId: managerHei, rol: "vestigingsmanager", vestigingId: hei },
      ]);
      return { hhw, hei };
    });
    return { beheerder, managerHhw, managerHei, zonderRol, hhw, hei };
  } finally {
    await pool.end();
  }
}
