import { testGebruiker } from "../helpers/testdata";
import { totpCode } from "../helpers/totp";
import { expect, logIn, logUit, test, vulWachtwoordIn } from "./fixtures";
import { leesGegevens } from "./gegevens";

const ONJUIST = "Naam of wachtwoord onjuist.";

test("niet ingelogd → inlogscherm", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/inloggen$/);
});

test("fout wachtwoord en onbekende naam geven dezelfde generieke melding", async ({ page }) => {
  await vulWachtwoordIn(page, testGebruiker("managerHhw").naam, "Helemaal-fout-wachtwoord");
  await expect(page.locator("form").getByRole("alert")).toHaveText(ONJUIST);
  await vulWachtwoordIn(page, "Test Bestaat Niet", "Helemaal-fout-wachtwoord");
  await expect(page.locator("form").getByRole("alert")).toHaveText(ONJUIST);
});

test("naam is niet hoofdlettergevoelig en spaties worden opgeschoond", async ({ page }) => {
  await vulWachtwoordIn(page, "  test   MANAGER hhw ");
  await expect(page.getByRole("heading", { name: /^Goede(morgen|middag|navond)/ })).toBeVisible();
});

test("zonder TOTP-code geen toegang", async ({ page }) => {
  await vulWachtwoordIn(page, testGebruiker("tweestaps").naam);
  await expect(page).toHaveURL(/\/inloggen\/tweestaps$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/inloggen$/);
  const api = await page.request.get(`/api/handboek/bestanden/${leesGegevens().bijlagen.HHW}`);
  expect(api.status()).toBe(401);
});

test("foute TOTP-code wordt geweigerd, juiste code geeft toegang", async ({ page }) => {
  await vulWachtwoordIn(page, testGebruiker("tweestaps").naam);
  await page.getByLabel("Code uit je authenticator-app").fill("000000");
  await page.getByRole("button", { name: "Bevestigen" }).click();
  await expect(page.locator("form").getByRole("alert")).toBeVisible();
  await page.getByLabel("Code uit je authenticator-app").fill(totpCode(leesGegevens().totpGeheimen.tweestaps!));
  await page.getByRole("button", { name: "Bevestigen" }).click();
  await expect(page.getByRole("heading", { name: /^Goede(morgen|middag|navond)/ })).toBeVisible();
});

test("te veel pogingen vanaf één adres → tijdelijk geblokkeerd", async ({ page, baseURL }) => {
  for (let i = 0; i < 10; i++) {
    await page.request.post("/api/auth/sign-in/username", {
      data: { username: `test onbekend ${i}`, password: "Fout-wachtwoord-lang" },
      headers: { origin: baseURL! },
    });
  }
  await vulWachtwoordIn(page, testGebruiker("managerHhw").naam);
  await expect(page.locator("form").getByRole("alert")).toHaveText(/Te veel pogingen/);
  await expect(page).toHaveURL(/\/inloggen$/);
});

test("te veel foute TOTP-codes → account tijdelijk geblokkeerd, ook met juiste code", async ({ page }) => {
  const veld = page.getByLabel("Code uit je authenticator-app");
  const probeer = async (code: string) => {
    await veld.fill(code);
    const antwoord = page.waitForResponse((r) => r.url().endsWith("/api/auth/two-factor/verify-totp"));
    await page.getByRole("button", { name: "Bevestigen" }).click();
    return (await antwoord).status();
  };
  await vulWachtwoordIn(page, testGebruiker("slot").naam);
  await expect(page).toHaveURL(/\/inloggen\/tweestaps$/);
  for (let i = 0; i < 5; i++) expect(await probeer(String(111111 + i))).toBe(401);
  const juist = () => totpCode(leesGegevens().totpGeheimen.slot!);
  expect(await probeer(juist())).toBe(429);
  await expect(page.locator("form").getByRole("alert")).toHaveText(/Te veel foute codes/);

  // Blokkade geldt voor het account, niet alleen voor deze inlogpoging.
  await vulWachtwoordIn(page, testGebruiker("slot").naam);
  await expect(page).toHaveURL(/\/inloggen\/tweestaps$/);
  expect(await probeer(juist())).toBe(429);
  await page.goto("/");
  await expect(page).toHaveURL(/\/inloggen$/);
});

test("uitloggen beëindigt de sessie", async ({ page }) => {
  await logIn(page, "managerHei");
  await logUit(page);
  expect((await page.request.get(`/api/handboek/bestanden/${leesGegevens().bijlagen.HHW}`)).status()).toBe(401);
});
