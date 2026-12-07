/**
 * Zijbalk van het handboek op brede schermen: breedte aanpasbaar met slepen of toetsenbord,
 * begrensd en onthouden; beheerder ziet de importknop ook binnen een sectie.
 */
import { expect, logIn, tegel, test, zijbalk } from "./fixtures";

test("zijbalk breder en smaller maken, breedte blijft bewaard", async ({ page }) => {
  await logIn(page, "beheerder");
  await page.goto("/handboek");
  const greep = page.getByRole("separator", { name: "Breedte van de zijbalk" });
  const breedte = async () => (await zijbalk(page).boundingBox())!.width;
  expect(Math.round(await breedte())).toBe(300);

  // Toetsenbord: pijl rechts = 16 px breder.
  await greep.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(greep).toHaveAttribute("aria-valuenow", "332");

  // Slepen (muis of vinger), begrensd op maximaal 480 px.
  const box = (await greep.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(900, box.y + 200, { steps: 5 });
  await page.mouse.up();
  await expect(greep).toHaveAttribute("aria-valuenow", "480");

  // Onthouden na herladen; Home zet de standaardbreedte terug.
  await page.reload();
  expect(Math.round(await breedte())).toBe(480);
  await greep.focus();
  await page.keyboard.press("Home");
  await expect(greep).toHaveAttribute("aria-valuenow", "300");
});

test("beheerder ziet de importknop ook binnen een sectie", async ({ page }) => {
  await logIn(page, "beheerder");
  await page.goto("/handboek");
  await tegel(page, /Testhoofdstuk/).click();
  await expect(page.getByRole("heading", { level: 1, name: /Testhoofdstuk/ })).toBeVisible();
  await page.getByRole("link", { name: "Handboek importeren uit Word" }).click();
  await expect(page.getByRole("heading", { name: "Handboek importeren" })).toBeVisible();
});
