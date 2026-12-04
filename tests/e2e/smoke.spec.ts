/** Rooktest op desktop, tablet (1024×768) en iPad (WebKit). */
import { expect, logIn, test } from "./fixtures";

test("inlogscherm: logo, labels en grote knoppen", async ({ page }) => {
  await page.goto("/inloggen");
  await expect(page.getByRole("img", { name: "OS Steakhouse" })).toBeVisible();
  await expect(page.getByLabel("Naam")).toBeVisible();
  const knop = page.getByRole("button", { name: "Inloggen", exact: true });
  const vak = await knop.boundingBox();
  expect(vak!.height).toBeGreaterThanOrEqual(48);
  expect((await page.getByLabel("Naam").boundingBox())!.height).toBeGreaterThanOrEqual(48);
});

test("startscherm en handboek zonder horizontaal scrollen", async ({ page }) => {
  const breedte = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await logIn(page, "beheerder");
  await expect(page.getByTestId("tegel").first()).toBeVisible();
  expect(await breedte()).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: /Handboek/ }).click();
  await page.getByRole("link", { name: /Testhoofdstuk/ }).click();
  await expect(page.getByRole("heading", { name: "Nieuwe pagina" })).toBeVisible();
  expect(await breedte()).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: /Testpagina HHW/ }).click();
  await expect(page.getByRole("img", { name: "Testafbeelding HHW" })).toBeVisible();
  expect(await breedte()).toBeLessThanOrEqual(0);
});

test("beveiligingsheaders aanwezig", async ({ request }) => {
  const res = await request.get("/inloggen");
  const h = res.headers();
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-powered-by"]).toBeUndefined();
});
