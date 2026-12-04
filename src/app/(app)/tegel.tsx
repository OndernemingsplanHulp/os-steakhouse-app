import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/kern/ui/utils";

export type TegelGegevens = {
  titel: string;
  omschrijving: string;
  icoon: LucideIcon;
  /** Zonder href: onderdeel bestaat nog niet en wordt als "binnenkort" getoond. */
  href?: string;
  extern?: boolean;
  tijdelijk?: boolean;
};

const basis =
  "flex min-h-36 flex-col gap-3 rounded-2xl border border-border bg-card p-5 text-left transition-colors";

/** Grote tegel op het startscherm (SPEC §10.4). */
export function Tegel({ titel, omschrijving, icoon: Icoon, href, extern, tijdelijk }: TegelGegevens) {
  const inhoud = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Icoon aria-hidden className={cn("size-8", href ? "text-messing" : "text-muted-foreground")} />
        {!href && (
          <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
            Binnenkort
          </span>
        )}
        {tijdelijk && (
          <span className="rounded-md border border-dashed border-messing/60 px-2 py-0.5 text-xs text-messing">
            Tijdelijk
          </span>
        )}
      </div>
      <div>
        <h2 className="text-xl font-semibold">{titel}</h2>
        <p className="mt-1 text-muted-foreground">{omschrijving}</p>
      </div>
    </>
  );

  if (!href) {
    return (
      <div className={cn(basis, "opacity-60")} aria-disabled="true" data-testid="tegel">
        {inhoud}
      </div>
    );
  }
  return (
    <Link
      href={href}
      data-testid="tegel"
      className={cn(
        basis,
        "hover:border-messing/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
      )}
      {...(extern ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {inhoud}
    </Link>
  );
}
