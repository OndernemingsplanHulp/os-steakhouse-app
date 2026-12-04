import type { ReactNode } from "react";

/** Paginakop in huisstijl: hoofdletters met wat letterafstand (SPEC §9.7). */
export function Paginakop({ titel, onder, acties }: { titel: string; onder?: ReactNode; acties?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-wide uppercase sm:text-3xl">{titel}</h1>
        {onder}
      </div>
      {acties && <div className="flex flex-wrap gap-2">{acties}</div>}
    </div>
  );
}
