import type { ReactNode } from "react";
import { cn } from "./utils";

/** Paginatitel: 34 px, op de telefoon 28. */
export const TITEL = "text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]";

/** Breedte en zijmarge: elke pagina 768 px; alleen de tabellen in Beheer (weeklijst, formulier) 1280. */
const BREEDTE = {
  standaard: "mx-auto w-full max-w-208 px-4 sm:px-8",
  breed: "mx-auto w-full max-w-336 px-4 sm:px-8",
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

/** Inhoudsvlak onder de werkbalk: de enige plek voor paginamarges (docs/ontwerp/STIJLREGELS.md). */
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
        "flex flex-1 flex-col gap-6 pt-4 pb-12 sm:pt-6",
        breed ? BREEDTE.breed : BREEDTE.standaard,
        className,
      )}
    >
      {children}
    </main>
  );
}
