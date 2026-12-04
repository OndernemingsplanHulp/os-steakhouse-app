import { existsSync, readFileSync, writeFileSync } from "node:fs";

/** Laadt .env.local (indien aanwezig) in process.env. Alleen voor scripts en tests. */
export function laadEnv(bestand = ".env.local"): void {
  if (existsSync(bestand)) process.loadEnvFile(bestand);
}

/** Voegt ontbrekende sleutels toe aan .env.local zonder bestaande waarden te overschrijven. */
export function vulEnvAan(waarden: Record<string, string>, bestand = ".env.local"): string[] {
  const huidig = existsSync(bestand) ? readFileSync(bestand, "utf8") : "";
  const bestaand = new Set(
    huidig
      .split(/\r?\n/)
      .map((r) => r.split("=")[0]?.trim())
      .filter(Boolean),
  );
  const nieuw = Object.entries(waarden).filter(([k]) => !bestaand.has(k));
  if (nieuw.length > 0) {
    const tekst = nieuw.map(([k, v]) => `${k}=${v}`).join("\n");
    writeFileSync(bestand, `${huidig.trimEnd()}\n${tekst}\n`, "utf8");
  }
  return nieuw.map(([k]) => k);
}
