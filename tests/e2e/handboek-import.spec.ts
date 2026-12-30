/**
 * M2-gebruikersstroom handboekimport (desktop, tablet en iPad/WebKit): beheerder kiest een
 * Word-bestand (nep-inhoud), ziet het voorbeeld, kiest de vestiging bij een twijfelkop,
 * importeert en publiceert; een manager ziet daarna alleen zijn bereik en kan niet importeren.
 */
import { maakDocx, NEP_PNG } from "../helpers/docx";
import { expect, logIn, logUit, test } from "./fixtures";

// Titels per testproject uniek: anders herkent de import ze terecht als verplaatste pagina's.
const docx = (hoofdstuk: string, p: string) =>
  Buffer.from(
    maakDocx([
      { kop: 1, tekst: hoofdstuk },
      { kop: 2, tekst: `E2E testpagina algemeen ${p}` },
      { tekst: "Algemene e2e-testtekst." },
      { kop: 3, tekst: `E2E testinstructie ${p} – Heiloo` },
      { tekst: "Alleen voor de testvestiging Heiloo." },
      { afbeelding: NEP_PNG },
      { kop: 2, tekst: `E2E testtabel ${p} Heerhugowaard` },
      { tabel: [["Testkolom", "Testwaarde"]] },
      { kop: 2, tekst: `E2E ${p} Heiloo en Heerhugowaard` },
      { tekst: "Een e2e-kop met twee vestigingen." },
    ]),
  );

test("beheerder importeert een Word-handboek; manager ziet alleen zijn bereik", async ({
  page,
}, info) => {
  const p = info.project.name;
  const hoofdstuk = `E2E import ${p}`;
  const bestand = {
    name: "e2e-handboek.docx",
    mimeType: "application/octet-stream",
    buffer: docx(hoofdstuk, p),
  };

  await logIn(page, "beheerder");
  await page.goto("/beheer/handboek");
  await page.getByRole("button", { name: "Meer voor het handboek" }).click();
  await page.getByRole("menuitem", { name: "Importeren uit Word" }).click();
  await expect(page.getByRole("heading", { name: "Handboek importeren" })).toBeVisible();

  await page.getByLabel("Word-bestand (.docx)").setInputFiles(bestand);
  const sectie = page.getByRole("region", { name: hoofdstuk });
  await expect(sectie.getByTestId("import-regel")).toHaveCount(4);
  await expect(sectie.getByText(`E2E testinstructie ${p} – Heiloo`)).toBeVisible();
  await expect(
    page.getByText(`Kies voor wie de pagina "E2E ${p} Heiloo en Heerhugowaard" geldt.`),
  ).toBeVisible();

  // Keuze bij de kop met twee vestigingen; daarna kan importeren.
  await page
    .getByRole("group", { name: "Voor wie geldt deze pagina?" })
    .getByLabel("Alleen Heerhugowaard")
    .check();
  await expect(page.getByText("Eerst nog doen")).toHaveCount(0);
  await page.getByRole("button", { name: "Importeren", exact: true }).click();
  await page.getByRole("button", { name: "Ja, importeren" }).click();
  await expect(page.getByText("Import klaar.")).toBeVisible();

  // Nog een keer hetzelfde bestand: alles ongewijzigd, niets dubbel.
  await page.getByLabel("Word-bestand (.docx)").setInputFiles(bestand);
  await expect(page.getByRole("region", { name: hoofdstuk })).toHaveCount(0); // ongewijzigd = verborgen
  await page.getByLabel("Toon ook ongewijzigde pagina's").check();
  await expect(page.getByRole("region", { name: hoofdstuk }).getByText("Ongewijzigd")).toHaveCount(
    4,
  );

  // Publiceren in één keer; eerst is te zien welke pagina's live gaan.
  await page.getByText(/^Wordt gepubliceerd \(/).click();
  await expect(page.getByRole("link", { name: new RegExp(`E2E testpagina algemeen ${p}`) })).toBeVisible();
  await page.getByRole("button", { name: "Import publiceren" }).click();
  await expect(page.getByRole("button", { name: "Ja, publiceren" })).toBeDisabled();
  await page.getByLabel(/deze teksten zijn goedgekeurd/).check();
  await page.getByRole("button", { name: "Ja, publiceren" }).click();
  await expect(page.getByText(/pagina's gepubliceerd/)).toBeVisible();
  await logUit(page);

  // Manager HHW: ziet algemeen + HHW, niet de Heiloo-instructie; kan niet importeren.
  await logIn(page, "managerHhw");
  await page.goto(`/handboek/zoeken?q=${encodeURIComponent(`E2E testpagina algemeen ${p}`)}`);
  await expect(
    page.getByRole("link", { name: new RegExp(`E2E testpagina algemeen ${p}`) }).first(),
  ).toBeVisible();
  await page.goto(`/handboek/zoeken?q=${encodeURIComponent(`E2E testtabel ${p}`)}`);
  await expect(
    page.getByRole("link", { name: new RegExp(`E2E testtabel ${p}`) }).first(),
  ).toBeVisible();
  // De Heiloo-pagina bestaat (gepubliceerd), maar een manager van Heerhugowaard vindt hem niet.
  await page.goto(`/handboek/zoeken?q=${encodeURIComponent(`E2E testinstructie ${p}`)}`);
  await expect(page.getByRole("link", { name: /E2E testinstructie/ })).toHaveCount(0);
  await page.goto("/beheer/handboek");
  await expect(page.getByRole("heading", { name: "Handboek", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Meer voor het handboek" })).toHaveCount(0);
  await expect(page.getByText("Importeren")).toHaveCount(0);
  await page.goto("/beheer/handboek/importeren");
  await expect(page.getByRole("heading", { name: "Handboek importeren" })).toHaveCount(0);
  const api = await page.request.post("/api/handboek/import", {
    multipart: { stap: "voorbeeld", keuzes: "{}", bestand },
  });
  expect(api.status()).toBe(403);
  await logUit(page);

  // Opruimen: andere tests gaan ervan uit dat het testhoofdstuk het eerste is.
  await logIn(page, "beheerder");
  await page.goto("/beheer/handboek");
  const menu = page.getByRole("button", { name: new RegExp(`^Meer voor .*${hoofdstuk}$`) });
  await menu.click();
  await page.getByRole("menuitem", { name: "Verwijderen" }).click();
  await page.getByRole("button", { name: "Ja, verwijderen" }).click();
  await expect(menu).toHaveCount(0);
});
