import "server-only";
import { paginaWeergave } from "@/modules/handboek/service";
import { registratieVestigingen, vestigingFormulieren } from "@/modules/registraties/service";
import { takenLijst, takenVestigingen } from "@/modules/registraties/taken-service";

/**
 * Waar "Beheer sluiten" heen gaat: dezelfde plek in de gewone app. We vragen het aan dezelfde functies als
 * de gewone schermen, dus de link wijst nooit naar iets wat de gebruiker daar niet kan openen. Bestaat
 * de plek daar niet (concept, verborgen, verwijderd), dan het onderdeel zelf.
 */

type Vestiging = { code: string; naam: string };

/** Zoekt in de vestigingen van de gebruiker, te beginnen bij `voorkeur` (code of naam). */
async function zoekPlek(basis: string, id: string, vestigingen: Vestiging[], voorkeur: string | null | undefined, bestaat: (code: string) => Promise<boolean>) {
  const eerst = vestigingen.find((v) => v.code.toLowerCase() === voorkeur?.toLowerCase() || v.naam === voorkeur);
  for (const v of eerst ? [eerst, ...vestigingen.filter((x) => x !== eerst)] : vestigingen) {
    if (await bestaat(v.code)) return `${basis}/${v.code.toLowerCase()}/${id}`;
  }
  return eerst ? `${basis}/${eerst.code.toLowerCase()}` : basis;
}

export async function appTakenlijst(gebruikerId: string, lijstId: string, voorkeur?: string | null) {
  return zoekPlek("/taken", lijstId, await takenVestigingen(gebruikerId), voorkeur, async (code) => !!(await takenLijst(gebruikerId, code, lijstId)));
}

export async function appFormulier(gebruikerId: string, formulierId: string, voorkeur?: string | null) {
  return zoekPlek("/registraties", formulierId, await registratieVestigingen(gebruikerId), voorkeur, async (code) =>
    !!(await vestigingFormulieren(gebruikerId, code))?.formulieren.some((f) => f.id === formulierId),
  );
}

export async function appPagina(gebruikerId: string, paginaId: string) {
  return (await paginaWeergave(gebruikerId, paginaId)) ? `/handboek/pagina/${paginaId}` : "/handboek";
}
