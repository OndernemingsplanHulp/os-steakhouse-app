/**
 * M3-gebruikersstromen Taken & checklists (SPEC §10.5, ontwerp v3):
 * A. manager vinkt af (automatisch bewaard), vult een bestelling in en rondt af met open regels;
 * B. manager HHW komt niet bij de lijsten van HEI (ook niet via een directe url);
 * C. verbergen in Beheer (SPEC §13.28); D. een lijst met afvinken uit is een werkdocument.
 * Alleen vandaag is in te vullen; A draait daarom alleen op desktop (gedeelde testdatabase).
 */
import type { Page } from "@playwright/test";
import { expect, logIn, logUit, tegel, test } from "./fixtures";

/** De linkerkolom met de lijsten van de dag. */
const kolom = (page: Page) => page.getByRole("complementary", { name: "Takenlijsten" });

test("A: manager vinkt af, bestelt en rondt af", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Eén keer per dag: de gedeelde testdatabase heeft maar één 'vandaag'.");
  await logIn(page, "managerHei");
  await tegel(page, /Taken & checklists/).click();
  // Eén vestiging: geen vestigingskeuze, direct de eerste lijst van vandaag.
  await expect(page).toHaveURL(/\/taken\/hei\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("group", { name: "Dag kiezen" })).toContainText("Vandaag");
  await expect(page.getByRole("navigation", { name: "Vestiging" })).toHaveCount(0);

  await kolom(page).getByRole("link", { name: /Test openlijst/ }).click();
  await expect(page.getByRole("heading", { name: "Test openlijst" })).toBeVisible();
  await page.getByRole("checkbox", { name: /Test taak licht/ }).click();
  await expect(page.getByText(/Automatisch bewaard om/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Test taak licht/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("1 van 3 klaar", { exact: false })).toBeVisible();
  await expect(kolom(page).getByRole("link", { name: /Test openlijst/ })).toContainText("1 van 3");

  await page.getByRole("button", { name: "Afronden", exact: true }).click();
  const paneel = page.getByRole("dialog");
  await expect(paneel).toContainText("Afronden met 2 open regels?");
  await expect(paneel).toContainText("Test taak muziek");
  await paneel.getByLabel("Toelichting (optioneel)").fill("Test toelichting");
  await paneel.getByRole("button", { name: "Ja, afronden" }).click();
  await expect(paneel).toHaveCount(0);
  await expect(kolom(page).getByRole("link", { name: /Test openlijst/ })).toContainText("Afgerond");
  await expect(page.getByRole("button", { name: "Afronden", exact: true })).toHaveCount(0);

  // Bestellen: de samenvatting toont alleen wat je invult.
  // De andere afdeling openen sluit de vorige; nogmaals klikken sluit hem weer.
  const foh = kolom(page).getByRole("button", { name: "Front of house" });
  const keuken = kolom(page).getByRole("button", { name: "Keuken" });
  await keuken.click();
  await expect(keuken).toHaveAttribute("aria-expanded", "true");
  await expect(foh).toHaveAttribute("aria-expanded", "false");
  await keuken.click();
  await expect(keuken).toHaveAttribute("aria-expanded", "false");
  await keuken.click();
  await kolom(page).getByRole("link", { name: /Test bestellijst/ }).click();
  await expect(page.getByText(/Voor morgen/).first()).toBeVisible();
  await page.getByRole("textbox", { name: "Bestel Test product A" }).fill("2 dozen");
  await expect(page.getByRole("region", { name: /Te bestellen \(1\)/ })).toContainText("Test product A: 2 dozen");
  await expect(page.getByRole("region", { name: "Test leverancier B" })).toContainText("Test product B");
  await expect(page.getByRole("button", { name: "Bestelling Test leverancier A kopiëren" })).toBeEnabled();
  await expect(page.getByText(/Automatisch bewaard om/)).toBeVisible();
});

