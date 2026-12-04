/** Zie global-setup.ts. Draait met de omgeving van de e2e-server (testdatabase). */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { zaaiBasis } from "../../scripts/seed-basis";
import { E2E_EXTRA_GEBRUIKERS, TEST_WACHTWOORD, testGebruiker } from "../helpers/testdata";
import { geheimUitUri, totpCode } from "../helpers/totp";
import { GEGEVENS_BESTAND, type E2eGegevens } from "./gegevens";

async function main() {
  const beheerUrl = process.env.DATABASE_URL_BEHEER!;
  const pool = new Pool({ connectionString: beheerUrl, max: 1 });
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  await pool.end();

  rmSync(process.env.OPSLAG_MAP!, { recursive: true, force: true });
  const seed = await zaaiBasis(beheerUrl, { opnieuw: true, extraGebruikers: E2E_EXTRA_GEBRUIKERS });

  const { auth } = await import("../../src/kern/auth/auth");
  const totpGeheimen: Record<string, string> = {};
  for (const sleutel of ["beheerder", "managerHhw", "managerHei", "slot"]) {
    const { headers } = await auth.api.signInUsername({
      body: { username: testGebruiker(sleutel).naam, password: TEST_WACHTWOORD },
      returnHeaders: true,
    });
    const cookie = headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const h = new Headers({ cookie });
    const res = await auth.api.enableTwoFactor({ body: { password: TEST_WACHTWOORD }, headers: h });
    if (!("totpURI" in res)) throw new Error("Geen TOTP-URI ontvangen.");
    const geheim = geheimUitUri(res.totpURI);
    await auth.api.verifyTOTP({ body: { code: totpCode(geheim) }, headers: h });
    totpGeheimen[sleutel] = geheim;
  }

  const gegevens: E2eGegevens = { totpGeheimen, bijlagen: seed.bijlagen, paginas: seed.paginas, vestigingen: seed.vestigingen };
  mkdirSync(path.dirname(GEGEVENS_BESTAND), { recursive: true });
  writeFileSync(GEGEVENS_BESTAND, JSON.stringify(gegevens), "utf8");

  const { pool: appPool } = await import("../../src/kern/db/client");
  await appPool.end();
}

main().catch((fout: unknown) => {
  console.error("E2e-opzet mislukt:", fout instanceof Error ? fout.message : fout);
  process.exitCode = 1;
});
