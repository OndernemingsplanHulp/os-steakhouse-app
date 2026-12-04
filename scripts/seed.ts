/**
 * `pnpm db:seed` — nepdata voor lokaal (vestigingen HHW/HEI, testgebruikers, testhoofdstuk in het handboek).
 * `--opnieuw` leegt eerst de tabellen. Tweestapsverificatie stel je bij de eerste keer
 * inloggen zelf in via de app.
 */
import { laadEnv } from "./env";

laadEnv();

async function main() {
  const beheerUrl = process.env.DATABASE_URL_BEHEER;
  if (!beheerUrl) throw new Error("DATABASE_URL_BEHEER ontbreekt.");
  const { zaaiBasis } = await import("./seed-basis");
  const { pool } = await import("../src/kern/db/client");
  try {
    const res = await zaaiBasis(beheerUrl, { opnieuw: process.argv.includes("--opnieuw") });
    console.log(
      `Seed klaar: ${Object.keys(res.gebruikers).length} testgebruikers, ` +
        `${Object.keys(res.vestigingen).length} vestigingen. Wachtwoord staat in tests/helpers/testdata.ts.`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((fout: unknown) => {
  console.error("Seed mislukt:", fout instanceof Error ? fout.message : fout);
  process.exitCode = 1;
});
