import { defineConfig, devices } from "@playwright/test";
import { laadEnv } from "./scripts/env";

laadEnv();

const POORT = 3100;
export const BASIS_URL = `http://localhost:${POORT}`;

/** Omgeving voor de e2e-server en de testopzet: altijd de testdatabase. */
export const E2E_OMGEVING: Record<string, string> = {
  DATABASE_URL_APP: process.env.DATABASE_URL_TEST_APP ?? "",
  DATABASE_URL_BEHEER: process.env.DATABASE_URL_TEST_BEHEER ?? "",
  BETTER_AUTH_URL: BASIS_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "",
  // Alleen in test: elke test krijgt een eigen IP, zodat de inloglimiet per test telt.
  AUTH_IP_HEADER: "x-forwarded-for",
  OPSLAG_MAP: "./opslag/e2e",
  NEXT_DIST_DIR: ".next-e2e",
};

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  // Eén gedeelde testdatabase met blokkeringsstatus: tests na elkaar.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: BASIS_URL, trace: "retain-on-failure", locale: "nl-NL" },
  projects: [
    { name: "desktop", testIgnore: /telefoon\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    {
      name: "tablet",
      testMatch: /(smoke|startscherm|handboek|handboek-import|zijbalk|registraties|taken|gebruikers)\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1024, height: 768 }, hasTouch: true },
    },
    { name: "ipad", testMatch: /(smoke|startscherm|handboek|handboek-import|zijbalk|registraties|taken|gebruikers)\.spec\.ts/, use: { ...devices["iPad (gen 7) landscape"] } },
    { name: "telefoon", testMatch: /(smoke|telefoon)\.spec\.ts/, use: { ...devices["iPhone 13"] } },
  ],
  webServer: {
    command: `pnpm exec next dev --port ${POORT}`,
    url: `${BASIS_URL}/inloggen`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: E2E_OMGEVING,
    stdout: "ignore",
    stderr: "pipe",
  },
});
