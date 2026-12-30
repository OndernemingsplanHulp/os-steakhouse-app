import { expect, test as basis, type Page } from "@playwright/test";
import { TEST_WACHTWOORD, testGebruiker } from "../helpers/testdata";

/** Elke test een eigen (nep-)IP via x-forwarded-for, zodat inloglimieten per test gelden. */
export const test = basis.extend({
  extraHTTPHeaders: async ({}, gebruik, info) => {
    const n = (info.workerIndex * 1000 + info.repeatEachIndex * 100 + hash(info.testId)) % 65000;
    await gebruik({
      "x-forwarded-for": `10.${(n >> 8) & 255}.${n & 255}.${(Date.now() % 250) + 1}`,
    });
  },
  // Safari breekt lopende verzoeken af bij een harde navigatie; Next opent dan de oude pagina opnieuw en
  // dat botst met de navigatie van de test. Alleen in dat geval: nog een keer openen.
  page: async ({ page, browserName }, gebruik) => {
    if (browserName === "webkit") {
      const goto = page.goto.bind(page);
      page.goto = async (url, opties) => {
        try {
          return await goto(url, opties);
        } catch (fout) {
          if (!String(fout).includes("interrupted by another navigation")) throw fout;
          await page.waitForLoadState();
          return goto(url, opties);
        }
      };
    }
    await gebruik(page);
  },
});
export { expect };

function hash(tekst: string): number {
  let h = 0;
  for (const c of tekst) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export async function vulWachtwoordIn(page: Page, naam: string, wachtwoord = TEST_WACHTWOORD) {
  await page.goto("/inloggen");
  await page.getByLabel("Naam").fill(naam);
  await page.getByLabel("Wachtwoord").fill(wachtwoord);
  await page.getByRole("button", { name: "Inloggen", exact: true }).click();
}

/** Inloggen met naam en wachtwoord. */
export async function logIn(page: Page, sleutel: string) {
  await vulWachtwoordIn(page, testGebruiker(sleutel).naam);
  await expect(page.getByRole("heading", { name: /^Goede(morgen|middag|navond)/ })).toBeVisible();
}

/** Uitloggen via het accountmenu rechtsboven. */
export async function logUit(page: Page) {
  await page.getByRole("button", { name: "Account" }).click();
  await page.getByRole("button", { name: "Uitloggen" }).click();
  await expect(page).toHaveURL(/\/inloggen$/);
}

/** Tegel in het inhoudsvlak (niet de gelijknamige link in de zijbalk). */
export const tegel = (page: Page, naam: RegExp | string) =>
  page.getByRole("main").getByRole("link", { name: naam });

/** De zijbalk van het handboek. */
export const zijbalk = (page: Page) =>
  page.getByRole("complementary", { name: "Handboek-navigatie" });
