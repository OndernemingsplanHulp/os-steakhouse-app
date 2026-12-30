import type { ReactNode } from "react";
import { cn } from "./utils";

/** Paginatitel: goud, 34 px, op de telefoon 28. Eén per scherm. */
export const TITEL = "text-[28px] leading-tight font-bold tracking-tight text-messing sm:text-[34px]";

/**
 * Breedte en plek: elke pagina 768 px, alleen de tabellen in Beheer (weeklijst, formulier) 1280. Midden in de
 * ruimte naast de linkerkolom; beweegt dus mee als die smaller, breder of dicht gaat.
 */
const BREEDTE = {
  standaard: "mx-auto w-full max-w-208",
  breed: "mx-auto w-full max-w-336",
} as const;

/** Grote titel bovenaan de inhoud (Apple HIG "large title"), in de huisstijl. */
export function Paginakop({
  titel,
  onder,
  acties,
}: {
  titel: string;
  onder?: ReactNode;
  acties?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className={TITEL}>{titel}</h1>
        {onder}
      </div>
      {acties && <div className="flex flex-wrap gap-2">{acties}</div>}
    </div>
  );
}

/** Inhoudsvlak onder de werkbalk: de enige plek voor paginamarges (docs/ontwerp/STIJLBOEK.md). */
export function Inhoudsvlak({
  children,
  breed,
  className,
}: {
  children: ReactNode;
  breed?: boolean;
  className?: string;
}) {
  return (
    <main
      className={cn(
        // --zijmarge: smaller naast een linkerkolom op tablet (ZijbalkSchil). clip: een vaste onderbalk mag tot de rand van het vlak lopen, maar niet verder.
        "flex flex-1 flex-col gap-6 px-4 sm:px-[var(--zijmarge,2rem)] pt-4 pb-12 sm:pt-6 md:max-lg:overflow-x-clip",
        breed ? BREEDTE.breed : BREEDTE.standaard,
        className,
      )}
    >
      {children}
    </main>
  );
}
