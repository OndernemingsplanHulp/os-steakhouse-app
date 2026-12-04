import { readFileSync } from "node:fs";

/** Uitwisseling tussen testopzet en tests (gitignored; alleen nepaccounts in de testdatabase). */
export const GEGEVENS_BESTAND = "playwright/.cache/e2e-gegevens.json";

export type E2eGegevens = {
  totpGeheimen: Record<string, string>;
  bijlagen: Record<string, string>;
  paginas: Record<string, string>;
  vestigingen: Record<string, string>;
};

export function leesGegevens(): E2eGegevens {
  return JSON.parse(readFileSync(GEGEVENS_BESTAND, "utf8")) as E2eGegevens;
}
