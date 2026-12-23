/**
 * Nepgegevens voor lokaal en test (CLAUDE.md: geen echte namen of e-mailadressen).
 * Het wachtwoord is een publiek bekend testwachtwoord; de seed weigert niet-lokale databases.
 */
export const TEST_WACHTWOORD = "Testwachtwoord-alleen-lokaal-1";

export const TEST_VESTIGINGEN = [
  { code: "HHW", naam: "Heerhugowaard" },
  { code: "HEI", naam: "Heiloo" },
] as const;

export type TestGebruiker = {
  sleutel: string;
  naam: string;
  email: string;
  rol: "org_beheerder" | "vestigingsmanager";
  vestiging: "HHW" | "HEI" | null;
};

export const TEST_GEBRUIKERS: readonly TestGebruiker[] = [
  { sleutel: "beheerder", naam: "Test Beheerder", email: "beheerder@voorbeeld.invalid", rol: "org_beheerder", vestiging: null },
  { sleutel: "managerHhw", naam: "Test Manager HHW", email: "manager.hhw@voorbeeld.invalid", rol: "vestigingsmanager", vestiging: "HHW" },
  { sleutel: "managerHei", naam: "Test Manager HEI", email: "manager.hei@voorbeeld.invalid", rol: "vestigingsmanager", vestiging: "HEI" },
];

/** Extra accounts alleen voor e2e: één zonder tweestaps (instellen testen), één voor de blokkade. */
export const E2E_EXTRA_GEBRUIKERS: readonly TestGebruiker[] = [
  { sleutel: "nieuw", naam: "Test Nieuwe Manager HHW", email: "nieuw.hhw@voorbeeld.invalid", rol: "vestigingsmanager", vestiging: "HHW" },
  { sleutel: "slot", naam: "Test Blokkade Manager HHW", email: "blokkade.hhw@voorbeeld.invalid", rol: "vestigingsmanager", vestiging: "HHW" },
];

export function testGebruiker(sleutel: string): TestGebruiker {
  const g = [...TEST_GEBRUIKERS, ...E2E_EXTRA_GEBRUIKERS].find((x) => x.sleutel === sleutel);
  if (!g) throw new Error(`Onbekende testgebruiker: ${sleutel}`);
  return g;
}

/** Nep-lijsten voor Taken & checklists (geen echte bedrijfsinhoud), per vestiging. */
const ALLE_DAGEN = [true, true, true, true, true, true, true];
const regels = (teksten: string[], norm = "") =>
  teksten.map((tekst, i) => ({ id: `R00${i + 1}`, tekst, normen: Array(7).fill(norm) as string[], dagen: ALLE_DAGEN, bron: [] }));
export const testTaken = (vestiging: string) => ({
  vestiging,
  lijsten: [
    {
      naam: "Test openlijst",
      volgorde: 10,
      definitie: { type: "checklist", afdeling: "foh", moment: "opening", voorMorgen: false, instructie: "Test instructie", kolom: "", dagen: ALLE_DAGEN, regels: regels(["Test taak licht", "Test taak muziek", "Test taak kassa"]) },
    },
    {
      naam: "Test sluitlijst",
      volgorde: 50,
      definitie: { type: "checklist", afdeling: "foh", moment: "sluiting", voorMorgen: false, instructie: "", kolom: "", dagen: ALLE_DAGEN, regels: regels(["Test taak deur", "Test taak licht uit"]) },
    },
    {
      naam: "Test bestellijst",
      volgorde: 60,
      definitie: { type: "bestel", afdeling: "keuken", moment: "sluiting", voorMorgen: true, instructie: "", kolom: "Nodig", dagen: ALLE_DAGEN, groepen: [{ id: "G1", naam: "Test leverancier A" }, { id: "G2", naam: "Test leverancier B", kant: "rechts" }], regels: regels(["Test product A", "Test product B"], "4 dozen").map((r, i) => ({ ...r, groep: `G${i + 1}` })) },
    },
  ],
});
