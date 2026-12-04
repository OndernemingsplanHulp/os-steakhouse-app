/**
 * Modulegrens (harde eis): src/modules/X importeert nooit uit src/modules/Y.
 * Test de echte ESLint-configuratie met een tijdelijke tweede module.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ESLint } from "eslint";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const tijdelijk = path.resolve("src/modules/grenstest_tijdelijk");

beforeAll(async () => {
  await mkdir(tijdelijk, { recursive: true });
  await writeFile(path.join(tijdelijk, "index.ts"), "export const x = 1;\n");
});
afterAll(() => rm(tijdelijk, { recursive: true, force: true }));

async function fouten(code: string, bestand: string) {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [res] = await eslint.lintText(code, { filePath: path.resolve(bestand) });
  return res!.messages.filter((m) => m.ruleId === "import/no-restricted-paths");
}

describe("modulegrens", () => {
  it("blokkeert import van een andere module", async () => {
    const res = await fouten(
      'import { x } from "@/modules/grenstest_tijdelijk";\nexport const y = x;\n',
      "src/modules/handboek/grens.ts",
    );
    expect(res).toHaveLength(1);
  });

  it("blokkeert ook een relatieve import van een andere module", async () => {
    const res = await fouten(
      'import { x } from "../grenstest_tijdelijk";\nexport const y = x;\n',
      "src/modules/handboek/grens.ts",
    );
    expect(res).toHaveLength(1);
  });

  it("staat import uit kern toe", async () => {
    const res = await fouten(
      'import { kan } from "@/kern/rechten";\nexport const y = kan;\n',
      "src/modules/handboek/grens.ts",
    );
    expect(res).toHaveLength(0);
  });
});
