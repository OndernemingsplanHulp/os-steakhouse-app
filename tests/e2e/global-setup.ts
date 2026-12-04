import { execFileSync } from "node:child_process";
import { E2E_OMGEVING } from "../../playwright.config";

/**
 * Migreert en vult de testdatabase en zet tweestapsverificatie aan voor de testgebruikers.
 * Draait in een apart proces met `--conditions=react-server` (vanwege `server-only`).
 */
export default function globalSetup() {
  if (!E2E_OMGEVING.DATABASE_URL_APP || !E2E_OMGEVING.DATABASE_URL_BEHEER) {
    throw new Error("Testdatabase niet ingesteld (draai pnpm db:init).");
  }
  execFileSync(process.execPath, ["--conditions=react-server", "--import", "tsx", "tests/e2e/opzet-database.ts"], {
    stdio: "inherit",
    env: { ...process.env, ...E2E_OMGEVING },
  });
}
