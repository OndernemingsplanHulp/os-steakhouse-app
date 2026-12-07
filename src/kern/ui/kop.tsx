import type { ReactNode } from "react";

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
        <h1 className="text-[28px] leading-tight sm:text-[34px] font-bold tracking-tight">{titel}</h1>
        {onder}
      </div>
      {acties && <div className="flex flex-wrap gap-2">{acties}</div>}
    </div>
  );
}

/** Inhoudsvlak onder de werkbalk: gecentreerd, ruime marges, rustig. */
export function Inhoudsvlak({ children, smal }: { children: ReactNode; smal?: boolean }) {
  return (
    <main
      className={`mx-auto flex w-full flex-1 flex-col gap-6 px-4 pt-2 pb-14 sm:px-12 ${smal ? "max-w-3xl" : "max-w-7xl"}`}
    >
      {children}
    </main>
  );
}
