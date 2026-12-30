import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/kern/ui/utils";

/**
 * Tegel (ontwerp A): horizontaal blok met alleen icoon + titel. Zonder href is het onderdeel
 * er nog niet: gedimd, niet klikbaar, en voor schermlezers "binnenkort".
 */
export function Tegel({
  titel,
  icoon,
  href,
  extern,
  onder,
}: {
  titel: string;
  /** Korte status onder de titel, bijv. "Vandaag afgerond". */
  onder?: string;
  icoon: ReactNode;
  href?: string;
  extern?: boolean;
}) {
  const basis =
    "flex h-full min-h-22 items-center gap-4 rounded-2xl bg-card px-4 py-4 text-left text-lg font-semibold transition-colors sm:px-6";
  const inhoud = (
    <>
      <span className="text-messing [&_svg]:size-7" aria-hidden>
        {icoon}
      </span>
      <span className="flex min-w-0 flex-col">
        <h2 className="line-clamp-2 min-w-0 leading-snug">{titel}</h2>
        {onder && <span className="truncate text-sm font-normal text-muted-foreground">{onder}</span>}
      </span>
    </>
  );
  if (!href) {
    return (
      <div
        className={cn(basis, "opacity-40")}
        aria-disabled="true"
        title="Binnenkort"
        data-testid="tegel"
      >
        {inhoud}
        <span className="sr-only">(binnenkort)</span>
      </div>
    );
  }
  return (
    <Link
      href={href}
      data-testid="tegel"
      className={cn(
        basis,
        "hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
      )}
      {...(extern ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {inhoud}
    </Link>
  );
}

/** Raster van tegels: naast elkaar en samen altijd de volle breedte van het inhoudsvlak. */
export function Tegels({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label}>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(15.5rem,1fr))] gap-4">{children}</ul>
    </nav>
  );
}
