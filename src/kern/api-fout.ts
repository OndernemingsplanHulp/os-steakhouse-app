import "server-only";
import { ZodError } from "zod";
import { GeenToegangFout } from "@/kern/rechten";

/** Zet fouten om naar een generiek antwoord, zonder interne details te lekken. */
export function foutAntwoord(fout: unknown): Response {
  if (fout instanceof GeenToegangFout) return Response.json({ fout: "Geen toegang" }, { status: 403 });
  if (fout instanceof ZodError) {
    return Response.json({ fout: fout.issues[0]?.message ?? "Ongeldige invoer" }, { status: 400 });
  }
  console.error("Onverwachte fout in API-route", fout instanceof Error ? fout.name : "onbekend");
  return Response.json({ fout: "Er ging iets mis" }, { status: 500 });
}
