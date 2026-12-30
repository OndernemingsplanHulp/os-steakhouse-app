import type { ReactNode } from "react";
import { cn } from "@/kern/ui/utils";

const KLEUR = {
  grijs: "border-border text-muted-foreground",
  messing: "border-messing/70 text-messing",
  succes: "border-succes/70 text-succes",
  waarschuwing: "border-waarschuwing/70 text-waarschuwing",
  licht: "border-muted-foreground text-foreground",
} as const;
export type LabelKleur = keyof typeof KLEUR;

/** Rond label met tekst; `stippel` voor een stand die nog kan veranderen. De basis van alle labels. */
export function KleurLabel({ kleur, stippel, className, children }: { kleur: LabelKleur; stippel?: boolean; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex max-w-full shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium", stippel && "border-dashed", KLEUR[kleur], className)}>
      {children}
    </span>
  );
}

/** Label "Algemeen" of de vestigingsnaam — altijd tekst, nooit alleen kleur (SPEC §10.1). */
export function BereikLabel({ vestigingNaam, className }: { vestigingNaam: string | null; className?: string }) {
  return (
    <KleurLabel kleur={vestigingNaam ? "messing" : "grijs"} className={className}>
      {vestigingNaam ?? "Algemeen"}
    </KleurLabel>
  );
}

const STATUS = {
  concept: { kleur: "waarschuwing", tekst: "Concept" },
  wijzigingen: { kleur: "waarschuwing", tekst: "Wijzigingen niet gepubliceerd" },
  gepubliceerd: { kleur: "succes", tekst: "Gepubliceerd" },
  gearchiveerd: { kleur: "grijs", tekst: "Verwijderd" },
  verborgen: { kleur: "licht", tekst: "Verborgen" },
  "via-hoofdstuk": { kleur: "licht", tekst: "Verborgen via hoofdstuk" },
} as const;

export function StatusLabel({ status }: { status: keyof typeof STATUS }) {
  return (
    <KleurLabel kleur={STATUS[status].kleur} stippel>
      {STATUS[status].tekst}
    </KleurLabel>
  );
}
