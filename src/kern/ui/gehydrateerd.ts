"use client";
import { useSyncExternalStore } from "react";

const niets = () => () => {};

/**
 * true zodra de pagina in de browser actief is. Formulieren gebruiken dit om velden pas
 * invulbaar te maken als React klaar is; anders gaat wat je op een trage tablet al typt verloren.
 */
export function useGehydrateerd(): boolean {
  return useSyncExternalStore(niets, () => true, () => false);
}
