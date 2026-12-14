"use server";
/**
 * Server actions van Taken & checklists. Elke actie: ingelogd? → service (die zelf rechten en
 * invoer controleert, ook bij een directe aanroep) → paden verversen. Fouten als veilige melding.
 */
import { revalidatePath } from "next/cache";
import { actieGebruiker } from "@/kern/auth/sessie";
import { vereisOnderdeel } from "@/kern/tegels";
import { foutMelding } from "@/kern/fouten";
import { zetFormulierGearchiveerd } from "@/modules/registraties/service";
import * as taken from "@/modules/registraties/taken-service";

export type Uitkomst<T = null> = { ok: true; data: T } | { ok: false; fout: string };

async function voerUit<T>(fn: (gebruikerId: string) => Promise<T>, verversen = true): Promise<Uitkomst<T>> {
  const gebruiker = await actieGebruiker();
  if (!gebruiker) return { ok: false, fout: "Geen toegang." };
  try {
    await vereisOnderdeel(gebruiker.id, "taken"); // verborgen onderdeel (SPEC §13.29)
    const data = await fn(gebruiker.id);
    if (verversen) revalidatePath("/taken", "layout");
    return { ok: true, data };
  } catch (fout) {
    return { ok: false, fout: foutMelding(fout) };
  }
}

type Doel = { vestigingId: string; lijstId: string; versieId: string; datum: string };

// Automatisch bewaren: niet de hele pagina verversen bij elk vinkje.
export async function bewaarRegelActie(d: Doel & { regelId: string; waarde: unknown }) {
  return voerUit((g) => taken.bewaarTaakRegel(g, d), false);
}
export async function bewaarToelichtingActie(d: Doel & { toelichting: string }) {
  return voerUit((g) => taken.bewaarTaakToelichting(g, d), false);
}
export async function rondAfActie(d: Doel & { toelichting?: string }) {
  return voerUit((g) => taken.rondTaakAf(g, d));
}
export async function corrigeerActie(d: { vorigeId: string; regels: unknown; toelichting: string; reden: string }) {
  return voerUit((g) => taken.corrigeerTaak(g, d as Parameters<typeof taken.corrigeerTaak>[1]));
}
export async function maakLijstActie(d: { naam: string; vestigingId: string; type: string; afdeling: string; moment: string }) {
  return voerUit((g) => taken.maakLijst(g, d));
}
export async function publiceerLijstActie(lijstId: string, d: { naam: string; definitieJson: string; basisVersie: number }) {
  let definitie: unknown;
  try {
    definitie = JSON.parse(String(d.definitieJson));
  } catch {
    definitie = undefined;
  }
  return voerUit((g) => taken.publiceerLijst(g, String(lijstId), { naam: String(d.naam), definitie, basisVersie: Number(d.basisVersie) }));
}
/** Archiveren bestaat niet meer (verbergen); oude archiefstukken terugzetten kan nog. */
export async function terugUitArchiefLijstActie(lijstId: string) {
  return voerUit((g) => zetFormulierGearchiveerd(g, String(lijstId), false).then(() => null));
}
