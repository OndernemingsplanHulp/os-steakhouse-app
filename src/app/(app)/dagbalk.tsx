"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";
import { verschuif } from "@/modules/registraties/taken";
import { dagNaam } from "./registraties/weergave";

const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

/** Vorm van de balk; de maandkeuze in de registratiegeschiedenis gebruikt dezelfde. */
export const BALK = "rounded-2xl border border-input bg-card p-1";
export const PIJL = cn("flex size-12 shrink-0 items-center justify-center rounded-xl enabled:hover:bg-secondary disabled:opacity-35 [a]:hover:bg-secondary", FOCUS);
export const MIDDEN = cn("relative flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl font-semibold sm:gap-3 sm:text-lg", FOCUS);

/**
 * De dag die je bekijkt of invult, als brede balk boven de titel. Tik op de datum voor de kalender
 * van het apparaat. Niet op vandaag: amber, met `zin` en een knop terug naar vandaag.
 * Blijft in beeld bij het scrollen.
 */
export function Dagbalk({
  datum,
  vandaag,
  zin,
  basisUrl,
  toekomst = false,
  eerst,
  className,
}: {
  datum: string;
  vandaag: string;
  /** Wat het betekent dat je niet op vandaag zit. */
  zin: string;
  /** Pagina van vandaag; een andere dag krijgt ?datum=. Weglaten: alleen de datum tonen. */
  basisUrl?: string;
  /** Dagen na vandaag zijn ook te kiezen. */
  toekomst?: boolean;
  /** Eerst doen bij het wisselen van dag; `false` = op deze dag blijven. */
  eerst?: () => Promise<boolean>;
  className?: string;
}) {
  const router = useRouter();
  const veld = useRef<HTMLInputElement>(null);
  const isVandaag = datum === vandaag;
  const tekst = (kort: boolean) => (isVandaag ? `Vandaag, ${dagNaam(datum, kort).toLowerCase()}` : dagNaam(datum));
  const url = (dag: string) => (dag === vandaag ? basisUrl! : `${basisUrl}?datum=${dag}`);
  const mag = (dag: string) => toekomst || dag <= vandaag;
  const ga = async (dag: string) => {
    if (mag(dag) && (!eerst || (await eerst()))) router.push(url(dag));
  };
  const open = () => {
    try {
      veld.current?.showPicker();
    } catch {
      veld.current?.focus();
    }
  };
  /** Een gewone link, tenzij er eerst iets bewaard moet worden of de dag niet mag. */
  const stap = (dag: string, className: string, inhoud: ReactNode, label?: string) =>
    eerst || !mag(dag) ? (
      <button type="button" disabled={!mag(dag)} onClick={() => ga(dag)} aria-label={label} className={className}>
        {inhoud}
      </button>
    ) : (
      <Link href={url(dag)} aria-label={label} className={className}>
        {inhoud}
      </Link>
    );
  const midden = (
    <>
      <CalendarDays aria-hidden className={cn("size-6 shrink-0", isVandaag ? "text-messing" : "text-waarschuwing")} strokeWidth={1.75} />
      <span className="sm:hidden">{tekst(true)}</span>
      <span className="max-sm:hidden">{tekst(false)}</span>
    </>
  );
  return (
    <div role="group" aria-label="Dag kiezen" className={cn("sticky top-(--balk) z-20 print:static", className)}>
      {/* Voor schermlezers (leest een andere dag voor) en op papier. */}
      <p aria-live="polite" className="sr-only print:not-sr-only">
        {tekst(false)}
      </p>
      <div
        className={cn(BALK, "relative print:hidden", !isVandaag && "border-waarschuwing bg-[color-mix(in_srgb,var(--waarschuwing)_14%,var(--card))]")}
      >
        <div className="flex items-center">
          {basisUrl ? (
            <>
              {stap(verschuif(datum, -1), PIJL, <ChevronLeft aria-hidden className="size-6" />, "Vorige dag")}
              <button type="button" onClick={open} aria-label={`${tekst(false)}. Andere datum kiezen`} className={cn(MIDDEN, "hover:bg-secondary")}>
                {midden}
              </button>
              {stap(verschuif(datum, 1), PIJL, <ChevronRight aria-hidden className="size-6" />, "Volgende dag")}
            </>
          ) : (
            <p className={MIDDEN}>{midden}</p>
          )}
        </div>
        {!isVandaag && (
          <div className="mt-1 flex items-center gap-3 border-t border-waarschuwing/40 px-3 pt-1 text-sm">
            <p className="flex min-h-12 flex-1 items-center">{zin}</p>
            {basisUrl && stap(vandaag, cn(buttonVariants({ variant: "outline" }), "-mr-3 px-4", FOCUS), "Naar vandaag")}
          </div>
        )}
        {basisUrl && (
          <input
            ref={veld}
            type="date"
            tabIndex={-1}
            aria-hidden
            max={toekomst ? undefined : vandaag}
            value={datum}
            onChange={(e) => e.target.value && ga(e.target.value)}
            className="pointer-events-none absolute top-12 left-1/2 h-0 w-0 opacity-0 [color-scheme:dark]"
          />
        )}
      </div>
    </div>
  );
}
