"use server";
/**
 * Server actions van het handboek. Elke actie: ingelogd? → service (die zelf de rechten
 * controleert, ook bij een directe aanroep) → paden verversen. Fouten als veilige melding.
 */
import { revalidatePath } from "next/cache";
import { actieGebruiker } from "@/kern/auth/sessie";
import { vereisOnderdeel } from "@/kern/tegels";
import { foutMelding } from "@/kern/fouten";
import { publiceerImport } from "@/modules/handboek/import/service";
import * as handboek from "@/modules/handboek/service";

export type Uitkomst<T = null> = { ok: true; data: T } | { ok: false; fout: string };

async function voerUit<T>(fn: (gebruikerId: string) => Promise<T>): Promise<Uitkomst<T>> {
  const gebruiker = await actieGebruiker();
  if (!gebruiker) return { ok: false, fout: "Geen toegang." };
  try {
    await vereisOnderdeel(gebruiker.id, "handboek"); // verborgen onderdeel (SPEC §13.29)
    const data = await fn(gebruiker.id);
    revalidatePath("/", "layout"); // leesscherm én Beheer
    return { ok: true, data };
  } catch (fout) {
    return { ok: false, fout: foutMelding(fout) };
  }
}

type Richting = "omhoog" | "omlaag";

export async function maakHoofdstukActie(invoer: handboek.HoofdstukInvoer) {
  return voerUit((g) => handboek.maakHoofdstuk(g, invoer));
}
export async function wijzigHoofdstukActie(id: string, invoer: handboek.HoofdstukInvoer) {
  return voerUit((g) => handboek.wijzigHoofdstuk(g, id, invoer).then(() => null));
}
export async function verplaatsHoofdstukActie(id: string, richting: Richting) {
  return voerUit((g) => handboek.verplaatsHoofdstuk(g, id, richting).then(() => null));
}
/** Archiveren bestaat niet meer (verbergen, BESLUITEN 2026-12-14); oude archiefstukken terugzetten kan nog. */
export async function terugUitArchiefHoofdstukActie(id: string) {
  return voerUit((g) => handboek.zetHoofdstukGearchiveerd(g, id, false).then(() => null));
}

export async function maakPaginaActie(invoer: {
  hoofdstukId: string;
  vestigingId: string | null;
  titel: string;
}) {
  return voerUit((g) => handboek.maakPagina(g, invoer));
}
export async function slaPaginaOpActie(
  id: string,
  invoer: { titel: string; inhoudJson: string; basisVersie: number },
) {
  // Inhoud gaat als JSON-tekst over de lijn: zo komt er gegarandeerd gewone data aan (de Zod-check volgt in de service).
  let inhoud: unknown;
  try {
    inhoud = JSON.parse(String(invoer.inhoudJson));
  } catch {
    return { ok: false, fout: "Ongeldige inhoud." } as const;
  }
  return voerUit((g) =>
    handboek.slaPaginaOp(g, id, {
      titel: invoer.titel,
      inhoud,
      basisVersie: invoer.basisVersie,
    } as Parameters<typeof handboek.slaPaginaOp>[2]),
  );
}
export async function publiceerActie(id: string, versieId: string, goedgekeurd: boolean) {
  return voerUit((g) => handboek.publiceer(g, id, versieId, goedgekeurd).then(() => null));
}
export async function trekInActie(id: string) {
  return voerUit((g) => handboek.trekIn(g, id).then(() => null));
}
export async function herstelActie(id: string, versieId: string) {
  return voerUit((g) => handboek.herstel(g, id, versieId));
}
export async function wijzigPaginaInstellingenActie(
  id: string,
  invoer: { hoofdstukId: string; vestigingId: string | null },
) {
  return voerUit((g) => handboek.wijzigPaginaInstellingen(g, id, invoer).then(() => null));
}
export async function verplaatsPaginaActie(id: string, richting: Richting) {
  return voerUit((g) => handboek.verplaatsPagina(g, id, richting).then(() => null));
}
/** Verwijderen (alleen beheerder; een hoofdstuk neemt zijn pagina's mee). */
export async function verwijderHoofdstukActie(id: string) {
  return voerUit((g) => handboek.verwijder(g, { hoofdstukken: [id] }));
}

export async function terugUitArchiefPaginaActie(id: string) {
  return voerUit((g) => handboek.zetPaginaGearchiveerd(g, id, false).then(() => null));
}
export async function publiceerImportActie(goedgekeurd: boolean) {
  return voerUit((g) => publiceerImport(g, goedgekeurd));
}
