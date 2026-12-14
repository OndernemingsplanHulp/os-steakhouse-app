/**
 * Autorisatie via de echte app (handboek): UI-, API- en bestandsniveau.
 * Databaseniveau: tests/integratie/database.test.ts en handboek.test.ts.
 */
import { expect, logIn, logUit, tegel, test, zijbalk } from "./fixtures";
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

test.describe("UI", () => {
  test("manager HHW ziet algemeen + HHW (ook het eigen concept), geen HEI en geen hoofdstukbeheer", async ({
    page,
  }) => {
    await logIn(page, "managerHhw");
    await page.goto("/handboek");
    await expect(page.getByRole("link", { name: "Hoofdstukken beheren" })).toHaveCount(0);
    await tegel(page, /Testhoofdstuk/).click();
    // De manager mag eigen vestigingspagina's maken en komt dus op het sectieoverzicht.
    const lijst = page.getByRole("list", { name: "Pagina's" });
    await expect(lijst.getByText("Testpagina algemeen")).toBeVisible();
    await expect(lijst.getByText("Testpagina HHW")).toBeVisible();
    await expect(lijst.getByText("Testconcept HHW")).toBeVisible();
    await expect(page.getByText("Testpagina HEI")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Nieuwe pagina" })).toBeVisible();
  });

  test("manager HEI ziet algemeen + HEI, niet HHW", async ({ page }) => {
    await logIn(page, "managerHei");
    await page.goto("/handboek");
    await tegel(page, /Testhoofdstuk/).click();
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
      "/beheer/handboek/hoofdstukken",
    ]) {
      await page.goto(url);
      await expect(page.getByRole("heading", { name: "Pagina niet gevonden" })).toBeVisible();
    }
  });

  test("beheerder ziet alles, ook het concept", async ({ page }) => {
    await logIn(page, "beheerder");
    await page.goto("/handboek");
    await tegel(page, /Testhoofdstuk/).click();
    for (const t of [
      "Testpagina algemeen",
      "Testpagina HHW",
      "Testpagina HEI",
      "Testconcept HHW",
    ]) {
      await expect(page.getByRole("list", { name: "Pagina's" }).getByText(t)).toBeVisible();
    }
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

  test("beheerder vindt ook het concept, via het zoekveld in de zijbalk", async ({ page }) => {
    await logIn(page, "beheerder");
    await page.goto("/handboek");
    await zijbalk(page).getByRole("searchbox").fill("Testconcept");
    await zijbalk(page).getByRole("searchbox").press("Enter");
    await expect(
      page
        .getByRole("list", { name: "Zoekresultaten" })
        .getByRole("link", { name: /Testconcept HHW/ }),
    ).toBeVisible();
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
