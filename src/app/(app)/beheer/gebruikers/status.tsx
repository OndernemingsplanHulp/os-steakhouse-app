import type { GebruikerStatus } from "@/kern/gebruikers/service";
import { KleurLabel } from "@/kern/ui/labels";

/** Alleen tonen wat afwijkt; een gewoon actief account heeft geen label nodig. */
export function StatusLabel({ status, linkTot }: { status: GebruikerStatus; linkTot: Date | null }) {
  if (status === "actief") return null;
  const tekst = { wacht: linkTot ? "Wacht op wachtwoord" : "Link verlopen", geblokkeerd: "Tijdelijk geblokkeerd", uitgezet: "Uitgezet" }[status];
  return <KleurLabel kleur={status === "uitgezet" ? "grijs" : "waarschuwing"}>{tekst}</KleurLabel>;
}
