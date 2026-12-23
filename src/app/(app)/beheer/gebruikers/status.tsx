import type { GebruikerStatus } from "@/kern/gebruikers/service";
import { cn } from "@/kern/ui/utils";

/** Alleen tonen wat afwijkt; een gewoon actief account heeft geen label nodig. */
export function StatusLabel({ status, linkTot }: { status: GebruikerStatus; linkTot: Date | null }) {
  if (status === "actief") return null;
  const tekst = { wacht: linkTot ? "Wacht op wachtwoord" : "Link verlopen", geblokkeerd: "Tijdelijk geblokkeerd", uitgezet: "Uitgezet" }[status];
  return (
    <span className={cn("shrink-0 rounded-full border px-2.5 py-0.5 text-[13px]", status === "uitgezet" ? "border-border text-muted-foreground" : "border-waarschuwing/40 text-waarschuwing")}>
      {tekst}
    </span>
  );
}
