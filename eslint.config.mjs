import { existsSync, readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Modulegrenzen (harde eis, SPEC §9.3): src/modules/X mag niet importeren uit src/modules/Y.
// Alleen uit src/kern/. Zones worden opgebouwd uit de bestaande modulemappen.
const modulesMap = "./src/modules";
const modules = existsSync(modulesMap)
  ? readdirSync(modulesMap, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  : [];

const moduleZones = modules.map((naam) => ({
  target: `${modulesMap}/${naam}`,
  from: modulesMap,
  except: [`./${naam}`],
  message: "Modules mogen elkaar niet importeren; gebruik alleen src/kern (SPEC §9.3).",
}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...(moduleZones.length > 0
    ? [{ rules: { "import/no-restricted-paths": ["error", { zones: moduleZones }] } }]
    : []),
  globalIgnores([".next/**", ".next-e2e/**", "out/**", "build/**", "next-env.d.ts", "drizzle/**"]),
]);

export default eslintConfig;
