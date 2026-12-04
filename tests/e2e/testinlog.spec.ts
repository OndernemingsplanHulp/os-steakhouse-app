/** TIJDELIJK (testfase): testinlogknop. Weghalen samen met de knop (M5). */
import { expect, test } from "./fixtures";

test("testinlogknop: manager HHW is direct binnen en ziet alleen HHW", async ({ page }) => {
  await page.goto("/inloggen");
  await page.getByRole("button", { name: "Inloggen als Test Manager HHW" }).click();
  await expect(page.getByRole("heading", { name: /^Welkom/ })).toBeVisible();
  await page.goto("/proef");
  await expect(page.getByText("Proefitem HHW")).toBeVisible();
  await expect(page.getByText("Proefitem HEI")).toHaveCount(0);
  expect((await page.request.get(`/api/proef/items`)).status()).toBe(200);
});

test("testinlogknop: alleen de vaste testaccounts", async ({ request, baseURL }) => {
  const res = await request.post("/api/auth/testfase/inloggen", {
    data: { naam: "Test Nieuwe Manager HHW" },
    headers: { origin: baseURL! },
  });
  expect(res.status()).toBe(400);
});
