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
