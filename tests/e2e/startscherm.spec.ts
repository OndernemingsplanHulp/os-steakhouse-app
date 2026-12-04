/** Startscherm (SPEC §10.4): tegels per rol; niet-gebouwde onderdelen als "binnenkort". */
import { expect, logIn, test } from "./fixtures";

const tegelTitels = (page: import("@playwright/test").Page) =>
  page.getByTestId("tegel").getByRole("heading").allTextContents();

test("beheerder ziet alle tegels, inclusief Dashboard en Beheer", async ({ page }) => {
  await logIn(page, "beheerder");
  expect(await tegelTitels(page)).toEqual([
    "Handboek",
    "Registraties",
    "Dashboard",
    "Beheer",
    "Nostradamus",
  ]);
});

test("manager ziet geen Dashboard en geen Beheer", async ({ page }) => {
  await logIn(page, "managerHhw");
  expect(await tegelTitels(page)).toEqual(["Handboek", "Registraties", "Nostradamus"]);
});

test("onderdelen die nog niet bestaan zijn niet klikbaar en tonen 'Binnenkort'", async ({ page }) => {
  await logIn(page, "beheerder");
  for (const titel of ["Registraties", "Dashboard", "Beheer", "Nostradamus"]) {
    const tegel = page.getByTestId("tegel").filter({ has: page.getByRole("heading", { name: titel }) });
    await expect(tegel).toHaveAttribute("aria-disabled", "true");
    await expect(tegel.getByText("Binnenkort")).toBeVisible();
  }
});

test("Handboek-tegel opent het handboek; logo gaat terug naar start", async ({ page }) => {
  await logIn(page, "managerHei");
  await page.getByRole("link", { name: /Handboek/ }).click();
  await expect(page.getByRole("heading", { name: "Handboek" })).toBeVisible();
  await page.getByRole("link", { name: "Naar het startscherm" }).click();
  await expect(page.getByRole("heading", { name: /^Welkom/ })).toBeVisible();
});

test("tegels zijn groot genoeg voor tablet (≥ 48 px)", async ({ page }) => {
  await logIn(page, "managerHhw");
  for (const vak of await page.getByTestId("tegel").all()) {
    expect((await vak.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  }
});
