/** Normaliseert een gebruikersnaam: spaties opschonen, kleine letters, zonder accenten (SPEC §6.4). */
export function normaliseerNaam(naam: string): string {
  return naam
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/** Toegestaan: letters (incl. accenten), cijfers, spatie, koppelteken, apostrof en punt. */
export function isGeldigeNaam(naam: string): boolean {
  return /^[\p{L}\p{N}][\p{L}\p{N} .'-]*$/u.test(naam.trim());
}
