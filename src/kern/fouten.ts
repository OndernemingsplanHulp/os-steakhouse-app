import { z, ZodError } from "zod";
import { GeenToegangFout } from "@/kern/rechten";

// Standaardmeldingen van Zod in het Nederlands (UI-taal).
z.config(z.locales.nl());

/** Fout met een melding die de gebruiker mag zien (bijv. "Hoofdstuk is niet leeg"). */
export class GebruikersFout extends Error {
  constructor(melding: string) {
    super(melding);
    this.name = "GebruikersFout";
  }
}

/** Vertaalt een fout naar een veilige Nederlandse melding voor in het scherm. */
export function foutMelding(fout: unknown): string {
  if (fout instanceof GeenToegangFout) return "Geen toegang.";
  if (fout instanceof GebruikersFout) return fout.message;
  if (fout instanceof ZodError) return fout.issues[0]?.message ?? "Ongeldige invoer.";
  console.error("Onverwachte fout", fout instanceof Error ? fout.name : "onbekend");
  return "Er ging iets mis. Probeer het opnieuw.";
}
