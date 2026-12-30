"use client";
import { useEffect } from "react";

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
      if (window.confirm("Je wijzigingen zijn nog niet opgeslagen. Toch weggaan?")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", sluiten);
    window.addEventListener("click", opKlik, true);
    return () => {
      window.removeEventListener("beforeunload", sluiten);
      window.removeEventListener("click", opKlik, true);
    };
  }, [aan, klik]);
}
