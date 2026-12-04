/**
 * M1-gebruikersstroom handboek (desktop, tablet 1024×768 en iPad/WebKit):
 * beheerder maakt en publiceert een pagina; managers zien alleen gepubliceerde inhoud
 * van hun eigen vestiging; beheerder zet een oude versie terug.
 */
import type { Page } from "@playwright/test";
import { expect, logIn, test } from "./fixtures";

async function geenHorizontaalScrollen(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

test("beheerder maakt, publiceert en herstelt; managers zien alleen wat mag", async ({ page }, info) => {
  const titel = `E2E sluitlijst ${info.project.name}`;

  // Beheerder: nieuwe pagina voor alleen Heerhugowaard in het testhoofdstuk.
  await logIn(page, "beheerder");
  await page.getByRole("link", { name: /Handboek/ }).click();
  await page.getByRole("link", { name: /Testhoofdstuk/ }).click();
  await page.getByLabel("Titel").fill(titel);
  await page.getByLabel("Geldt voor").selectOption({ label: "Alleen Heerhugowaard" });
  await page.getByRole("button", { name: "Aanmaken en bewerken" }).click();

  // Bewerken en opslaan als concept.
  const inhoud = page.getByRole("textbox", { name: "Inhoud van de pagina" });
  await expect(inhoud).toBeVisible();
  await inhoud.click();
  await page.keyboard.type("Eerste versie van de testtekst.");
  await geenHorizontaalScrollen(page);
  await page.getByRole("button", { name: "Opslaan als concept" }).click();
  await expect(page.getByText("nog niet gepubliceerd")).toBeVisible();
  await expect(page.getByText("Eerste versie van de testtekst.")).toBeVisible();

  // Publiceren kan pas na de bevestiging "goedgekeurd door Os".
  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await page.getByLabel(/deze tekst is goedgekeurd/).check();
  await page.getByRole("button", { name: /publiceren$/ }).click();
  await expect(page.getByText(/Versie 2 is gepubliceerd/)).toBeVisible();
  const paginaUrl = page.url();

  // Tweede (concept)versie: lezers zien die nog niet.
  await page.getByRole("link", { name: "Bewerken" }).click();
  await inhoud.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Concepttekst die nog niet gepubliceerd is.");
  await page.getByRole("button", { name: "Opslaan als concept" }).click();
  await expect(page.getByText("Lezers zien nog de gepubliceerde versie")).toBeVisible();
  await page.getByRole("button", { name: "Uitloggen" }).click();

  // Manager HHW: ziet de gepubliceerde tekst, niet het concept, en geen beheerknoppen.
  await logIn(page, "managerHhw");
  await page.goto(paginaUrl);
  await expect(page.getByRole("heading", { name: titel })).toBeVisible();
  await expect(page.getByText("Eerste versie van de testtekst.")).toBeVisible();
  await expect(page.getByText("Concepttekst")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Bewerken" })).toHaveCount(0);
  await page.goto(`${paginaUrl}/bewerken`);
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  await page.getByRole("button", { name: "Uitloggen" }).click();

  // Manager HEI: de HHW-pagina is voor deze manager onzichtbaar.
  await logIn(page, "managerHei");
  await page.goto(paginaUrl);
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  await page.getByRole("button", { name: "Uitloggen" }).click();

  // Beheerder: versie 1 (leeg) terugzetten geeft een nieuw concept; lezers houden versie 2.
  await logIn(page, "beheerder");
  await page.goto(`${paginaUrl}/versies`);
  const versie2 = page.getByRole("listitem").filter({ hasText: "Versie 2" });
  await versie2.getByRole("button", { name: "Terugzetten" }).click();
  await versie2.getByRole("button", { name: "Ja, terugzetten" }).click();
  await expect(page.getByText(/Je ziet versie 4 \(concept\)/)).toBeVisible();
  await expect(page.getByText("Eerste versie van de testtekst.")).toBeVisible();
  await geenHorizontaalScrollen(page);
});
