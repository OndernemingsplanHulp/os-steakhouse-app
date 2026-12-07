import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { cn } from "@/kern/ui/utils";

const focus = "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

function Binnenkort({ className }: { className?: string }) {
  return (
    <span className={cn("shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground", className)}>
      Binnenkort
    </span>
  );
}

/**
 * Hoofdonderdeel op het startscherm: op de telefoon een rij, vanaf tablet een kaart met icoon,
 * titel en één regel uitleg. Zonder href is het onderdeel er nog niet: label "Binnenkort", niet klikbaar.
 */
export function Startkaart({
  titel,
  uitleg,
  icoon,
  href,
}: {
  titel: string;
  uitleg: string;
  icoon: ReactNode;
  href?: string;
}) {
  const inhoud = (
    <>
      <span
        className={cn("text-messing [&_svg]:size-7 sm:mb-auto sm:pb-5 sm:[&_svg]:size-8", !href && "opacity-45")}
        aria-hidden
      >
        {icoon}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 sm:gap-1.5">
        <h2 className="text-[17px] font-semibold sm:text-[21px]">{titel}</h2>
        <span className="text-sm text-muted-foreground sm:text-[15px]">{uitleg}</span>
      </span>
      {href ? (
        <ChevronRight aria-hidden className="ml-auto size-5 shrink-0 text-muted-foreground/60 sm:hidden" />
      ) : (
        <Binnenkort className="ml-auto sm:absolute sm:top-5 sm:right-5" />
      )}
    </>
  );
  const basis =
    "relative flex h-full min-h-19 items-center gap-4 rounded-2xl bg-card px-4 py-3 sm:min-h-42 sm:flex-col sm:items-start sm:gap-0 sm:rounded-[20px] sm:px-7 sm:py-6";
  if (!href) {
    return (
      <div className={basis} aria-disabled="true" data-testid="tegel">
        {inhoud}
      </div>
    );
  }
  return (
    <Link href={href} data-testid="tegel" className={cn(basis, "transition-colors hover:bg-secondary", focus)}>
      {inhoud}
    </Link>
  );
}

/** Externe snelkoppeling (SPEC §10.4): lage strook onder de kaarten, opent in een nieuw tabblad. */
export function Snelkoppeling({
  titel,
  uitleg,
  icoon,
  href,
}: {
  titel: string;
  uitleg: string;
  icoon: ReactNode;
  href?: string;
}) {
  const inhoud = (
    <>
      <span className="text-muted-foreground [&_svg]:size-6" aria-hidden>
        {icoon}
      </span>
      <span className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2">
        <span className="font-semibold">{titel}</span>
        <span className="text-sm text-muted-foreground">{uitleg}</span>
      </span>
      {href ? (
        <>
          <ExternalLink aria-hidden className="ml-auto size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <span className="sr-only">(opent in een nieuw tabblad)</span>
        </>
      ) : (
        <Binnenkort className="ml-auto" />
      )}
    </>
  );
  const basis = "flex min-h-16 items-center gap-3.5 rounded-2xl bg-card px-5 py-2";
  if (!href) {
    return (
      <div className={basis} aria-disabled="true" data-testid="snelkoppeling">
        {inhoud}
      </div>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="snelkoppeling"
      className={cn(basis, "transition-colors hover:bg-secondary", focus)}
    >
      {inhoud}
    </a>
  );
}
