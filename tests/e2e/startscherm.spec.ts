/** Startscherm (SPEC §10.4, docs/ontwerp/startpagina-voorstel.html): kaarten per rol, tandwiel, snelkoppeling. */
import { expect, logIn, test, zijbalk } from "./fixtures";

const kaartTitels = (page: import("@playwright/test").Page) =>
  page.getByTestId("tegel").getByRole("heading").allTextContents();

test("beheerder ziet de vier hoofdonderdelen en geen Beheer-kaart", async ({ page }) => {
  await logIn(page, "beheerder");
  expect(await kaartTitels(page)).toEqual([
    "Handboek",
    "Taken & checklists",
    "Registraties",
    "Financieel dashboard",
  ]);
});

test("manager ziet geen Financieel dashboard", async ({ page }) => {
  await logIn(page, "managerHhw");
  expect(await kaartTitels(page)).toEqual(["Handboek", "Taken & checklists", "Registraties"]);
});

test("onderdelen die nog niet bestaan zijn niet klikbaar en tonen 'Binnenkort'", async ({ page }) => {
  await logIn(page, "beheerder");
  for (const titel of ["Taken & checklists", "Financieel dashboard"]) {
    const k = page.getByTestId("tegel").filter({ has: page.getByRole("heading", { name: titel }) });
    await expect(k).toHaveAttribute("aria-disabled", "true");
    await expect(k).not.toHaveAttribute("href");
    await expect(k).toContainText("Binnenkort");
  }
  await expect(
    page.getByTestId("tegel").filter({ has: page.getByRole("heading", { name: "Registraties" }) }),
  ).toHaveAttribute("href", "/registraties");
});

test("Nostradamus staat als snelkoppeling onder de kaarten, niet als kaart", async ({ page }) => {
  await logIn(page, "managerHei");
  const snel = page.getByRole("navigation", { name: "Snelkoppelingen" }).getByTestId("snelkoppeling");
  await expect(snel).toContainText("Nostradamus");
  const kaarten = (await page.getByRole("navigation", { name: "Onderdelen" }).boundingBox())!;
  expect((await snel.boundingBox())!.y).toBeGreaterThan(kaarten.y + kaarten.height);
});

test("beheerder: tandwiel rechtsboven opent Beheer met alle onderdelen", async ({ page }) => {
  await logIn(page, "beheerder");
  const tandwiel = page.getByRole("banner").getByRole("link", { name: "Beheer" });
  const account = page.getByRole("button", { name: "Account" });
  expect((await tandwiel.boundingBox())!.x).toBeLessThan((await account.boundingBox())!.x);
  await tandwiel.click();
  await expect(page.getByRole("heading", { name: "Beheer", level: 1 })).toBeVisible();
  const lijst = page.getByRole("list", { name: "Beheeronderdelen" });
  await expect(lijst.getByRole("link")).toHaveCount(3);
  await lijst.getByRole("link", { name: /Hoofdstukken/ }).click();
  await expect(page.getByRole("heading", { name: "Hoofdstukken", level: 1 })).toBeVisible();
});

test("manager: tandwiel opent Beheer met alleen formulieren van de eigen vestiging", async ({ page }) => {
  await logIn(page, "managerHhw");
  await page.getByRole("banner").getByRole("link", { name: "Beheer" }).click();
  const lijst = page.getByRole("list", { name: "Beheeronderdelen" });
  await expect(lijst.getByRole("link")).toHaveCount(1);
  await expect(lijst.getByRole("link", { name: /Formulieren/ })).toBeVisible();
  // Mag niet: beheerdersschermen blijven dicht, ook via de URL.
  await page.goto("/handboek/hoofdstukken");
  await expect(page.getByRole("heading", { name: "Hoofdstukken", level: 1 })).toHaveCount(0);
});

test("Handboek-kaart opent het handboek; logo in de zijbalk gaat terug naar start", async ({ page }) => {
  await logIn(page, "managerHei");
  await page.getByRole("link", { name: /Handboek/ }).click();
  await expect(page.getByRole("heading", { name: "Handboek", level: 1 })).toBeVisible();
  await zijbalk(page).getByRole("link", { name: "Naar het startscherm" }).click();
  await expect(page.getByRole("heading", { name: /^Welkom/ })).toBeAttached();
  await expect(page.getByTestId("tegel").first()).toBeVisible();
});

test("kaarten staan horizontaal en verticaal in het midden; beheerder 2×2", async ({ page }) => {
  await logIn(page, "beheerder");
  const vak = (await page.getByTestId("startvak").boundingBox())!;
  const scherm = page.viewportSize()!;
  expect(Math.abs(vak.x + vak.width / 2 - scherm.width / 2)).toBeLessThanOrEqual(2);
  expect(Math.abs(vak.y + vak.height / 2 - scherm.height / 2)).toBeLessThanOrEqual(2);
  const [a, b, c] = await Promise.all(
    [0, 1, 2].map(async (i) => (await page.getByTestId("tegel").nth(i).boundingBox())!),
  );
  expect(a!.y).toBe(b!.y);
  expect(c!.y).toBeGreaterThan(a!.y);
});

test("manager: drie kaarten naast elkaar", async ({ page }) => {
  await logIn(page, "managerHhw");
  const ys = await Promise.all(
    (await page.getByTestId("tegel").all()).map(async (k) => (await k.boundingBox())!.y),
  );
  expect(new Set(ys).size).toBe(1);
});

test("kaarten zijn groot genoeg voor tablet (≥ 48 px)", async ({ page }) => {
  await logIn(page, "managerHhw");
  for (const vak of await page.getByTestId("tegel").all()) {
    expect((await vak.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  }
});
