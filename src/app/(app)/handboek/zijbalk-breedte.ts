/** Cookie met de gekozen breedte van de zijbalk in pixels (alleen weergave). */
export const ZIJBALK_BREEDTE_COOKIE = "handboek-zijbalk-breedte";
export const ZIJBALK_BREEDTE = { standaard: 300, min: 240, max: 480 } as const;

/** Breedte uit de cookie, begrensd; ongeldig = standaard. */
export function geldigeBreedte(waarde: string | undefined | null): number {
  const n = Number(waarde);
  if (!Number.isFinite(n)) return ZIJBALK_BREEDTE.standaard;
  return Math.min(ZIJBALK_BREEDTE.max, Math.max(ZIJBALK_BREEDTE.min, Math.round(n)));
}