test("G: een andere dag is alleen te bekijken; Naar vandaag brengt je terug", async ({ page }) => {
  await logIn(page, "managerHei");
  await page.goto("/taken/hei?afd=foh");
  await kolom(page).getByRole("link", { name: /Test openlijst/ }).click();
  await expect(page.getByRole("heading", { name: "Test openlijst" })).toBeVisible();
  const balk = page.getByRole("group", { name: "Dag kiezen" });
  await expect(balk).toContainText("Vandaag, ");
  await expect(balk.getByRole("link", { name: "Naar vandaag" })).toHaveCount(0);
  for (const pijl of ["Vorige dag", "Volgende dag"]) {
    await balk.getByRole("link", { name: pijl }).click();
    await expect(page).toHaveURL(/\?datum=\d{4}-\d{2}-\d{2}$/);
    await expect(balk).toContainText("Je bekijkt een andere dag. Alleen vandaag kun je invullen.");
    await expect(page.getByRole("checkbox", { name: /Test taak licht/ })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Afronden", exact: true })).toHaveCount(0);
    await balk.getByRole("link", { name: "Naar vandaag" }).click();
    await expect(page).toHaveURL(/\/taken\/hei\/[0-9a-f-]{36}$/);
    await expect(balk).toContainText("Vandaag, ");
  }
});

test("B: manager HHW komt niet bij de lijsten van HEI", async ({ page }) => {
  await logIn(page, "beheerder");
  await page.goto("/taken/hei?afd=foh");
  const href = await kolom(page).getByRole("link", { name: /Test openlijst/ }).getAttribute("href");
  expect(href).toMatch(/^\/taken\/hei\/[0-9a-f-]{36}$/);
  await logUit(page);

  await logIn(page, "managerHhw");
  for (const url of ["/taken/hei", href!, href!.replace("/hei/", "/hhw/"), `${href!}/print`]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  }
  await page.goto("/taken");
  await expect(page).toHaveURL(/\/taken\/hhw(\/[0-9a-f-]{36})?$/);
});

test("C: beheerder verbergt een lijst; de manager ziet hem niet meer, ook niet via de url", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Wijzigt gedeelde testgegevens; één keer is genoeg.");
  await logIn(page, "beheerder");
  await page.goto("/beheer");
  await page.getByRole("link", { name: /Taken & checklists/ }).click();
  await expect(page).toHaveURL(/\/beheer\/taken/);
  // Vestigingen zijn uitklapbaar en standaard dicht.
  const heiloo = page.getByRole("main").getByRole("button", { name: /^Heiloo/ });
  await expect(heiloo).toHaveAttribute("aria-expanded", "false");
  await heiloo.click();
  await expect(heiloo).toHaveAttribute("aria-expanded", "true");
  const schakelaar = page.getByRole("switch", { name: "Test sluitlijst zichtbaar" });
  await schakelaar.click();
  await expect(page.getByText('"Test sluitlijst" is verborgen voor managers.')).toBeVisible();
  await expect(schakelaar).not.toBeChecked();
  // Beheerder ziet hem nog, met het label Verborgen.
  await page.goto("/taken/hei?afd=foh");
  const link = kolom(page).getByRole("link", { name: /Test sluitlijst/ });
  await expect(link).toContainText("Verborgen");
  const href = await link.getAttribute("href");
  await logUit(page);

  await logIn(page, "managerHei");
  await page.goto("/taken/hei?afd=foh");
  await expect(kolom(page).getByRole("link", { name: /Test openlijst/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Test sluitlijst/ })).toHaveCount(0);
  for (const url of [href!, `${href!}/print`]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  }
  // De manager zet hem in Beheer weer zichtbaar (eigen vestiging).
  await page.goto("/beheer/taken");
  await schakelaar.click();
  await expect(schakelaar).toBeChecked();
  await page.goto("/taken/hei?afd=foh");
  await expect(kolom(page).getByRole("link", { name: /Test sluitlijst/ })).toBeVisible();
});

test("E: Beheer opent met het gevraagde filter; een nieuwe lijst staat op de gekozen vestiging", async ({ page }) => {
  await logIn(page, "beheerder");
  await page.goto("/beheer/taken?vestiging=hei&toon=verborgen");
  await expect(page.getByRole("combobox", { name: "Tonen" })).toHaveValue("verborgen");
  await page.getByRole("link", { name: "Nieuwe takenlijst" }).click();
  await expect(page.getByLabel("Vestiging", { exact: true }).locator("option:checked")).toHaveText("Heiloo");
  // Onbekend filter: gewoon alles.
  await page.goto("/beheer/taken?vestiging=hei&toon=onzin");
  await expect(page.getByRole("combobox", { name: "Tonen" })).toHaveValue("alle");
  // Concepten zijn een bewuste keuze en staan niet als waarschuwing op Beheer.
  await page.goto("/beheer");
  await expect(page.getByRole("heading", { name: "Beheer", level: 1 })).toBeVisible();
  await expect(page.getByText(/op publiceren/)).toHaveCount(0);
});

