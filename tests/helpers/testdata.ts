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
