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
const kolom = (page: Page) => page.getByRole("complementary", { name: "Lijsten" });

test("A: manager vinkt af, bestelt en rondt af", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Eén keer per dag: de gedeelde testdatabase heeft maar één 'vandaag'.");
  await logIn(page, "managerHei");
  await tegel(page, /Taken & checklists/).click();
  // Eén vestiging: geen vestigingskeuze, direct de eerste lijst van vandaag.
  await expect(page).toHaveURL(/\/taken\/hei\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("group", { name: "Dag" })).toContainText("Vandaag");
  await expect(page.getByRole("navigation", { name: "Vestiging" })).toHaveCount(0);

  await kolom(page).getByRole("link", { name: /Test openlijst/ }).click();
  await expect(page.getByRole("heading", { name: "Test openlijst" })).toBeVisible();
  await page.getByRole("checkbox", { name: /Test taak licht/ }).click();
  await expect(page.getByText(/Automatisch bewaard om/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Test taak licht/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("1 van 3 klaar", { exact: false })).toBeVisible();
  await expect(kolom(page).getByRole("link", { name: /Test openlijst/ })).toContainText("1 van 3");

  await page.getByRole("button", { name: "Afronden…" }).click();
  const paneel = page.getByRole("dialog");
  await expect(paneel).toContainText("Afronden met 2 open regels?");
  await expect(paneel).toContainText("Test taak muziek");
  await paneel.getByLabel("Toelichting (optioneel)").fill("Test toelichting");
  await paneel.getByRole("button", { name: "Ja, afronden" }).click();
  await expect(paneel).toHaveCount(0);
  await expect(kolom(page).getByRole("link", { name: /Test openlijst/ })).toContainText("Klaar");
  await expect(page.getByRole("button", { name: "Afronden…" })).toHaveCount(0);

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
  await expect(page.getByRole("button", { name: "Kopieer lijst Test leverancier A" })).toBeEnabled();
  await expect(page.getByText(/Automatisch bewaard om/)).toBeVisible();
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
  await page.getByRole("link", { name: "Heiloo", exact: true }).click();
  await expect(page.getByRole("link", { name: "Heiloo", exact: true })).toHaveAttribute("aria-current", "page");
  const oog = page.getByRole("button", { name: /^Test sluitlijst: zichtbaar/ });
  await oog.click();
  await expect(page.getByText('"Test sluitlijst" is verborgen voor managers.')).toBeVisible();
  await expect(page.getByRole("button", { name: /^Test sluitlijst: verborgen/ })).toBeVisible();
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
  await page.getByRole("button", { name: /^Test sluitlijst: verborgen/ }).click();
  await expect(page.getByRole("button", { name: /^Test sluitlijst: zichtbaar/ })).toBeVisible();
  await page.goto("/taken/hei?afd=foh");
  await expect(kolom(page).getByRole("link", { name: /Test sluitlijst/ })).toBeVisible();
});

test("E: Beheer opent met het gevraagde filter; een nieuwe lijst staat op de gekozen vestiging", async ({ page }) => {
  await logIn(page, "beheerder");
  await page.goto("/beheer/taken?vestiging=hei&toon=verborgen");
  await expect(page.getByRole("button", { name: /^Verborgen \d/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Vestiging", { exact: true }).locator("option:checked")).toHaveText("Heiloo");
  // Onbekend filter: gewoon alles.
  await page.goto("/beheer/taken?vestiging=hei&toon=onzin");
  await expect(page.getByRole("button", { name: /^Alle \d/ })).toHaveAttribute("aria-pressed", "true");
  // Concepten zijn een bewuste keuze en staan niet als waarschuwing op Beheer.
  await page.goto("/beheer");
  await expect(page.getByRole("list", { name: "Beheeronderdelen" })).toBeVisible();
  await expect(page.getByText(/op publiceren/)).toHaveCount(0);
});

test("D: werkdocument zonder afvinken: geen vinkjes of Afronden", async ({ page }) => {
  await logIn(page, "managerHhw");
  await page.goto("/taken/hhw?afd=foh");
  await kolom(page).getByRole("link", { name: /Test sluitlijst/ }).click();
  await expect(page.getByText(/Werkdocument/)).toBeVisible();
  await expect(page.getByText("Test taak deur")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Afronden…" })).toHaveCount(0);
  await expect(page.getByRole("switch", { name: "Afvinken" })).toHaveAttribute("aria-checked", "false");
});
