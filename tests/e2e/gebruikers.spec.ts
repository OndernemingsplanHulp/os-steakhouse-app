import { expect, logIn, test, vulWachtwoordIn } from "./fixtures";

const WACHTWOORD = "Een-lange-testzin-1";

test("account: aanmaken → link → wachtwoord kiezen → inloggen → uitzetten", async ({ page, browser }, info) => {
  // Alle apparaten delen één testdatabase: per apparaat een eigen account.
  const NAAM = `Test Verse Manager ${info.project.name}`;
  const EMAIL = `vers.${info.project.name}@voorbeeld.invalid`;
  await logIn(page, "beheerder");
  await page.goto("/beheer");
  await page.getByRole("link", { name: /^Gebruikers/ }).click();
  await page.getByRole("button", { name: "Nieuwe gebruiker" }).click();
  await page.getByLabel("Voor- en achternaam").fill(NAAM);
  await page.getByLabel("E-mailadres").fill(EMAIL);
  await page.getByLabel("Vestiging", { exact: true }).selectOption({ label: "Heiloo" });
  await page.getByRole("button", { name: "Aanmaken" }).click();
  const link = await page.getByLabel("Persoonlijke link").inputValue();
  await page.getByRole("button", { name: "Klaar" }).click();
  const rij = page.getByRole("list", { name: "Gebruikers" }).getByRole("link", { name: new RegExp(NAAM) });
  // De groepen zijn ingeklapt; zoeken op naam klapt ze open.
  const zoek = () =>
    expect(async () => {
      await page.getByLabel("Zoek op naam").fill(NAAM);
      await expect(rij).toBeVisible({ timeout: 1000 });
    }).toPass();
  await zoek();
  await expect(rij).toContainText("Wacht op wachtwoord");

  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.250.0.1" } });
  const nieuw = await context.newPage();
  await nieuw.goto(link);
  // Te makkelijk: de melding vertelt wat je moet aanpassen.
  await nieuw.getByLabel("Nieuw wachtwoord").fill("Welkom2026!");
  await nieuw.getByLabel("Herhaal het wachtwoord").fill("Welkom2026!");
  await nieuw.getByRole("button", { name: "Wachtwoord instellen" }).click();
  await expect(nieuw.locator("form").getByRole("alert")).toContainText("Zet er een tweede, heel ander woord bij.");
  await nieuw.getByLabel("Nieuw wachtwoord").fill(WACHTWOORD);
  await nieuw.getByLabel("Herhaal het wachtwoord").fill("Iets-heel-anders-1");
  await nieuw.getByRole("button", { name: "Wachtwoord instellen" }).click();
  await expect(nieuw.locator("form").getByRole("alert")).toHaveText(/niet gelijk/);
  await nieuw.getByLabel("Herhaal het wachtwoord").fill(WACHTWOORD);
  await nieuw.getByRole("button", { name: "Wachtwoord instellen" }).click();
  await expect(nieuw.getByText("Je wachtwoord is ingesteld")).toBeVisible();
  await vulWachtwoordIn(nieuw, NAAM, WACHTWOORD);
  await expect(nieuw.getByRole("heading", { name: /^Goede(morgen|middag|navond)/ })).toBeVisible();
  // Manager: geen Gebruikers in Beheer, ook niet via het adres.
  await nieuw.goto("/beheer");
  await expect(nieuw.getByRole("link", { name: /^Gebruikers/ })).toHaveCount(0);
  await nieuw.goto("/beheer/gebruikers");
  await expect(nieuw.getByRole("button", { name: "Nieuwe gebruiker" })).toHaveCount(0);
  await expect(nieuw.getByText(EMAIL)).toHaveCount(0);

  await page.reload();
  await zoek();
  await rij.click();
  await page.getByRole("button", { name: "Gebruiker uitzetten" }).click();
  await page.getByRole("button", { name: "Ja, uitzetten" }).click();
  await expect(page.getByText("Deze gebruiker staat uit.")).toBeVisible();
  await nieuw.goto("/");
  await expect(nieuw).toHaveURL(/\/inloggen$/);
  await vulWachtwoordIn(nieuw, NAAM, WACHTWOORD);
  await expect(nieuw.locator("form").getByRole("alert")).toHaveText("Naam of wachtwoord onjuist.");

  await nieuw.goto(link);
  await expect(nieuw.getByRole("heading", { name: "Link werkt niet meer" })).toBeVisible();
  await context.close();
});

test("computer: sessie stopt bij sluiten van de browser; iPad en tablet blijven 8 uur ingelogd", async ({ page }, info) => {
  await logIn(page, "managerHei");
  const cookie = (await page.context().cookies()).find((c) => c.name.endsWith("session_token"))!;
  if (info.project.name !== "desktop") expect(cookie.expires).toBeGreaterThan(Date.now() / 1000 + 7 * 3600);
  else expect(cookie.expires).toBe(-1);
});
