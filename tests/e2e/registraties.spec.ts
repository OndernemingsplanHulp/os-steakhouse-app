/**
 * M3-gebruikersstromen registraties (desktop, tablet 1024×768 en iPad/WebKit):
 * A. manager vult het FOH-logboek in (concept → afronden) en corrigeert met reden;
 * B. beheerder kiest eerst de vestiging en rondt een kastelling af (berekening loopt mee);
 * C. manager past het formulier van de eigen vestiging aan; manager HHW komt niet bij HEI.
 * Elk project gebruikt een eigen datum, zodat de gedeelde testdatabase niet botst.
 */
import type { Page, TestInfo } from "@playwright/test";
import { expect, logIn, logUit, tegel, test } from "./fixtures";

/** De linkerkolom met de formulieren. */
const kolom = (page: Page) => page.getByRole("complementary", { name: "Formulieren" });

const VERSCHUIVING: Record<string, number> = { desktop: 1, tablet: 2, ipad: 3 };

function datum(info: TestInfo, extra = 0): string {
  const vandaag = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(new Date());
  const d = new Date(`${vandaag}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - (VERSCHUIVING[info.project.name] ?? 4) - extra);
  return d.toISOString().slice(0, 10);
}

async function geenHorizontaalScrollen(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

test("A: manager vult het FOH-logboek in, rondt af en corrigeert", async ({ page }, info) => {
  await logIn(page, "managerHei");
  await tegel(page, /Registraties/).click();
  // Eén vestiging: geen vestigingskeuze, direct het eerste formulier.
  await expect(page).toHaveURL(/\/registraties\/hei\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("navigation", { name: "Vestiging" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "FOH-logboek", level: 1 })).toBeVisible();
  const overzicht = page.url();
  // De geschiedenis is dicht; via de linkerkolom gaat hij open.
  const zoekbalk = page.getByRole("searchbox", { name: "Zoek op naam of woord" });
  await expect(zoekbalk).toBeHidden();
  await kolom(page).getByRole("link", { name: "Registratiegeschiedenis" }).click();
  await expect(zoekbalk).toBeVisible();
  await expect(kolom(page).getByRole("link", { name: "Registratiegeschiedenis" })).toHaveAttribute("aria-current", "page");

  await page.getByRole("main").getByRole("link", { name: "Nieuwe registratie" }).click();
  await expect(page.getByRole("heading", { name: /^Nieuwe registratie/, level: 1 })).toContainText("FOH-logboek");
  await page.goto(`${overzicht}/invullen?datum=${datum(info)}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("FOH-logboek");
  await page.getByRole("textbox", { name: "Naam (verplicht)", exact: true }).fill("Test Leidinggevende");
  await page.getByRole("textbox", { name: "Bestuurder Auto 1" }).fill("Test Bezorger A");
  await page.getByRole("textbox", { name: "Bestuurder Auto 1" }).press("Enter");
  await expect(page.getByRole("button", { name: "Test Bezorger A verwijderen" })).toBeVisible();
  // Eén bestuurder: geen tijden. Bij een tweede bestuurder komen ze erbij.
  await expect(page.getByLabel("Van, Test Bezorger A")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Bestuurder Auto 1" })).toBeFocused();
  await page.getByRole("textbox", { name: "Bestuurder Auto 1" }).fill("Test Bezorger B");
  await page.getByRole("button", { name: "Bestuurder Auto 1 toevoegen" }).click();
  await page.getByLabel("Van, Test Bezorger A").fill("17:00");
  await page.getByLabel("Tot, Test Bezorger A").fill("19:30");
  await page.getByLabel("Van, Test Bezorger B").fill("19:30");
  // Vergeten op Toevoegen te drukken: de naam komt er vanzelf bij als je het veld verlaat.
  await page.getByRole("textbox", { name: "Wie heeft meegegeten" }).fill("Test Eter A");
  await page.getByRole("textbox", { name: "Wie heeft meegegeten" }).blur();
  await expect(page.getByRole("button", { name: "Test Eter A verwijderen" })).toBeVisible();
  await page.getByRole("button", { name: "Meer Spareribs" }).click();
  await page.getByRole("button", { name: "Meer Spareribs" }).click();
  await page.getByRole("button", { name: /Klacht of Notitie toevoegen/ }).click();
  await page.getByRole("textbox", { name: "Klacht 1" }).fill("E2E testklacht");
  await geenHorizontaalScrollen(page);

  // Wegklikken met niet-opgeslagen werk: eerst een vraag, en bij "nee" blijft alles staan.
  page.once("dialog", (d) => d.dismiss());
  await kolom(page).getByRole("link", { name: "Registratiegeschiedenis" }).click();
  await expect(page.getByRole("textbox", { name: "Klacht 1" })).toHaveValue("E2E testklacht");

  // Tussentijds bewaren; na herladen staat alles er nog.
  await page.getByRole("button", { name: "Opslaan als concept" }).click();
  await expect(page.getByText(/Concept bewaard om/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Test Bezorger A verwijderen" })).toBeVisible();
  await expect(page.getByLabel("Tot, Test Bezorger A")).toHaveValue("19:30");
  await expect(page.getByRole("group", { name: "Spareribs" }).locator("output")).toHaveText("2");

  // Afronden (met bevestiging in de pagina).
  await page.getByRole("button", { name: "Afronden", exact: true }).click();
  await page.getByRole("button", { name: "Ja, afronden" }).click();
  await expect(page.getByText("Registratie afgerond en opgeslagen.")).toBeVisible();
  await expect(page.getByTestId("registratie-weergave")).toContainText("Test Bezorger A (17:00-19:30), Test Bezorger B (vanaf 19:30)");
  await expect(page.getByTestId("registratie-weergave")).toContainText("E2E testklacht");

  // Corrigeren: reden verplicht, origineel zichtbaar in de geschiedenis.
  await page.getByRole("link", { name: "Corrigeer" }).click();
  await page.getByRole("button", { name: "Meer Spareribs" }).click();
  await page.getByLabel(/Reden van de correctie/).fill("Eén sparerib vergeten");
  await page.getByRole("button", { name: "Correctie opslaan" }).click();
  const geschiedenis = page.getByRole("region", { name: "Geschiedenis" });
  await expect(geschiedenis).toContainText("Eén sparerib vergeten");
  await expect(geschiedenis.locator("del")).toContainText("Spareribs 2");
  await expect(geschiedenis.locator("ins")).toContainText("Spareribs 3");

  // Terugvinden in de lijst, met label "Gecorrigeerd".
  await page.goto(`${overzicht}?geschiedenis=open`);
  await expect(page.getByRole("link", { name: /Test Manager HEI.*Gecorrigeerd/ }).first()).toBeVisible();
  await logUit(page);
});

test("B: beheerder kiest de vestiging en rondt een kastelling af", async ({ page }, info) => {
  await logIn(page, "beheerder");
  await tegel(page, /Registraties/).click();
  await page.getByRole("navigation", { name: "Vestiging" }).getByRole("link", { name: "Heiloo" }).click();
  await expect(page).toHaveURL(/\/registraties\/hei\/[0-9a-f-]{36}$/);
  const logboek = kolom(page).getByRole("button", { name: "FOH-logboek" });
  await kolom(page).getByRole("button", { name: "Kastelling" }).click();
  await expect(logboek).toHaveAttribute("aria-expanded", "false");
  await kolom(page).getByRole("link", { name: "Nieuwe registratie" }).click();
  await expect(page).toHaveURL(/\/invullen$/);
  await page.goto(`${page.url()}?datum=${datum(info)}`);

  await page.getByRole("textbox", { name: "Naam (verplicht)", exact: true }).fill("Test Leidinggevende");
  await page.getByLabel("Aantal 50 euro").fill("2");
  await page.getByLabel("Aantal 5 cent").fill("3");
  await page.getByLabel(/contante omzet/).fill("200,00");
  await page.getByLabel(/Pay\.nl/).fill("10");
  // Totaal = 200 − (10 + 0 + 100,15) = 89,85 → positief: melding, geen fooi.
  await expect(page.getByRole("status").filter({ hasText: "Tel de kas nog een keer na" })).toBeVisible();
  await page.getByLabel(/contante omzet/).fill("50,00");
  await expect(page.locator("output[aria-label='Fooi']")).toHaveText("€ 60,15");
  await geenHorizontaalScrollen(page);

  await page.getByRole("button", { name: "Afronden", exact: true }).click();
  await page.getByRole("button", { name: "Ja, afronden" }).click();
  await expect(page.getByText("Registratie afgerond en opgeslagen.")).toBeVisible();
  await expect(page.getByTestId("registratie-weergave")).toContainText("€ 60,15");
  await logUit(page);
});

test("C: manager past het eigen formulier aan; andere vestiging is niet bereikbaar", async ({ page }, info) => {
  const auto = `E2E Auto ${info.project.name}`;
  await logIn(page, "managerHhw");
  await page.goto("/registraties/hhw");
  await page.getByRole("banner").getByRole("link", { name: "Beheer" }).click();
  await expect(page.getByRole("heading", { name: "Formulieren" })).toBeVisible();
  // Alleen formulieren van de eigen vestiging.
  await expect(page.getByRole("link", { name: /Heiloo/ })).toHaveCount(0);
  await page.getByRole("link", { name: /FOH-logboek/ }).click();
  await expect(page).toHaveURL(/\/beheer\/registraties\/[0-9a-f-]{36}$/);
  // Lijst leegmaken, een voertuig toevoegen en de naam op zijn plek aanpassen.
  const voertuigen = page.getByRole("group", { name: "Voertuigen", exact: true });
  await expect(voertuigen.getByRole("textbox", { name: "Voertuigen" })).toBeEnabled();
  const weg = voertuigen.getByRole("button", { name: / verwijderen$/ });
  for (let n = await weg.count(); n > 0; n--) await weg.first().click();
  await voertuigen.getByRole("textbox", { name: "Voertuigen" }).fill("E2E Auto nieuw");
  await voertuigen.getByRole("button", { name: "Voertuig toevoegen" }).click();
  await voertuigen.getByRole("textbox", { name: "Voertuig 1" }).fill(auto);
  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await page.getByRole("button", { name: "Ja, publiceren" }).click();
  const melding = page.getByText(/Versie \d+ is gepubliceerd/);
  await expect(melding).toBeVisible();
  // Wacht tot de pagina na het publiceren is ververst (de nieuwe versie staat dan als "in gebruik").
  const versie = (await melding.textContent())?.match(/Versie (\d+)/)?.[1];
  await expect(page.getByText(`Versie ${versie} is in gebruik`)).toBeVisible();

  await page.goto("/registraties/hhw");
  await expect(page).toHaveURL(/\/registraties\/hhw\/[0-9a-f-]{36}$/);
  await page.goto(`${page.url()}/invullen?datum=${datum(info)}`);
  await expect(page.getByRole("textbox", { name: `Bestuurder ${auto}` })).toBeVisible();

  // Heiloo: niet te openen, ook niet via de URL.
  await page.goto("/registraties/hei");
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  await page.goto("/registraties");
  await expect(page).toHaveURL(/\/registraties\/hhw(\/|$)/);
  await logUit(page);
});
