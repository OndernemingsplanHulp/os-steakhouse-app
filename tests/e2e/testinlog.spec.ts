/** TIJDELIJK (testfase): testinlogknop. Weghalen samen met de knop (M5). */
import { expect, test, zijbalk } from "./fixtures";
import { leesGegevens } from "./gegevens";

test("testinlogknop: manager HHW is direct binnen en ziet alleen HHW", async ({ page }) => {
  await page.goto("/inloggen");
  await page.getByRole("button", { name: "Inloggen als Test Manager HHW" }).click();
  await expect(page.getByRole("heading", { name: /^Goede(morgen|middag|navond)/ })).toBeVisible();
  await page.goto("/handboek");
  // Het handboek opent bij de eerste sectie; dat hoeft niet het testhoofdstuk te zijn.
  const sectie = zijbalk(page).getByRole("button", { name: /Testhoofdstuk/ });
  if ((await sectie.getAttribute("aria-expanded")) === "false") await sectie.click();
  await expect(zijbalk(page).getByRole("link", { name: /Testpagina HHW/ })).toBeVisible();
  await expect(page.getByText("Testpagina HEI")).toHaveCount(0);
  expect(
    (await page.request.get(`/api/handboek/bestanden/${leesGegevens().bijlagen.HHW}`)).status(),
  ).toBe(200);
});

test("testinlogknop: alleen de vaste testaccounts", async ({ request, baseURL }) => {
  const res = await request.post("/api/auth/testfase/inloggen", {
    data: { naam: "Test Tweestaps Manager HHW" },
    headers: { origin: baseURL! },
  });
  expect(res.status()).toBe(400);
});
