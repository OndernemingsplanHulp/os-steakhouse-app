import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/kern/ui/utils";

const SOORT = {
  fout: { vak: "border-destructive bg-destructive/10", icoon: "text-destructive", Icoon: CircleAlert },
  waarschuwing: { vak: "border-waarschuwing bg-waarschuwing/10", icoon: "text-waarschuwing", Icoon: TriangleAlert },
  gelukt: { vak: "border-succes bg-succes/10", icoon: "text-succes", Icoon: CircleCheck },
} as const;
type Soort = keyof typeof SOORT;

/** Icoon in de kleur van de stand; ook los te gebruiken voor een korte regel. */
export function MeldingIcoon({ soort, className }: { soort: Soort; className?: string }) {
  const { icoon, Icoon } = SOORT[soort];
  return <Icoon aria-hidden className={cn("size-5 shrink-0", icoon, className)} strokeWidth={1.75} />;
}

/** Meldingsvak: rand en icoon in kleur, tekst wit; overal hetzelfde. */
export function Melding({ soort, children, className }: { soort: Soort; children: ReactNode; className?: string }) {
  return (
    <div role={soort === "fout" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl border p-3", SOORT[soort].vak, className)}>
      <MeldingIcoon soort={soort} className="mt-0.5" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Foutregel onder een veld: icoon en tekst in de foutkleur. */
export function Foutregel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="flex w-full items-center gap-2 text-sm text-destructive">
      <MeldingIcoon soort="fout" className="size-4" />
      <span>{children}</span>
    </p>
  );
}

/** Lege lijst: een kaart met één zin. */
export function Leeg({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-card p-4 text-muted-foreground sm:p-6">{children}</p>;
}
