/**
 * M1-gebruikersstroom handboek (desktop, tablet 1024×768 en iPad/WebKit):
 * beheerder maakt en publiceert een pagina; managers zien alleen inhoud van hun eigen vestiging;
 * beheerder zet een oude versie terug. Manager wijzigt en publiceert een pagina van de eigen
 * vestiging, maar niets algemeens (SPEC §13.22). Wijzigen gaat via Beheer → Handboek; het leesscherm
 * toont voor iedereen alleen gepubliceerde inhoud.
 */
import type { Page } from "@playwright/test";
import { expect, logIn, logUit, test, zijbalk } from "./fixtures";
import { leesGegevens } from "./gegevens";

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
  await page.goto("/beheer/handboek");
  await page.getByRole("link", { name: "Nieuwe pagina" }).click();
  await page.getByLabel("Titel").fill(titel);
  await page.getByLabel("Hoofdstuk", { exact: true }).selectOption({ label: "1 Testhoofdstuk" });
  await page.getByLabel("Geldt voor").selectOption({ label: "Alleen Heerhugowaard" });
  await page.getByRole("button", { name: "Aanmaken", exact: true }).click();

  // Bewerken en opslaan als concept.
  const inhoud = page.getByRole("textbox", { name: "Inhoud van de pagina" });
  await expect(inhoud).toBeVisible();
  await inhoud.click();
  await page.keyboard.type("Eerste versie van de testtekst.");
  await geenHorizontaalScrollen(page);
  await page.getByRole("button", { name: "Bewaren als concept" }).click();
  await expect(page.getByText("nog niet gepubliceerd")).toBeVisible();
  await expect(page.getByText("Eerste versie van de testtekst.")).toBeVisible();

  // Publiceren kan pas na de bevestiging "goedgekeurd door Os".
  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await expect(page.getByRole("button", { name: "Ja, publiceren" })).toBeDisabled();
  await page.getByLabel(/deze tekst is goedgekeurd/).check();
  await page.getByRole("button", { name: "Ja, publiceren" }).click();
  await expect(page.getByText(/Versie 2 is gepubliceerd/)).toBeVisible();
  const beheerUrl = page.url();
  const leesUrl = beheerUrl.replace("/beheer/handboek/", "/handboek/");

  // Tweede (concept)versie: lezers zien die nog niet.
  await page.getByRole("link", { name: "Wijzig" }).click();
  await inhoud.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Concepttekst die nog niet gepubliceerd is.");
  await page.getByRole("button", { name: "Bewaren als concept" }).click();
  await expect(page.getByText("Lezers zien nog de gepubliceerde versie")).toBeVisible();
  // Leesscherm: ook de beheerder ziet de gepubliceerde tekst, zonder wijzigknoppen; Beheer opent deze pagina.
  await page.goto(leesUrl);
  await expect(page.getByText("Eerste versie van de testtekst.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Wijzig|Versies/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Meer voor deze pagina" })).toHaveCount(0);
  await page.getByRole("banner").getByRole("link", { name: "Beheer", exact: true }).click();
  await expect(page).toHaveURL(beheerUrl);
  // Oude links komen in Beheer uit.
  await page.goto(`${leesUrl}/versies`);
  await expect(page).toHaveURL(`${beheerUrl}/versies`);
  await logUit(page);

  // Manager HHW: mag de HHW-pagina zelf wijzigen en ziet het concept in Beheer.
  await logIn(page, "managerHhw");
  await page.goto(beheerUrl);
  await expect(page.getByText("Concepttekst die nog niet gepubliceerd is.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Wijzig" })).toBeVisible();
  await logUit(page);

  // Manager HEI: de HHW-pagina is voor deze manager onzichtbaar.
  await logIn(page, "managerHei");
  for (const url of [leesUrl, beheerUrl, `${beheerUrl}/bewerken`, `${beheerUrl}/versies`]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  }
  await logUit(page);

  // Beheerder: versie 1 (leeg) terugzetten geeft een nieuw concept; lezers houden versie 2.
  await logIn(page, "beheerder");
  await page.goto(`${beheerUrl}/versies`);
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
  await page.goto("/beheer/handboek");
  await expect(page.getByRole("link", { name: "Nieuwe pagina" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Meer voor het handboek" })).toHaveCount(0);
  await expect(page.getByText("Importeren")).toHaveCount(0);
  await page.getByRole("link", { name: "Nieuwe pagina" }).click();

  // Alleen de eigen vestiging is te kiezen.
  const bereik = page.getByLabel("Geldt voor");
  await expect(bereik.getByRole("option")).toHaveText(["Alleen Heerhugowaard"]);

  await page.getByLabel("Titel").fill(titel);
  await page.getByLabel("Hoofdstuk", { exact: true }).selectOption({ label: "1 Testhoofdstuk" });
  await page.getByRole("button", { name: "Aanmaken", exact: true }).click();
  const inhoud = page.getByRole("textbox", { name: "Inhoud van de pagina" });
  await inhoud.click();
  await page.keyboard.type("Tekst van de manager.");
  await page.getByRole("button", { name: "Bewaren als concept" }).click();
  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await page.getByLabel(/deze tekst is goedgekeurd/).check();
  await page.getByRole("button", { name: "Ja, publiceren" }).click();
  await expect(page.getByText(/Versie 2 is gepubliceerd/)).toBeVisible();
  const paginaUrl = page.url();

  // Algemene pagina: alleen lezen; Beheer opent het overzicht en de beheerschermen bestaan niet.
  await page.goto("/handboek");
  await zijbalk(page).getByRole("link", { name: /Testpagina algemeen/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Testpagina algemeen/ })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Beheer", exact: true })).toHaveAttribute("href", "/beheer/handboek");
  const algemeen = `/beheer/handboek/pagina/${leesGegevens().paginas.algemeen}`;
  for (const url of [algemeen, `${algemeen}/bewerken`, `${algemeen}/versies`]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  }
  await logUit(page);

  // Manager HEI ziet de nieuwe HHW-pagina niet.
  await logIn(page, "managerHei");
  await page.goto(paginaUrl);
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
});
