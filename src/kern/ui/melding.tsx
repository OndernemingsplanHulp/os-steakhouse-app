import type { ReactNode } from "react";
import { cn } from "@/kern/ui/utils";

const SOORT = {
  fout: "border-destructive/50 bg-destructive/10 text-destructive",
  waarschuwing: "border-waarschuwing/50 bg-waarschuwing/10 text-waarschuwing",
  gelukt: "border-succes/50 bg-succes/10 text-succes",
} as const;

/** Meldingsvak: fout, waarschuwing of gelukt; overal hetzelfde. */
export function Melding({ soort, children, className }: { soort: keyof typeof SOORT; children: ReactNode; className?: string }) {
  return (
    <div role={soort === "fout" ? "alert" : "status"} className={cn("rounded-xl border p-3", SOORT[soort], className)}>
      {children}
    </div>
  );
}

/** Lege lijst: een kaart met één zin. */
export function Leeg({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-card p-4 text-muted-foreground sm:p-6">{children}</p>;
}
