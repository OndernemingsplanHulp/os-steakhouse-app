import "server-only";
import { ZodError } from "zod";
import { GebruikersFout, foutMelding } from "@/kern/fouten";
import { GeenToegangFout } from "@/kern/rechten";

/** Zet fouten om naar een generiek antwoord, zonder interne details te lekken. */
export function foutAntwoord(fout: unknown): Response {
  const melding = foutMelding(fout);
  if (fout instanceof GeenToegangFout) return Response.json({ fout: "Geen toegang" }, { status: 403 });
  if (fout instanceof ZodError) return Response.json({ fout: melding }, { status: 400 });
  if (fout instanceof GebruikersFout) return Response.json({ fout: melding }, { status: 409 });
  return Response.json({ fout: "Er ging iets mis" }, { status: 500 });
}
