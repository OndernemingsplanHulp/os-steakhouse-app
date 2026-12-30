"use client";
import { useEffect } from "react";
import { cn } from "@/kern/ui/utils";

export type Gemeld = { tekst: string; fout?: boolean; terug?: () => unknown };

/** Vak voor alles wat onderin zweeft, binnen de breedte van de lijst. */
export const ZWEVEND = "pointer-events-none sticky bottom-4 z-30 flex flex-col items-center gap-2 *:pointer-events-auto";

/** Melding na iets dat meteen geldt, met "Ongedaan maken"; verdwijnt na zes seconden. Zet hem in een vak met ZWEVEND. */
export function ZwevendeMelding({ melding, sluit }: { melding: Gemeld | null; sluit: () => void }) {
  useEffect(() => {
    if (!melding) return;
    const t = setTimeout(sluit, 6000);
    return () => clearTimeout(t);
    // Alleen een nieuwe melding start de klok opnieuw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [melding]);
  return (
    <div role="status" aria-live="polite">
      {melding && (
        <div className="flex min-h-16 max-w-xl items-center gap-3 rounded-2xl border border-input bg-secondary px-4 py-2 shadow-2xl">
          <span className={cn("min-w-0 flex-1", melding.fout && "text-destructive")}>{melding.tekst}</span>
          {melding.terug && (
            <button
              type="button"
              onClick={() => {
                sluit();
                void melding.terug!();
              }}
              className="-mr-2 min-h-12 rounded-xl px-3 font-semibold whitespace-nowrap text-messing outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              Ongedaan maken
            </button>
          )}
        </div>
      )}
    </div>
  );
}
