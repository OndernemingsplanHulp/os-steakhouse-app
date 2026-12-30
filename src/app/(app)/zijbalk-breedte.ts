/** Cookies met de weergavekeuze voor de zijbalk (geen gevoelige data): open of dicht, en de breedte in pixels. */
export const ZIJBALK_COOKIE = "zijbalk";
export const ZIJBALK_BREEDTE_COOKIE = "zijbalk-breedte";
export const ZIJBALK_BREEDTE = { standaard: 300, min: 240, max: 480 } as const;

/** Breedte uit de cookie, begrensd; ontbreekt of ongeldig = standaard. */
export function geldigeBreedte(waarde: string | undefined | null): number {
  const n = Number(waarde);
  if (!Number.isFinite(n)) return ZIJBALK_BREEDTE.standaard;
  return Math.min(ZIJBALK_BREEDTE.max, Math.max(ZIJBALK_BREEDTE.min, Math.round(n)));
}
