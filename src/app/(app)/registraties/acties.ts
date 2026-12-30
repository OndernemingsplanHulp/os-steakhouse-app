"use server";
/**
 * Server actions van Registraties. Elke actie: ingelogd? → service (die zelf de rechten en de
 * invoer controleert, ook bij een directe aanroep) → paden verversen. Fouten als veilige melding.
 * Waarden en definities gaan als JSON-tekst over de lijn: zo komt er gegarandeerd gewone data aan.
 */
import { revalidatePath } from "next/cache";
import { actieGebruiker } from "@/kern/auth/sessie";
import { vereisOnderdeel } from "@/kern/tegels";
import { foutMelding } from "@/kern/fouten";
import * as registraties from "@/modules/registraties/service";

export type Uitkomst<T = null> = { ok: true; data: T } | { ok: false; fout: string };

async function voerUit<T>(fn: (gebruikerId: string) => Promise<T>, verversen = true): Promise<Uitkomst<T>> {
  const gebruiker = await actieGebruiker();
  if (!gebruiker) return { ok: false, fout: "Geen toegang." };
  try {
    await vereisOnderdeel(gebruiker.id, "registraties"); // verborgen onderdeel (SPEC §13.29)
    const data = await fn(gebruiker.id);
    if (verversen) revalidatePath("/registraties", "layout");
    return { ok: true, data };
  } catch (fout) {
    return { ok: false, fout: foutMelding(fout) };
  }
}

function leesJson(tekst: unknown): unknown {
  try {
    return JSON.parse(String(tekst));
  } catch {
    return undefined;
  }
}

type Invul = { vestigingId: string; formulierId: string; versieId: string; datum: string; waardenJson: string; basis: Date | null };
const naarInvoer = (i: Invul): registraties.InvulInvoer => ({
  vestigingId: String(i.vestigingId),
  formulierId: String(i.formulierId),
  versieId: String(i.versieId),
  datum: String(i.datum),
  waarden: leesJson(i.waardenJson),
  basis: i.basis ?? null,
});

/** Automatisch bewaren: alleen bij een nieuw concept de pagina verversen (titel en linkerkolom). */
export async function slaConceptOpActie(i: Invul) {
  return voerUit((g) => registraties.slaConceptOp(g, naarInvoer(i)), i.basis === null);
}
export async function rondAfActie(i: Invul) {
  return voerUit((g) => registraties.rondAf(g, naarInvoer(i)));
}
export async function verwijderConceptActie(i: { vestigingId: string; formulierId: string; datum: string }) {
  return voerUit((g) => registraties.verwijderConcept(g, i));
}
export async function corrigeerActie(i: { vorigeId: string; waardenJson: string; reden: string }) {
  return voerUit((g) =>
    registraties.corrigeer(g, { vorigeId: String(i.vorigeId), waarden: leesJson(i.waardenJson), reden: String(i.reden) }),
  );
}
export async function maakFormulierActie(i: { naam: string; vestigingId: string | null }) {
  return voerUit((g) => registraties.maakFormulier(g, i));
}
export async function publiceerFormulierActie(id: string, i: { naam: string; definitieJson: string; basisVersie: number }) {
  return voerUit((g) =>
    registraties.publiceerFormulier(g, String(id), {
      naam: String(i.naam),
      definitie: leesJson(i.definitieJson),
      basisVersie: Number(i.basisVersie),
    }),
  );
}
/** Archiveren bestaat niet meer (verbergen); oude archiefstukken terugzetten kan nog. */
export async function terugUitArchiefFormulierActie(id: string) {
  return voerUit((g) => registraties.zetFormulierGearchiveerd(g, String(id), false).then(() => null));
}
