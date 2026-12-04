/**
 * Autorisatieproef M0 via de echte app: UI-, API- en bestandsniveau
 * (databaseniveau: tests/integratie/database.test.ts).
 */
import { expect, logIn, test } from "./fixtures";
import { leesGegevens } from "./gegevens";

const ONBEKEND_ID = "00000000-0000-4000-8000-000000000000";
const pdf = { name: "nieuw.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 nep\n%%EOF\n") };

test.describe("UI", () => {
  test("manager HHW ziet alleen HHW en kan niets aanmaken", async ({ page }) => {
    await logIn(page, "managerHhw");
    await page.goto("/proef");
    const lijst = page.getByRole("list", { name: "Proefitems" });
    await expect(lijst.getByText("Proefitem HHW")).toBeVisible();
    await expect(page.getByText("Proefitem HEI")).toHaveCount(0);
    await expect(page.getByText("Heiloo")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Nieuw proefitem" })).toHaveCount(0);
  });

  test("manager HEI ziet alleen HEI", async ({ page }) => {
    await logIn(page, "managerHei");
    await page.goto("/proef");
    await expect(page.getByText("Proefitem HEI")).toBeVisible();
    await expect(page.getByText("Proefitem HHW")).toHaveCount(0);
  });

  test("beheerder ziet beide vestigingen en kan een item met bijlage aanmaken", async ({ page }) => {
    await logIn(page, "beheerder");
    await page.goto("/proef");
    await expect(page.getByText("Proefitem HHW")).toBeVisible();
    await expect(page.getByText("Proefitem HEI")).toBeVisible();
    await page.getByLabel("Vestiging").selectOption({ label: "Heiloo" });
    await page.getByLabel("Titel").fill("Nieuw via UI");
    await page.getByLabel(/Bijlage/).setInputFiles(pdf);
    await page.getByRole("button", { name: "Opslaan" }).click();
    await expect(page.getByText("Nieuw via UI")).toBeVisible();
    await expect(page.getByRole("link", { name: "nieuw.pdf" })).toBeVisible();
  });
});

test.describe("API (directe aanroepen)", () => {
  test("niet ingelogd → 401", async ({ request }) => {
    expect((await request.get("/api/proef/items")).status()).toBe(401);
    expect((await request.post("/api/proef/items", { multipart: { titel: "x" } })).status()).toBe(401);
  });

  test("manager HHW krijgt via de API alleen HHW", async ({ page }) => {
    await logIn(page, "managerHhw");
    const res = await page.request.get("/api/proef/items");
    expect(res.status()).toBe(200);
    const items = (await res.json()) as { vestigingId: string }[];
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((i) => i.vestigingId === leesGegevens().vestigingen.HHW)).toBe(true);
  });

  test("manager HHW: aanmaken → 403, ook met gemanipuleerd vestiging_id", async ({ page }) => {
    await logIn(page, "managerHhw");
    const { vestigingen } = leesGegevens();
    for (const vestigingId of [vestigingen.HHW!, vestigingen.HEI!]) {
      const res = await page.request.post("/api/proef/items", {
        multipart: { vestigingId, titel: "Mag niet", bestand: pdf },
      });
      expect(res.status()).toBe(403);
    }
  });

  test("beheerder: aanmaken via API → 201", async ({ page }) => {
    await logIn(page, "beheerder");
    const res = await page.request.post("/api/proef/items", {
      multipart: { vestigingId: leesGegevens().vestigingen.HHW!, titel: "Via API" },
    });
    expect(res.status()).toBe(201);
  });

  test("ongeldige invoer → 400", async ({ page }) => {
    await logIn(page, "beheerder");
    const res = await page.request.post("/api/proef/items", { multipart: { vestigingId: "HHW", titel: "" } });
    expect(res.status()).toBe(400);
  });
});

test.describe("Bestanden", () => {
  test("niet ingelogd → 401", async ({ request }) => {
    expect((await request.get(`/api/proef/bijlagen/${leesGegevens().bijlagen.HHW}`)).status()).toBe(401);
  });

  test("manager HHW downloadt eigen bijlage", async ({ page }) => {
    await logIn(page, "managerHhw");
    const res = await page.request.get(`/api/proef/bijlagen/${leesGegevens().bijlagen.HHW}`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-disposition"]).toMatch(/^attachment;/);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect((await res.body()).toString()).toContain("%PDF");
  });

  test("manager HHW: HEI-bijlage → 403; onbekend id → ook 403", async ({ page }) => {
    await logIn(page, "managerHhw");
    expect((await page.request.get(`/api/proef/bijlagen/${leesGegevens().bijlagen.HEI}`)).status()).toBe(403);
    expect((await page.request.get(`/api/proef/bijlagen/${ONBEKEND_ID}`)).status()).toBe(403);
    expect((await page.request.get("/api/proef/bijlagen/..%2F..%2F.env.local")).status()).toBe(403);
  });

  test("bestanden zijn niet rechtstreeks bereikbaar", async ({ request }) => {
    expect((await request.get("/opslag/e2e")).status()).toBe(404);
  });
});