test("F: takenlijst in Beheer: volgorde wijzigen, en publiceren vraagt eerst (er wordt niets gepubliceerd)", async ({ page }) => {
  await logIn(page, "beheerder");
  await page.goto("/beheer/taken?vestiging=hei");
  await page.getByRole("link", { name: /Test sluitlijst/ }).click();
  await expect(page.getByRole("heading", { name: "Test sluitlijst", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Publiceren", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Volgorde wijzigen" }).click();
  const regels = page.getByRole("region", { name: "Volgorde Regels" }).getByRole("listitem");
  await expect(regels).toHaveText(["Test taak deur", "Test taak licht uit"]);
  await page.getByRole("button", { name: "Test taak deur omlaag" }).click();
  await expect(regels).toHaveText(["Test taak licht uit", "Test taak deur"]);
  // Slepen aan de greep zet hem terug.
  const greep = (await regels.nth(1).getByTitle("Slepen").boundingBox())!;
  const boven = (await regels.first().boundingBox())!;
  await page.mouse.move(greep.x + greep.width / 2, greep.y + greep.height / 2);
  await page.mouse.down();
  await page.mouse.move(greep.x + greep.width / 2, boven.y + 4, { steps: 5 });
  await page.mouse.up();
  await expect(regels).toHaveText(["Test taak deur", "Test taak licht uit"]);
  await page.getByRole("button", { name: "Klaar", exact: true }).click();

  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await expect(page.getByText("Weet je zeker dat je dit wilt publiceren? Het is meteen zichtbaar voor managers.")).toBeVisible();
  await page.getByRole("button", { name: "Annuleren" }).click();
  await expect(page.getByText(/Versie \d+ gepubliceerd\./)).toHaveCount(0);
  // Wat niet compleet is wordt eerst aangewezen, zonder vraag.
  await page.getByRole("button", { name: "Instellingen wijzigen" }).click();
  await page.getByLabel("Naam", { exact: true }).fill("");
  await page.getByRole("button", { name: "Publiceren", exact: true }).click();
  await expect(page.getByText("Geef de takenlijst een naam.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ja, publiceren" })).toHaveCount(0);
});

test("D: werkdocument zonder afvinken: geen vinkjes of Afronden", async ({ page }) => {
  await logIn(page, "managerHhw");
  await page.goto("/taken/hhw?afd=foh");
  await kolom(page).getByRole("link", { name: /Test sluitlijst/ }).click();
  await expect(page.getByText(/Werkdocument/)).toBeVisible();
  await expect(page.getByText("Test taak deur")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Afronden", exact: true })).toHaveCount(0);
  // Afvinken aan- of uitzetten kan alleen in Beheer.
  await expect(page.getByRole("switch")).toHaveCount(0);
});

test("G: Beheer is herkenbaar en je gaat heen en weer naar dezelfde takenlijst", async ({ page }) => {
  const balk = page.getByRole("banner");
  const sluiten = balk.getByRole("link", { name: "Beheer sluiten" });
  await logIn(page, "beheerder");
  await page.goto("/taken/hei?afd=foh");
  const lijst = kolom(page).getByRole("link", { name: /Test openlijst/ });
  const href = (await lijst.getAttribute("href"))!;
  await page.goto(href);
  await expect(sluiten).toHaveCount(0);
  await balk.getByRole("link", { name: "Beheer", exact: true }).click();
  // Meteen deze lijst, met de bovenbalk van Beheer: het woord Beheer in plaats van het logo.
  await expect(page).toHaveURL(new RegExp(`/beheer/taken/${href.split("/").at(-1)}`));
  await expect(page).toHaveTitle("Beheer – Taken & checklists");
  await expect(balk.getByRole("link", { name: "Beheer", exact: true })).toHaveAttribute("href", "/beheer");
  await expect(balk.getByRole("link", { name: "Naar het startscherm" })).toHaveCount(0);
  const beheerUrl = page.url();
  await sluiten.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  // De lijst met takenlijsten: zelfde vestiging. Wat geen plek in de app heeft, gaat naar het startscherm.
  await page.goto("/beheer/taken?vestiging=hei");
  await expect(sluiten).toHaveAttribute("href", "/taken/hei");
  await page.goto("/beheer/gebruikers");
  await expect(sluiten).toHaveAttribute("href", "/");
  await logUit(page);

  // Mag niet: de manager van een andere vestiging opent deze lijst niet en krijgt er ook geen link naartoe.
  await logIn(page, "managerHhw");
  await page.goto(beheerUrl);
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  await expect(sluiten).toHaveAttribute("href", "/");
  await page.goto("/beheer/taken?vestiging=hei");
  await expect(sluiten).toHaveAttribute("href", "/taken");
  await expect(page.locator('a[href*="/hei"]')).toHaveCount(0);
});
