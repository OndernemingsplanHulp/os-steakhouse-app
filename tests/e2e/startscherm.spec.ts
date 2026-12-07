/** Startscherm (SPEC §10.4, ontwerp A): tegels met icoon + titel per rol; niet-gebouwde onderdelen gedimd. */
import { expect, logIn, test, zijbalk } from "./fixtures";

const tegelTitels = (page: import("@playwright/test").Page) =>
  page.getByTestId("tegel").getByRole("heading").allTextContents();

test("beheerder ziet Handboek, Registraties, Beheer en Nostradamus", async ({ page }) => {
  await logIn(page, "beheerder");
  expect(await tegelTitels(page)).toEqual(["Handboek", "Registraties", "Beheer", "Nostradamus"]);
});

test("manager ziet geen Beheer", async ({ page }) => {
  await logIn(page, "managerHhw");
  expect(await tegelTitels(page)).toEqual(["Handboek", "Registraties", "Nostradamus"]);
});

test("onderdelen die nog niet bestaan zijn niet klikbaar", async ({ page }) => {
  await logIn(page, "beheerder");
  for (const titel of ["Registraties", "Beheer", "Nostradamus"]) {
    const t = page.getByTestId("tegel").filter({ has: page.getByRole("heading", { name: titel }) });
    await expect(t).toHaveAttribute("aria-disabled", "true");
    await expect(t).not.toHaveAttribute("href");
  }
});

test("Handboek-tegel opent het handboek; logo in de zijbalk gaat terug naar start", async ({
  page,
}) => {
  await logIn(page, "managerHei");
  await page.getByRole("link", { name: /Handboek/ }).click();
  await expect(page.getByRole("heading", { name: "Handboek", level: 1 })).toBeVisible();
  await zijbalk(page).getByRole("link", { name: "Naar het startscherm" }).click();
  await expect(page.getByRole("heading", { name: /^Welkom/ })).toBeAttached();
  await expect(page.getByTestId("tegel").first()).toBeVisible();
});

test("tegels zijn groot genoeg voor tablet (≥ 48 px)", async ({ page }) => {
  await logIn(page, "managerHhw");
  for (const vak of await page.getByTestId("tegel").all()) {
    expect((await vak.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  }
});
