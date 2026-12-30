/** Alleen op het telefoonproject: zijbalk schuift over de inhoud en sluit na het kiezen. */
import { expect, logIn, test, zijbalk } from "./fixtures";

test("handboek op de telefoon: zijbalk openen, pagina kiezen, zijbalk sluit", async ({ page }) => {
  await logIn(page, "managerHhw");
  await page.goto("/handboek");
  const knop = page.getByRole("button", { name: "Zijbalk tonen" });
  await expect(knop).toBeVisible();
  await expect(zijbalk(page).getByRole("searchbox")).not.toBeInViewport();

  // Een sectie openen houdt de zijbalk open, zodat je meteen een pagina kiest.
  await knop.click();
  const sectie = zijbalk(page).getByRole("button", { name: /Testhoofdstuk/ });
  await sectie.click();
  await sectie.click();
  await expect(sectie).toHaveAttribute("aria-expanded", "true");
  await zijbalk(page)
    .getByRole("link", { name: /Testpagina HHW/ })
    .click();

  await expect(page).toHaveURL(/\/handboek\/pagina\//);
  await expect(page.getByRole("heading", { level: 1, name: /Testpagina HHW/ })).toBeVisible();
  await expect(zijbalk(page).getByRole("searchbox")).not.toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("startscherm op de telefoon: 2×2, Beheer zichtbaar, alles in beeld zonder scrollen", async ({ page }) => {
  await logIn(page, "beheerder");
  await expect(page.getByRole("banner").getByRole("link", { name: "Beheer" })).toBeVisible();
  const vakken = await Promise.all(
    (await page.getByTestId("tegel").all()).map(async (k) => (await k.boundingBox())!),
  );
  expect(new Set(vakken.map((v) => v.x)).size).toBe(2);
  expect(new Set(vakken.map((v) => v.y)).size).toBe(2);
  await expect(page.getByTestId("inklokken")).toBeInViewport();
  await expect(page.getByTestId("tegel").last()).toBeInViewport({ ratio: 1 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});
