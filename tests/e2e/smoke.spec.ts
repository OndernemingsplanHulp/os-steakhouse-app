/** Rooktest op desktop, tablet (1024×768), iPad en telefoon (beide WebKit). */
import { expect, logIn, test } from "./fixtures";
import { leesGegevens } from "./gegevens";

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
  const breedte = () =>
    page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await logIn(page, "beheerder");
  await expect(page.getByTestId("tegel").first()).toBeVisible();
  expect(await breedte()).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: /Handboek/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Testhoofdstuk/ })).toBeVisible();
  expect(await breedte()).toBeLessThanOrEqual(0);
  await page.goto(`/handboek/pagina/${leesGegevens().paginas.HHW}`);
  await expect(page.getByRole("img", { name: "Testafbeelding HHW" })).toBeVisible();
  expect(await breedte()).toBeLessThanOrEqual(0);
});

test("schermen passen zonder horizontaal scrollen, ook met een gekantelde tablet", async ({ page }, info) => {
  test.skip(info.project.name === "telefoon", "Alleen tablet, iPad en desktop.");
  await logIn(page, "beheerder");
  await page.goto("/beheer/taken?vestiging=hei");
  const lijst = await page.locator('main a[href^="/beheer/taken/"]').first().getAttribute("href");
  const { width, height } = page.viewportSize()!;
  const formaten = info.project.name === "desktop" ? [{ width, height }] : [{ width, height }, { width: height, height: width }];
  for (const url of ["/", "/handboek", "/taken", "/taken/hei?afd=keuken", "/registraties/hei", "/beheer", "/beheer/handboek", "/beheer/handboek/nieuw", "/beheer/taken", lijst!, "/beheer/registraties"]) {
    await page.goto(url);
    await expect(page.getByRole("main")).toBeVisible();
    for (const f of formaten) {
      await page.setViewportSize(f);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${url} op ${f.width}×${f.height}`).toBeLessThanOrEqual(0);
    }
  }
});

test("beveiligingsheaders aanwezig", async ({ request }) => {
  const res = await request.get("/inloggen");
  const h = res.headers();
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("app is op het beginscherm te zetten: manifest en iconen, ook zonder inloggen", async ({ page }) => {
  await page.goto("/inloggen");
  const manifest = await page.request.get((await page.locator('link[rel="manifest"]').getAttribute("href"))!);
  const m = (await manifest.json()) as { display: string; icons: { src: string }[] };
  expect(m.display).toBe("standalone");
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  for (const src of [apple!, ...m.icons.map((i) => i.src)]) {
    const r = await page.request.get(src);
    expect(r.status()).toBe(200);
    expect(r.headers()["content-type"]).toBe("image/png");
  }
});
