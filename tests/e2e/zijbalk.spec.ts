/**
 * Zijbalk van het handboek op brede schermen: breedte aanpasbaar met slepen of toetsenbord,
 * begrensd en onthouden; één sectie tegelijk open. Naast de inhoud vanaf 768 px.
 */
import { expect, logIn, test, zijbalk } from "./fixtures";
import { leesGegevens } from "./gegevens";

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

test("iPad staand: zijbalk naast de inhoud, hooguit 264 px; bovenbalk over de volle breedte", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await logIn(page, "beheerder");
  await page.goto("/handboek");
  const balk = (await page.getByRole("banner").boundingBox())!;
  const kolom = (await zijbalk(page).boundingBox())!;
  expect([balk.x, balk.width]).toEqual([0, 768]);
  expect(Math.round(kolom.width)).toBe(264);
  expect(kolom.y).toBe(balk.height);
  expect((await page.getByRole("main").boundingBox())!.x).toBeGreaterThanOrEqual(kolom.width);
  await page.getByRole("button", { name: "Zijbalk verbergen" }).click();
  await expect(zijbalk(page).getByRole("searchbox")).not.toBeInViewport();
});

test("sectie: naam klapt dicht en open, ook met het toetsenbord; de inhoud blijft staan", async ({ page }) => {
  await logIn(page, "managerHhw");
  await page.goto(`/handboek/pagina/${leesGegevens().paginas.algemeen}`);
  const sectie = zijbalk(page).getByRole("button", { name: /Testhoofdstuk/ });
  const titel = page.getByRole("heading", { level: 1 });
  await expect(sectie).toHaveAttribute("aria-expanded", "true");

  await sectie.click();
  await expect(sectie).toHaveAttribute("aria-expanded", "false");
  await expect(zijbalk(page).getByRole("link", { name: /Testpagina HHW/ })).toHaveCount(0);
  await expect(titel).toHaveText(/Testpagina algemeen/);

  // Opnieuw openen gaat naar de startpagina van de sectie: titel en inleiding.
  await sectie.press("Enter");
  await expect(sectie).toHaveAttribute("aria-expanded", "true");
  await expect(titel).toHaveText(/Testhoofdstuk/);
  await expect(page.getByRole("main").getByText("Nep-inhoud voor de test")).toBeVisible();
});

test("Leeswijzer opent direct zijn ene pagina en is het begin van het handboek; één sectie tegelijk open", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Maakt een hoofdstuk aan; één keer is genoeg.");
  await logIn(page, "beheerder");
  for (const naam of ["Leeswijzer", "E2E tweede sectie"]) {
    await page.goto("/beheer/handboek/hoofdstukken");
    await page.getByLabel("Naam").fill(naam);
    await page.getByRole("button", { name: "Hoofdstuk toevoegen" }).click();
    await expect(page.getByRole("list", { name: "Hoofdstukken" }).getByText(naam)).toBeVisible();
    await page.goto("/beheer/handboek/nieuw");
    await page.getByLabel("Titel").fill(`Testpagina ${naam}`);
    const optie = await page.getByLabel("Hoofdstuk").locator("option", { hasText: naam }).getAttribute("value");
    await page.getByLabel("Hoofdstuk").selectOption(optie!);
    await page.getByRole("button", { name: "Aanmaken en bewerken" }).click();
    await page.getByRole("button", { name: "Opslaan als concept" }).click();
    await page.getByRole("button", { name: "Publiceren", exact: true }).click();
    await page.getByLabel(/deze tekst is goedgekeurd/).check();
    await page.getByRole("button", { name: /publiceren$/ }).click();
    await expect(page.getByText(/is gepubliceerd/)).toBeVisible();
  }

  try {
    await page.goto("/handboek");
    await expect(page.getByRole("heading", { level: 1, name: "Testpagina Leeswijzer" })).toBeVisible();
    await expect(zijbalk(page).getByRole("button", { name: /Leeswijzer/ })).toHaveCount(0);
    await expect(zijbalk(page).getByRole("link", { name: "Leeswijzer" })).toHaveAttribute("aria-current", "page");

    const eerste = zijbalk(page).getByRole("button", { name: /Testhoofdstuk/ });
    const tweede = zijbalk(page).getByRole("button", { name: /E2E tweede sectie/ });
    await eerste.click();
    await expect(eerste).toHaveAttribute("aria-expanded", "true");
    await tweede.click();
    await expect(tweede).toHaveAttribute("aria-expanded", "true");
    await expect(eerste).toHaveAttribute("aria-expanded", "false");
    // Zonder inleiding: een neutrale regel.
    await expect(page.getByText("Kies links een pagina.")).toBeVisible();
  } finally {
    // Opruimen: andere tests gaan uit van alleen het testhoofdstuk.
    await page.goto("/beheer/handboek/hoofdstukken");
    for (const naam of ["Leeswijzer", "E2E tweede sectie"]) {
      const regel = page.getByRole("list", { name: "Hoofdstukken", exact: true }).getByRole("listitem").filter({ hasText: naam });
      await regel.getByRole("button", { name: "Verwijderen" }).click();
      await page.getByRole("button", { name: "Ja, verwijderen" }).click();
      await expect(regel).toHaveCount(0);
    }
  }
});
