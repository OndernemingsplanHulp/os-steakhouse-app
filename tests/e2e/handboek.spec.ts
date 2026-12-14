/**
 * M1-gebruikersstroom handboek (desktop, tablet 1024×768 en iPad/WebKit):
 * beheerder maakt en publiceert een pagina; managers zien alleen inhoud van hun eigen vestiging;
 * beheerder zet een oude versie terug. Manager wijzigt en publiceert een pagina van de eigen
 * vestiging, maar niets algemeens (SPEC §13.22).
 */
import type { Page } from "@playwright/test";
import { expect, logIn, logUit, tegel, test } from "./fixtures";

async function geenHorizontaalScrollen(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
}

test("beheerder maakt, publiceert en herstelt; managers zien alleen wat mag", async ({
  page,
}, info) => {
  const titel = `E2E sluitlijst ${info.project.name}`;

  // Beheerder: nieuwe pagina voor alleen Heerhugowaard in het testhoofdstuk.
  await logIn(page, "beheerder");
  await page.getByRole("link", { name: /Handboek/ }).click();
  await tegel(page, /Testhoofdstuk/).click();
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
  await page.getByRole("link", { name: "Wijzig" }).click();
  await inhoud.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Concepttekst die nog niet gepubliceerd is.");
  await page.getByRole("button", { name: "Opslaan als concept" }).click();
  await expect(page.getByText("Lezers zien nog de gepubliceerde versie")).toBeVisible();
  await logUit(page);

  // Manager HHW: mag de HHW-pagina zelf wijzigen en ziet dus ook het concept.
  await logIn(page, "managerHhw");
  await page.goto(paginaUrl);
  await expect(page.getByText("Concepttekst die nog niet gepubliceerd is.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Wijzig" })).toBeVisible();
  await logUit(page);

  // Manager HEI: de HHW-pagina is voor deze manager onzichtbaar.
  await logIn(page, "managerHei");
  await page.goto(paginaUrl);
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  await logUit(page);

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

test("manager maakt en publiceert een pagina voor de eigen vestiging, niet algemeen", async ({
  page,
}, info) => {
  const titel = `E2E manager ${info.project.name}`;
  await logIn(page, "managerHhw");
  await page.getByRole("link", { name: /Handboek/ }).click();
  await tegel(page, /Testhoofdstuk/).click();

  // Alleen de eigen vestiging is te kiezen; geen import, geen volgorde wijzigen.
  const bereik = page.getByLabel("Geldt voor");
  await expect(bereik.getByRole("option")).toHaveText(["Alleen Heerhugowaard"]);
  await expect(page.getByRole("link", { name: "Handboek importeren uit Word" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: / omhoog$/ })).toHaveCount(0);

  await page.getByLabel("Titel").fill(titel);
  await page.getByRole("button", { name: "Aanmaken en bewerken" }).click();
  const inhoud = page.getByRole("textbox", { name: "Inhoud van de pagina" });
  await inhoud.click();
  await page.keyboard.type("Tekst van de manager.");
  await page.getByRole("button", { name: "Opslaan als concept" }).click();
  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await page.getByLabel(/deze tekst is goedgekeurd/).check();
  await page.getByRole("button", { name: /publiceren$/ }).click();
  await expect(page.getByText(/Versie 2 is gepubliceerd/)).toBeVisible();
  const paginaUrl = page.url();

  // Algemene pagina: alleen lezen, Wijzig ontbreekt en het bewerkscherm bestaat niet.
  await page.goto("/handboek");
  await tegel(page, /Testhoofdstuk/).click();
  await page
    .getByRole("list", { name: "Pagina's" })
    .getByRole("link", { name: /Testpagina algemeen/ })
    .click();
  await expect(page.getByRole("heading", { name: "Testpagina algemeen" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Wijzig" })).toHaveCount(0);
  await page.goto(`${page.url()}/bewerken`);
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  await logUit(page);

  // Manager HEI ziet de nieuwe HHW-pagina niet.
  await logIn(page, "managerHei");
  await page.goto(paginaUrl);
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
});
