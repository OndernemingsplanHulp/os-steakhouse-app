/** Startscherm (SPEC §10.4, variant 3 in docs/ontwerp/startpagina-voorstel-2.html): begroeting, Inklokken, kaarten per rol, Beheer. */
import { expect, logIn, logUit, test } from "./fixtures";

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
  for (const titel of ["Financieel dashboard"]) {
    const k = page.getByTestId("tegel").filter({ has: page.getByRole("heading", { name: titel }) });
    await expect(k).toHaveAttribute("aria-disabled", "true");
    await expect(k).not.toHaveAttribute("href");
    await expect(k).toContainText("Binnenkort");
  }
  await expect(
    page.getByTestId("tegel").filter({ has: page.getByRole("heading", { name: "Registraties" }) }),
  ).toHaveAttribute("href", "/registraties");
  await expect(
    page.getByTestId("tegel").filter({ has: page.getByRole("heading", { name: "Taken & checklists" }) }),
  ).toHaveAttribute("href", "/taken");
});

test("logo, persoonlijke begroeting, Inklokken en 'Wat wil je doen?' boven de kaarten", async ({ page }) => {
  await logIn(page, "managerHei");
  await expect(page.getByRole("main").getByRole("img", { name: "OS Steakhouse" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Goede(morgen|middag|navond), Test$/);
  // Nostradamus-adres is nog niet bekend (SPEC §13): knop staat er, maar is nog niet klikbaar.
  const knop = page.getByTestId("inklokken");
  await expect(knop).toContainText("Inklokken");
  await expect(knop).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByTestId("snelkoppeling")).toHaveCount(0);
  const kop = (await page.getByRole("heading", { name: "Wat wil je doen?" }).boundingBox())!;
  expect((await knop.boundingBox())!.y).toBeLessThan(kop.y);
  expect(kop.y).toBeLessThan((await page.getByTestId("tegel").first().boundingBox())!.y);
});

test("beheerder: Beheer rechtsboven opent Beheer met alle onderdelen", async ({ page }) => {
  await logIn(page, "beheerder");
  const beheer = page.getByRole("banner").getByRole("link", { name: "Beheer" });
  const account = page.getByRole("button", { name: "Account" });
  expect((await beheer.boundingBox())!.x).toBeLessThan((await account.boundingBox())!.x);
  await expect(beheer).toHaveText("Beheer");
  await beheer.click();
  await expect(page.getByRole("heading", { name: "Beheer", level: 1 })).toBeVisible();
  const lijst = page.getByRole("navigation", { name: "Onderdelen van Beheer" });
  await expect(lijst.getByRole("link")).toHaveCount(6); // met Overzicht
  await expect(lijst.getByRole("link", { name: /Startscherm/ })).toBeVisible();
  await lijst.getByRole("link", { name: /Handboek/ }).click();
  await expect(page.getByRole("heading", { name: "Handboek", level: 1 })).toBeVisible();
  // Oude URL van het vervallen scherm Hoofdstukken.
  await page.goto("/beheer/handboek/hoofdstukken");
  await expect(page).toHaveURL(/\/beheer\/handboek$/);
  await expect(page.getByRole("button", { name: "Meer voor het handboek" })).toBeVisible();
});

test("Beheer staat op elk overzicht als dezelfde tekstknop en opent dat onderdeel", async ({ page }) => {
  const knop = page.getByRole("banner").getByRole("link", { name: "Beheer", exact: true });
  await logIn(page, "beheerder");
  for (const [url, doel] of [["/handboek", "/beheer/handboek"], ["/taken", /^\/beheer\/taken/], ["/registraties", /^\/beheer\/registraties/]] as const) {
    await page.goto(url);
    await expect(knop).toHaveText("Beheer");
    await expect(knop).toHaveAttribute("href", doel);
  }
  await logUit(page);
  await logIn(page, "managerHhw");
  await page.goto("/handboek");
  await expect(knop).toHaveAttribute("href", "/beheer/handboek");
});

test("manager: Beheer opent met alleen onderdelen van de eigen vestiging", async ({ page }) => {
  await logIn(page, "managerHhw");
  await page.getByRole("banner").getByRole("link", { name: "Beheer" }).click();
  const lijst = page.getByRole("navigation", { name: "Onderdelen van Beheer" });
  await expect(lijst.getByRole("link")).toHaveCount(5); // met Overzicht
  await expect(lijst.getByRole("link", { name: /Registraties/ })).toBeVisible();
  await expect(lijst.getByRole("link", { name: /Taken & checklists/ })).toBeVisible();
  await lijst.getByRole("link", { name: /Handboek/ }).click();
  await expect(page.getByRole("heading", { name: "Handboek", level: 1 })).toBeVisible();
  await expect(page.getByText("De pagina's van je eigen vestiging.")).toBeVisible();
  // Mag niet: hoofdstukken beheren.
  await expect(page.getByRole("button", { name: "Meer voor het handboek" })).toHaveCount(0);
  // Startscherm: alleen de volgorde van de eigen vestiging; zichtbaarheid en links blijven van de beheerder.
  await page.goto("/beheer/startscherm");
  await expect(page.getByRole("group", { name: "Volgorde Heerhugowaard" })).toBeVisible();
  await expect(page.getByRole("group", { name: /^Volgorde / })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /voor managers/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Bewaren" })).toHaveCount(0);
});

test("manager zet een tegel op een andere plek; het startscherm volgt", async ({ page }) => {
  await logIn(page, "managerHei");
  await page.goto("/beheer/startscherm");
  const groep = page.getByRole("group", { name: "Volgorde Heiloo" });
  await page.waitForLoadState("networkidle"); // slepen werkt pas als de pagina helemaal geladen is
  // Slepen: Handboek naar de plek van Taken.
  const van = (await groep.getByRole("button", { name: "Handboek" }).boundingBox())!;
  const naar = (await groep.getByRole("button", { name: "Taken & checklists" }).boundingBox())!;
  await page.mouse.move(van.x + 20, van.y + 40);
  await page.mouse.down();
  await page.mouse.move(naar.x + naar.width / 2, naar.y + 40, { steps: 8 });
  await page.mouse.up();
  // Na het slepen is er geen extra klik nodig; bewaren gebeurt pas met de knop.
  await expect(groep.getByRole("button", { pressed: true })).toHaveCount(0);
  const bewaren = groep.getByRole("button", { name: "Bewaren" });
  const herstel = groep.getByRole("button", { name: "Herstel" });
  await bewaren.click();
  await expect(groep.getByRole("status")).toHaveText("Bewaard.");
  await expect(herstel).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByTestId("tegel").first()).toContainText("Taken & checklists");
  await page.goto("/beheer/startscherm");
  await expect(herstel).toHaveCount(0);
  // Zonder slepen kan het ook: tik op de tegel en dan op de plek. Herstel zet de bewaarde volgorde terug.
  await groep.getByRole("button", { name: "Handboek" }).click();
  await groep.getByRole("button", { name: "Registraties" }).click();
  await herstel.click();
  await expect(bewaren).toHaveCount(0);
  // Terugzetten voor de andere tests.
  await groep.getByRole("button", { name: "Handboek" }).click();
  await groep.getByRole("button", { name: "Taken & checklists" }).click();
  await bewaren.click();
  await expect(groep.getByRole("status")).toHaveText("Bewaard.");
  await page.goto("/");
  await expect(page.getByTestId("tegel").first()).toContainText("Handboek");
});

test("Handboek-kaart opent het handboek; logo in de bovenbalk gaat terug naar start", async ({ page }) => {
  await logIn(page, "managerHei");
  await page.getByRole("link", { name: /Handboek/ }).click();
  await expect(page.getByRole("heading", { name: /Testhoofdstuk/, level: 1 })).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Naar het startscherm" }).click();
  await expect(page.getByRole("heading", { name: /^Goede(morgen|middag|navond)/ })).toBeAttached();
  await expect(page.getByTestId("tegel").first()).toBeVisible();
});

test("startvak staat horizontaal en verticaal in het midden; beheerder 2×2", async ({ page }) => {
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

test("manager: twee kaarten naast elkaar, Registraties over de volle breedte eronder", async ({ page }) => {
  await logIn(page, "managerHhw");
  const [a, b, c] = await Promise.all(
    (await page.getByTestId("tegel").all()).map(async (k) => (await k.boundingBox())!),
  );
  expect(a!.y).toBe(b!.y);
  expect(c!.y).toBeGreaterThan(a!.y);
  expect(Math.abs(c!.width - (b!.x + b!.width - a!.x))).toBeLessThanOrEqual(1);
});

test("kaarten zijn groot genoeg voor tablet (≥ 48 px)", async ({ page }) => {
  await logIn(page, "managerHhw");
  for (const vak of await page.getByTestId("tegel").all()) {
    expect((await vak.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  }
});

test("beheerder verbergt een tegel voor managers en zet de inkloklink; manager ziet het resultaat", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Wijzigt gedeelde testgegevens; één keer is genoeg.");
  await logIn(page, "beheerder");
  await page.goto("/beheer");
  await page.getByRole("link", { name: /Startscherm/ }).click();
  await page.getByRole("switch", { name: "Taken & checklists zichtbaar voor managers" }).click();
  await expect(page.getByRole("switch", { name: "Taken & checklists zichtbaar voor managers" })).not.toBeChecked();
  await page.getByLabel("Heerhugowaard", { exact: true }).fill("https://voorbeeld.test/inklokken-hhw");
  await page.getByRole("button", { name: "Bewaren" }).click();
  await expect(page.getByText("Links bewaard.")).toBeVisible();
  await logUit(page);

  await logIn(page, "managerHhw");
  await expect(page.getByTestId("inklokken")).toHaveAttribute("href", "https://voorbeeld.test/inklokken-hhw");
  await expect(page.getByTestId("tegel").filter({ hasText: "Taken & checklists" })).toHaveCount(0);
  await page.goto("/taken");
  await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
  await logUit(page);

  // Terugzetten.
  await logIn(page, "beheerder");
  await page.goto("/beheer/startscherm");
  await page.getByRole("switch", { name: "Taken & checklists zichtbaar voor managers" }).click();
  await expect(page.getByRole("switch", { name: "Taken & checklists zichtbaar voor managers" })).toBeChecked();
  await page.getByLabel("Heerhugowaard", { exact: true }).fill("");
  await page.getByRole("button", { name: "Bewaren" }).click();
  await expect(page.getByText("Links bewaard.")).toBeVisible();
});
