"use client";
import { useEffect } from "react";

export const VERLAAT_VRAAG = "verlaat-vraag";
let doorlaten = false;

/**
 * Waarschuwt bij weggaan met niet-opgeslagen werk: tabblad sluiten of herladen, en (tenzij
 * `klik` uit staat) een klik op een link of het pijltje terug binnen de app.
 */
export function useVerlaatWaarschuwing(aan: boolean, klik = aan) {
  useEffect(() => {
    if (!aan) return;
    const sluiten = (e: BeforeUnloadEvent) => e.preventDefault();
    const opKlik = (e: MouseEvent) => {
      const doel = e.target instanceof Element && e.target.closest("a[href]:not([target=_blank], [href^='mailto:'], [href^='#']), [data-terug]");
      if (!klik || !doel || e.ctrlKey || e.metaKey) return;
      if (doorlaten) return;
      e.preventDefault();
      e.stopPropagation();
      // De vraag staat in <VerlaatVraag /> (layout); bij "Ja" klikken we alsnog op dezelfde link.
      window.dispatchEvent(
        new CustomEvent(VERLAAT_VRAAG, {
          detail: () => {
            doorlaten = true;
            (doel as HTMLElement).click();
            doorlaten = false;
          },
        }),
      );
    };
    window.addEventListener("beforeunload", sluiten);
    window.addEventListener("click", opKlik, true);
    return () => {
      window.removeEventListener("beforeunload", sluiten);
      window.removeEventListener("click", opKlik, true);
    };
  }, [aan, klik]);
}
