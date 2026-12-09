/**
 * M3-gebruikersstromen Taken & checklists (SPEC §10.5, ontwerp v3):
 * A. manager vinkt af (automatisch bewaard), vult een bestelling in en rondt af met open regels;
 * B. manager HHW komt niet bij de lijsten van HEI (ook niet via een directe url).
 * Alleen vandaag is in te vullen; A draait daarom alleen op desktop (gedeelde testdatabase).
 */
import { expect, logIn, logUit, tegel, test } from "./fixtures";

test("A: manager vinkt af, bestelt en rondt af", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Eén keer per dag: de gedeelde testdatabase heeft maar één 'vandaag'.");
  await logIn(page, "managerHei");
  await tegel(page, /Taken & checklists/).click();
  // Eén vestiging: direct het overzicht van vandaag.
  await expect(page).toHaveURL(/\/taken\/hei$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Vandaag");

  await page.getByRole("link", { name: /Test openlijst/ }).click();
  await expect(page.getByRole("heading", { name: "Test openlijst" })).toBeVisible();
  await page.getByRole("checkbox", { name: /Test taak licht/ }).click();
  await expect(page.getByText(/Automatisch bewaard om/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Test taak licht/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("1 van 3 klaar", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "Afronden…" }).click();
  const paneel = page.getByRole("dialog");
  await expect(paneel).toContainText("Afronden met 2 open regels?");
  await expect(paneel).toContainText("Test taak muziek");
  await paneel.getByLabel("Toelichting (optioneel)").fill("Test toelichting");
  await paneel.getByRole("button", { name: "Ja, afronden" }).click();
  await expect(page).toHaveURL(/\/taken\/hei\?afd=foh/);
  await expect(page.getByRole("region", { name: "Afgerond" })).toContainText("Test openlijst");

  // Bestellen: de samenvatting toont alleen wat je invult.
  await page.getByRole("link", { name: "Keuken" }).click();
  await page.getByRole("link", { name: /Test bestellijst/ }).click();
  await expect(page.getByText(/Voor morgen/).first()).toBeVisible();
  await page.getByRole("textbox", { name: "Bestel Test product A" }).fill("2 dozen");
  await expect(page.getByRole("region", { name: /Te bestellen \(1\)/ })).toContainText("Test product A: 2 dozen");
  await expect(page.getByText(/Automatisch bewaard om/)).toBeVisible();
});

test("B: manager HHW komt niet bij de lijsten van HEI", async ({ page }) => {
  await logIn(page, "beheerder");
  await page.goto("/taken/hei?afd=foh");
  const href = await page.getByRole("link", { name: /Test openlijst/ }).getAttribute("href");
  expect(href).toMatch(/^\/taken\/hei\/[0-9a-f-]{36}$/);
  await logUit(page);

  await logIn(page, "managerHhw");
  for (const url of ["/taken/hei", href!, href!.replace("/hei/", "/hhw/"), `${href!}/print`]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  }
  await page.goto("/taken");
  await expect(page).toHaveURL(/\/taken\/hhw$/);
});
