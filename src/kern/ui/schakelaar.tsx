"use client";
import { cn } from "@/kern/ui/utils";

/** Aan/uit-schakelaar die meteen geldt. `label` is de volledige naam voor hulpmiddelen; `zichtbaarLabel` staat ernaast. */
export function Schakelaar({
  aan,
  zet,
  label,
  zichtbaarLabel,
  disabled,
}: {
  aan: boolean;
  zet: (aan: boolean) => void;
  label: string;
  zichtbaarLabel?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={aan}
      aria-label={label}
      disabled={disabled}
      onClick={() => zet(!aan)}
      className="inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-3 rounded-xl px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 disabled:opacity-50"
    >
      {zichtbaarLabel && <span aria-hidden>{zichtbaarLabel}</span>}
      <span aria-hidden className={cn("flex h-7 w-12 items-center rounded-full border p-0.5 transition-colors", aan ? "border-messing bg-messing" : "border-input bg-transparent")}>
        <span className={cn("size-5 rounded-full transition-transform", aan ? "translate-x-5 bg-background" : "bg-muted-foreground")} />
      </span>
    </button>
  );
}
