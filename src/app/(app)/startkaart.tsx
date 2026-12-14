import Link from "next/link";
import type { ReactNode } from "react";
import { Clock, ExternalLink } from "lucide-react";
import { cn } from "@/kern/ui/utils";

const focus = "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

/**
 * Hoofdonderdeel op het startscherm (variant 3): icoon, titel en één regel uitleg, gecentreerd.
 * Zonder href is het onderdeel er nog niet: label "Binnenkort" in de hoek, niet klikbaar.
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
        className={cn("mb-2 text-messing [&_svg]:size-7 sm:mb-2.5 sm:[&_svg]:size-8", !href && "opacity-45")}
        aria-hidden
      >
        {icoon}
      </span>
      <h2 className="text-base font-semibold sm:text-xl">{titel}</h2>
      <span className="max-w-[34ch] text-[13px] leading-snug text-muted-foreground sm:text-[15px]">{uitleg}</span>
      {!href && (
        <span className="absolute top-2 right-2 rounded-full border border-border px-2 py-px text-[11px] text-muted-foreground sm:top-3.5 sm:right-3.5 sm:px-2.5 sm:text-xs">
          Binnenkort
        </span>
      )}
    </>
  );
  const basis =
    "relative flex h-full min-h-37 flex-col items-center justify-center gap-1 rounded-2xl bg-card px-2.5 py-4 text-center sm:rounded-[20px] sm:gap-1.5 sm:px-6 sm:py-5";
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

/** Inklokken in Nostradamus (SPEC §10.4): zwart met gouden rand, opent een nieuw tabblad. Zonder href: "Binnenkort". */
export function InklokKnop({ href, vestiging }: { href?: string; vestiging?: string }) {
  const basis =
    "inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-messing px-6 font-semibold text-messing sm:w-auto";
  const icoon = <Clock aria-hidden className="size-5" strokeWidth={2} />;
  if (!href) {
    return (
      <span className={cn(basis, "opacity-60")} aria-disabled="true" data-testid="inklokken" title="Binnenkort">
        {icoon} Inklokken <span className="text-sm font-normal">(binnenkort)</span>
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="inklokken"
      className={cn(basis, "transition-colors hover:bg-messing/12", focus)}
    >
      {icoon} Inklokken{vestiging && ` ${vestiging}`}
      <ExternalLink aria-hidden className="size-4 opacity-80" strokeWidth={2} />
      <span className="sr-only"> (opent Nostradamus in een nieuw tabblad)</span>
    </a>
  );
}
