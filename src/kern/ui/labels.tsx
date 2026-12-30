import { cn } from "@/kern/ui/utils";

/** Label "Algemeen" of de vestigingsnaam — altijd tekst, nooit alleen kleur (SPEC §10.1). */
export function BereikLabel({ vestigingNaam, className }: { vestigingNaam: string | null; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        vestigingNaam ? "border-messing/70 text-messing" : "border-border text-muted-foreground",
        className,
      )}
    >
      {vestigingNaam ?? "Algemeen"}
    </span>
  );
}

const STATUS_STIJL = {
  concept: "border-waarschuwing/70 text-waarschuwing",
  gepubliceerd: "border-succes/70 text-succes",
  gearchiveerd: "border-border text-muted-foreground",
  verborgen: "border-muted-foreground text-foreground",
} as const;
const STATUS_TEKST = { concept: "Concept", gepubliceerd: "Gepubliceerd", gearchiveerd: "Verwijderd", verborgen: "Verborgen" } as const;

export function StatusLabel({ status }: { status: keyof typeof STATUS_STIJL }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-dashed px-2 py-0.5 text-xs font-medium",
        STATUS_STIJL[status],
      )}
    >
      {STATUS_TEKST[status]}
    </span>
  );
}
