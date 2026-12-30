"use client";
import { useRef } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/kern/ui/utils";
import { BALK, MIDDEN, PIJL } from "../dagbalk";

/** Maand kiezen in de registratiegeschiedenis, in de vorm van de dagbalk; de lijst past zich meteen aan. */
export function MaandKeuze({ waarde = "", maanden }: { waarde?: string; maanden: { waarde: string; naam: string }[] }) {
  const veld = useRef<HTMLSelectElement>(null);
  // Van nieuw naar oud; vóór de nieuwste maand staan de laatste registraties.
  const keuzes = [{ waarde: "", naam: "Laatste registraties" }, ...maanden];
  const nu = Math.max(0, keuzes.findIndex((m) => m.waarde === waarde));
  const kies = (n: number) => {
    veld.current!.value = keuzes[n]!.waarde;
    veld.current!.form?.requestSubmit();
  };
  return (
    <div role="group" aria-label="Maand kiezen" className={cn(BALK, "flex w-full items-center")}>
      <button type="button" aria-label="Eerdere maand" disabled={nu === keuzes.length - 1} onClick={() => kies(nu + 1)} className={PIJL}>
        <ChevronLeft aria-hidden className="size-6" />
      </button>
      <div className={cn(MIDDEN, "hover:bg-secondary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground")}>
        <CalendarDays aria-hidden className="size-6 shrink-0 text-messing" strokeWidth={1.75} />
        <span aria-hidden className="first-letter:uppercase">
          {keuzes[nu]!.naam}
        </span>
        <select
          ref={veld}
          name="maand"
          aria-label="Maand"
          defaultValue={keuzes[nu]!.waarde}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className="absolute inset-0 w-full cursor-pointer text-base opacity-0 [&_option]:bg-popover"
        >
          {keuzes.map((m) => (
            <option key={m.waarde} value={m.waarde}>
              {m.naam}
            </option>
          ))}
        </select>
      </div>
      <button type="button" aria-label="Latere maand" disabled={nu === 0} onClick={() => kies(nu - 1)} className={PIJL}>
        <ChevronRight aria-hidden className="size-6" />
      </button>
    </div>
  );
}
