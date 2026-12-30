/**
 * M3-gebruikersstromen registraties (desktop, tablet 1024×768 en iPad/WebKit):
 * A. manager vult het FOH-logboek in (concept → afronden) en corrigeert met reden;
 * B. beheerder kiest eerst de vestiging en rondt een kastelling af (berekening loopt mee);
 * C. manager past het formulier van de eigen vestiging aan; manager HHW komt niet bij HEI;
 * D. automatisch bewaren als concept, ook met twee schermen tegelijk;
 * E. de dagbalk: niet na vandaag, en van dag wisselen bewaart eerst.
 * Elk project gebruikt een eigen datum, zodat de gedeelde testdatabase niet botst.
 */
import type { Page, TestInfo } from "@playwright/test";
import { expect, logIn, logUit, tegel, test } from "./fixtures";

/** De linkerkolom met de formulieren. */
const kolom = (page: Page) => page.getByRole("complementary", { name: "Registraties" });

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

  // Meteen wegklikken en terug: er komt geen vraag en alles is vanzelf bewaard.
  const bewaard = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/registraties/") && r.ok());
  await kolom(page).getByRole("link", { name: "Registratiegeschiedenis" }).click();
  await bewaard;
  await expect(page).toHaveURL(/geschiedenis=open/);
  await page.goto(`${overzicht}/invullen?datum=${datum(info)}`);
  await expect(page.getByText(/Automatisch bewaard om/)).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Klacht 1" })).toHaveValue("E2E testklacht");
  await page.reload();
  await expect(page.getByRole("button", { name: "Test Bezorger A verwijderen" })).toBeVisible();
  await expect(page.getByLabel("Tot, Test Bezorger A")).toHaveValue("19:30");
  await expect(page.getByRole("group", { name: "Spareribs" }).locator("output")).toHaveText("2");

  // Afronden: hetzelfde paneel als bij een takenlijst.
  await page.getByRole("button", { name: "Afronden", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Registratie afronden?");
  await page.getByRole("dialog").getByRole("button", { name: "Annuleren" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Afronden", exact: true }).click();
  await page.getByRole("button", { name: "Ja, afronden" }).click();
  await expect(page.getByText("Registratie afgerond en bewaard.")).toBeVisible();
  await expect(page.getByTestId("registratie-weergave")).toContainText("Test Bezorger A (17:00-19:30), Test Bezorger B (vanaf 19:30)");
  await expect(page.getByTestId("registratie-weergave")).toContainText("E2E testklacht");
  const balk = page.getByRole("group", { name: "Dag kiezen" });
  await expect(balk).toContainText("Je bekijkt een eerdere dag.");
  await expect(balk.getByRole("link", { name: "Vorige dag" })).toBeVisible();

  // Corrigeren: reden verplicht, origineel zichtbaar in de geschiedenis. Geen andere dag kiezen.
  await page.getByRole("link", { name: "Corrigeren" }).click();
  await expect(balk).toContainText("Je corrigeert een eerdere dag.");
  await expect(balk.getByRole("link")).toHaveCount(0);
  await expect(balk.getByRole("button")).toHaveCount(0);
  await page.getByRole("button", { name: "Meer Spareribs" }).click();
  await page.getByLabel(/Reden van de correctie/).fill("Eén sparerib vergeten");
  await page.getByRole("button", { name: "Correctie bewaren" }).click();
  const geschiedenis = page.getByRole("region", { name: "Versies" });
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
  await expect(page.getByText("Registratie afgerond en bewaard.")).toBeVisible();
  await expect(page.getByTestId("registratie-weergave")).toContainText("€ 60,15");
  await logUit(page);
});

test("D: een registratie bewaart zichzelf; leeg openen maakt niets aan; twee schermen overschrijven elkaar niet", async ({ page, context }, info) => {
  await logIn(page, "managerHei");
  await page.goto("/registraties/hei");
  await expect(page).toHaveURL(/\/registraties\/hei\/[0-9a-f-]{36}$/);
  const url = `${page.url()}/invullen?datum=${datum(info, 10)}`;
  const naam = (p: Page) => p.getByRole("textbox", { name: "Naam (verplicht)", exact: true });
  const klaar = (p: Page) => expect(p.getByText(/Automatisch bewaard om/)).toBeVisible();

  // Leeg geopend, en iets getypt en weer gewist: nog steeds geen concept.
  await page.goto(url);
  await expect(page.getByText("Wat je invult, wordt automatisch bewaard")).toBeVisible();
  await naam(page).fill("Test");
  await naam(page).fill("");
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Nieuwe registratie");
  // Verplicht veld leeg: het paneel zegt wat er ontbreekt en afronden kan niet.
  await page.getByRole("button", { name: "Afronden", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Vul eerst in:");
  await expect(page.getByRole("button", { name: "Ja, afronden" })).toBeDisabled();
  await page.keyboard.press("Escape");

  // Tweede scherm, geopend voordat er iets bewaard is.
  const ander = await context.newPage();
  await ander.goto(url);
  await naam(page).fill("Test Leidinggevende");
  await klaar(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Registratie afmaken");
  // Een ander veld: samengevoegd. Hetzelfde veld: een vraag, en niets wordt stil overschreven.
  await ander.getByRole("button", { name: "Meer Spareribs" }).click();
  await klaar(ander);
  await expect(naam(ander)).toHaveValue("Test Leidinggevende");
  await naam(ander).fill("Test Ander");
  await klaar(ander);
  await naam(page).fill("Test Eerste");
  await expect(page.getByText(/heeft intussen ook gewijzigd: Naam/)).toBeVisible();
  await expect(naam(page)).toHaveValue("Test Eerste");
  await page.getByRole("button", { name: "Andere invoer overnemen" }).click();
  await expect(naam(page)).toHaveValue("Test Ander");
  await expect(page.getByRole("group", { name: "Spareribs" }).locator("output")).toHaveText("1");
  await ander.close();

  await page.getByRole("button", { name: "Concept weggooien" }).click();
  await page.getByRole("button", { name: "Ja, weggooien" }).click();
  await expect(page).toHaveURL(/\/registraties\/hei\/[0-9a-f-]{36}$/);
  await page.goto(url);
  await expect(naam(page)).toHaveValue("");
  await logUit(page);
});

test("E: dagbalk: niet na vandaag, en van dag wisselen bewaart eerst", async ({ page }, info) => {
  await logIn(page, "managerHei");
  await page.goto("/registraties/hei");
  await expect(page).toHaveURL(/\/registraties\/hei\/[0-9a-f-]{36}$/);
  const invullen = `${page.url()}/invullen`;
  const balk = page.getByRole("group", { name: "Dag kiezen" });
  const naam = page.getByRole("textbox", { name: "Naam (verplicht)", exact: true });

  // Een datum na vandaag in de url opent gewoon vandaag; verder kan niet.
  await page.goto(`${invullen}?datum=${datum(info, -30)}`);
  await expect(balk).toContainText("Vandaag, ");
  await expect(balk.getByRole("button", { name: "Volgende dag" })).toBeDisabled();
  await expect(balk.getByRole("button", { name: "Naar vandaag" })).toHaveCount(0);

  // Meteen na het typen van dag wisselen: de invoer is bewaard en komt niet op de andere dag terecht.
  await page.goto(`${invullen}?datum=${datum(info, 20)}`);
  await expect(balk).toContainText("Je vult een eerdere dag in.");
  await naam.fill("Test Leidinggevende");
  await balk.getByRole("button", { name: "Vorige dag" }).click();
  await expect(page).toHaveURL(new RegExp(`datum=${datum(info, 21)}$`));
  await expect(naam).toHaveValue("");
  await balk.getByRole("button", { name: "Volgende dag" }).click();
  await expect(page).toHaveURL(new RegExp(`datum=${datum(info, 20)}$`));
  await expect(naam).toHaveValue("Test Leidinggevende");
  await page.getByRole("button", { name: "Concept weggooien" }).click();
  await page.getByRole("button", { name: "Ja, weggooien" }).click();
  await expect(page).toHaveURL(/\/registraties\/hei\/[0-9a-f-]{36}$/);

  await page.goto(`${invullen}?datum=${datum(info, 20)}`);
  await balk.getByRole("button", { name: "Naar vandaag" }).click();
  await expect(page).toHaveURL(/\/invullen$/);
  await expect(balk).toContainText("Vandaag, ");
  await logUit(page);
});

test("C: manager past het eigen formulier aan; andere vestiging is niet bereikbaar", async ({ page }, info) => {
  const auto = `E2E Auto ${info.project.name}`;
  await logIn(page, "managerHhw");
  await page.goto("/beheer/registraties");
  await expect(page.getByRole("heading", { name: "Registraties", level: 1 })).toBeVisible();
  // Alleen formulieren van de eigen vestiging.
  await expect(page.getByRole("link", { name: /Heiloo/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Heiloo/ })).toHaveCount(0);
  await page.getByRole("link", { name: /FOH-logboek/ }).click();
  await expect(page).toHaveURL(/\/beheer\/registraties\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("button", { name: "Publiceren", exact: true })).toHaveCount(0);
  // Het veld openen, lijst leegmaken, een voertuig toevoegen en de naam op zijn plek aanpassen.
  const veld = page.getByRole("button", { name: /Voertuigen met bestuurders/ });
  await expect(veld).toBeEnabled();
  await veld.click();
  const voertuigen = page.getByRole("group", { name: "Voertuigen", exact: true });
  await expect(voertuigen.getByRole("textbox", { name: "Voertuigen" })).toBeEnabled();
  const weg = voertuigen.getByRole("button", { name: / verwijderen$/ });
  for (let n = await weg.count(); n > 0; n--) await weg.first().click();
  await voertuigen.getByRole("textbox", { name: "Voertuigen" }).fill("E2E Auto nieuw");
  await voertuigen.getByRole("button", { name: "Voertuig toevoegen" }).click();
  await voertuigen.getByRole("textbox", { name: "Voertuig 1" }).fill(auto);
  // Een veld of sectie verwijderen vraagt eerst.
  await page.getByRole("button", { name: "Wie heeft welk voertuig gebruikt verwijderen" }).click();
  await expect(page.getByRole("group", { name: "Veld verwijderen?" }).getByRole("button", { name: "Ja, verwijderen" })).toBeVisible();
  await page.getByRole("button", { name: "Annuleren" }).click();
  await expect(voertuigen).toBeVisible();
  // Volgorde: de eerste sectie omlaag en weer omhoog.
  await page.getByRole("button", { name: "Volgorde wijzigen" }).click();
  const secties = page.getByRole("region", { name: "Volgorde Secties" }).getByRole("listitem");
  const eerste = (await secties.first().textContent())!;
  await secties.first().getByRole("button", { name: / omlaag$/ }).click();
  await expect(secties.nth(1)).toHaveText(eerste);
  await secties.nth(1).getByRole("button", { name: / omhoog$/ }).click();
  await expect(secties.first()).toHaveText(eerste);
  await page.getByRole("button", { name: "Klaar", exact: true }).click();
  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await expect(page.getByText("Weet je zeker dat je dit wilt publiceren? Het is meteen zichtbaar voor managers.")).toBeVisible();
  await page.getByRole("button", { name: "Ja, publiceren" }).click();
  const melding = page.getByText(/Versie \d+ is gepubliceerd/);
  await expect(melding).toBeVisible();
  // Wacht tot de pagina na het publiceren is ververst (de nieuwe versie staat dan onder de titel).
  const versie = (await melding.textContent())?.match(/Versie (\d+)/)?.[1];
  await expect(page.getByText(`Versie ${versie}, gepubliceerd`)).toBeVisible();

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
