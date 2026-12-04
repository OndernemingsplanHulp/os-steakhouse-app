import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // `server-only` gooit buiten de React-servercontext; in tests is dat de bedoeling niet.
      "server-only": path.resolve(import.meta.dirname, "tests/helpers/leeg.ts"),
    },
  },
  test: {
    include: ["tests/integratie/**/*.test.ts", "src/**/*.test.ts"],
    globalSetup: ["tests/helpers/vitest-globaal.ts"],
    setupFiles: ["tests/helpers/vitest-omgeving.ts"],
    // Eén gedeelde testdatabase: bestanden na elkaar.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
