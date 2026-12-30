/**
 * Autorisatie via de echte app (handboek): UI-, API- en bestandsniveau.
 * Databaseniveau: tests/integratie/database.test.ts en handboek.test.ts.
 */
import type { Page } from "@playwright/test";
import { expect, logIn, logUit, test, zijbalk } from "./fixtures";
import { leesGegevens } from "./gegevens";

const ONBEKEND_ID = "00000000-0000-4000-8000-000000000000";
const png = {
  name: "nieuw.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};
const upload = (paginaId: string) => `/api/handboek/paginas/${paginaId}/afbeeldingen`;
const bestand = (id: string) => `/api/handboek/bestanden/${id}`;

/** Zoekt in Beheer op "Test", zodat elk hoofdstuk met treffers open klapt; herhaalt tot de pagina geladen is. */
const zoekTest = (page: Page) =>
  expect(async () => {
    await page.getByLabel("Zoek op naam").fill("");
    await page.getByLabel("Zoek op naam").fill("Test");
    await expect(page.getByRole("link", { name: /Testconcept HHW/ })).toBeVisible({ timeout: 1000 });
  }).toPass();

test.describe("UI", () => {
  test("manager HHW leest algemeen + HHW, geen HEI en geen concept; het eigen concept staat in Beheer", async ({
    page,
  }) => {
    await logIn(page, "managerHhw");
    await page.goto("/handboek");
    await expect(zijbalk(page).getByRole("link", { name: /Testpagina algemeen/ })).toBeVisible();
    await expect(zijbalk(page).getByRole("link", { name: /Testpagina HHW/ })).toBeVisible();
    await expect(page.getByText(/Testpagina HEI|Testconcept HHW/)).toHaveCount(0);

    await page.goto("/beheer/handboek");
    // Standaard ingeklapt; zoeken klapt elk hoofdstuk met treffers open.
    await expect(page.getByRole("link", { name: /Testconcept HHW/ })).toHaveCount(0);
    await zoekTest(page);
    await expect(page.getByRole("link", { name: /Testconcept HHW/ })).toBeVisible();
    await expect(page.getByText(/Testpagina HEI|Testpagina algemeen/)).toHaveCount(0);
    // Hoofdstukken toevoegen, wijzigen of terugzetten: alleen de beheerder, ook via de URL.
    for (const url of ["/beheer/handboek", "/beheer/handboek/hoofdstukken", "/beheer/handboek?toon=verwijderd", "/beheer/handboek?nieuw=hoofdstuk"]) {
      await page.goto(url);
      await zoekTest(page);
      await expect(page.getByRole("link", { name: /Testconcept HHW/ })).toBeVisible();
      await expect(page.getByRole("button", { name: "Meer voor het handboek" })).toHaveCount(0);
      await expect(page.getByRole("form", { name: "Nieuw hoofdstuk" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Meer voor .*Testhoofdstuk$/ })).toHaveCount(0);
      await expect(page.getByRole("combobox", { name: "Tonen" }).getByRole("option", { name: /^Verwijderd/ })).toHaveCount(0);
    }
  });

  test("manager HEI ziet algemeen + HEI, niet HHW", async ({ page }) => {
    await logIn(page, "managerHei");
    await page.goto("/handboek");
    const nav = zijbalk(page);
    await expect(nav.getByRole("link", { name: /Testpagina HEI/ })).toBeVisible();
    await expect(nav.getByRole("link", { name: /Testpagina algemeen/ })).toBeVisible();
    await expect(page.getByText("Testpagina HHW")).toHaveCount(0);
  });

  test("manager: directe URL naar andermans pagina, concept of beheer → niet gevonden", async ({
    page,
  }) => {
    await logIn(page, "managerHei");
    const { paginas } = leesGegevens();
    for (const url of [
      `/handboek/pagina/${paginas.HHW}`,
      `/handboek/pagina/${paginas.conceptHHW}`,
      `/handboek/pagina/${paginas.algemeen}/bewerken`,
      `/handboek/pagina/${paginas.algemeen}/versies`,
      `/handboek/pagina/${paginas.HHW}/bewerken`,
      `/beheer/handboek/pagina/${paginas.algemeen}`,
      `/beheer/handboek/pagina/${paginas.algemeen}/bewerken`,
      `/beheer/handboek/pagina/${paginas.algemeen}/versies`,
      `/beheer/handboek/pagina/${paginas.HHW}`,
      `/beheer/handboek/pagina/${paginas.HHW}/bewerken`,
      `/beheer/handboek/pagina/${paginas.HHW}/versies`,
    ]) {
      await page.goto(url);
      await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
    }
  });

  test("beheerder ziet alles; het concept alleen in Beheer", async ({ page }) => {
    await logIn(page, "beheerder");
    const { paginas } = leesGegevens();
    await page.goto("/handboek");
    for (const naam of ["Testpagina algemeen", "Testpagina HHW", "Testpagina HEI"]) {
      await expect(zijbalk(page).getByRole("link", { name: new RegExp(naam) })).toBeVisible();
    }
    await expect(page.getByText("Testconcept HHW")).toHaveCount(0);
    await page.goto(`/handboek/pagina/${paginas.conceptHHW}`);
    await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
    await page.goto(`/beheer/handboek/pagina/${paginas.conceptHHW}`);
    await expect(page.getByRole("heading", { level: 1, name: /Testconcept HHW/ })).toBeVisible();
    await page.goto("/beheer/handboek?nieuw=hoofdstuk");
    await expect(page.getByRole("button", { name: "Meer voor het handboek" })).toBeVisible();
    await expect(page.getByRole("form", { name: "Nieuw hoofdstuk" })).toBeVisible();
  });
});

test.describe("zoeken", () => {
  test("manager HHW vindt alleen algemeen + HHW, geen HEI; HEI vindt het HHW-concept niet", async ({
    page,
  }) => {
    await logIn(page, "managerHhw");
    await page.goto("/handboek/zoeken?q=Testpagina");
    const lijst = page.getByRole("list", { name: "Zoekresultaten" });
    await expect(lijst.getByRole("link", { name: /Testpagina HHW/ })).toBeVisible();
    await expect(lijst.getByRole("link", { name: /Testpagina algemeen/ })).toBeVisible();
    await expect(lijst.getByText("Testpagina HEI")).toHaveCount(0);
    await logUit(page);
    await logIn(page, "managerHei");
    await page.goto("/handboek/zoeken?q=Testconcept");
    await expect(page.getByText(/Niets gevonden/)).toBeVisible();
  });

  test("concept is ook voor de beheerder niet te vinden, via het zoekveld in de zijbalk", async ({ page }) => {
    await logIn(page, "beheerder");
    await page.goto("/handboek");
    await zijbalk(page).getByRole("searchbox", { name: "Zoek in het handboek" }).fill("Testconcept");
    await zijbalk(page).getByRole("searchbox").press("Enter");
    await expect(page.getByText(/Niets gevonden/)).toBeVisible();
  });
});

test.describe("API (directe aanroepen)", () => {
  test("niet ingelogd → 401", async ({ request }) => {
    const res = await request.post(upload(leesGegevens().paginas.HHW!), {
      multipart: { bestand: png },
    });
    expect(res.status()).toBe(401);
  });

  test("manager: afbeelding uploaden op algemene of andere vestigingspagina → 403", async ({
    page,
  }) => {
    await logIn(page, "managerHhw");
    const { paginas } = leesGegevens();
    for (const id of [paginas.algemeen!, paginas.HEI!]) {
      expect((await page.request.post(upload(id), { multipart: { bestand: png } })).status()).toBe(
        403,
      );
    }
  });

  test("manager HHW: afbeelding uploaden op de eigen vestigingspagina → 201", async ({ page }) => {
    await logIn(page, "managerHhw");
    const res = await page.request.post(upload(leesGegevens().paginas.HHW!), {
      multipart: { bestand: png },
    });
    expect(res.status()).toBe(201);
  });

  test("beheerder: afbeelding uploaden → 201", async ({ page }) => {
    await logIn(page, "beheerder");
    const res = await page.request.post(upload(leesGegevens().paginas.HHW!), {
      multipart: { bestand: png },
    });
    expect(res.status()).toBe(201);
    expect(((await res.json()) as { url: string }).url).toMatch(
      /^\/api\/handboek\/bestanden\/[0-9a-f-]{36}$/,
    );
  });

  test("ongeldige invoer → 400", async ({ page }) => {
    await logIn(page, "beheerder");
    const tekst = { name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("geen afbeelding") };
    const res = await page.request.post(upload(leesGegevens().paginas.HHW!), {
      multipart: { bestand: tekst },
    });
    expect(res.status()).toBe(400);
  });
});

test.describe("Bestanden", () => {
  test("niet ingelogd → 401", async ({ request }) => {
    expect((await request.get(bestand(leesGegevens().bijlagen.HHW!))).status()).toBe(401);
  });

  test("manager HHW haalt de afbeelding van de eigen vestiging op", async ({ page }) => {
    await logIn(page, "managerHhw");
    const res = await page.request.get(bestand(leesGegevens().bijlagen.HHW!));
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    expect(res.headers()["cache-control"]).toContain("no-store");
  });

  test("manager HHW: HEI-afbeelding → 403; onbekend of raar id → ook 403", async ({ page }) => {
    await logIn(page, "managerHhw");
    expect((await page.request.get(bestand(leesGegevens().bijlagen.HEI!))).status()).toBe(403);
    expect((await page.request.get(bestand(ONBEKEND_ID))).status()).toBe(403);
    expect((await page.request.get(bestand("..%2F..%2F.env.local"))).status()).toBe(403);
  });

  test("bestanden zijn niet rechtstreeks bereikbaar", async ({ request }) => {
    expect((await request.get("/opslag/e2e")).status()).toBe(404);
  });
});
