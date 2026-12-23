"use server";
/** Accounts beheren. De kernfuncties controleren rechten (alleen beheerder) en invoer. */
import { revalidatePath } from "next/cache";
import { actieGebruiker } from "@/kern/auth/sessie";
import { foutMelding } from "@/kern/fouten";
import * as service from "@/kern/gebruikers/service";

export type Uitkomst<T> = { ok: true; data: T } | { ok: false; fout: string };

async function voerUit<T>(fn: (gebruikerId: string) => Promise<T>): Promise<Uitkomst<T>> {
  const gebruiker = await actieGebruiker();
  if (!gebruiker) return { ok: false, fout: "Geen toegang." };
  try {
    const data = await fn(gebruiker.id);
    revalidatePath("/beheer", "layout");
    return { ok: true, data };
  } catch (fout) {
    return { ok: false, fout: foutMelding(fout) };
  }
}

export async function maakGebruikerActie(invoer: service.GebruikerInvoer) {
  return voerUit((g) => service.maakGebruiker(g, invoer));
}
export async function wijzigGebruikerActie(id: string, invoer: service.GebruikerInvoer) {
  return voerUit((g) => service.wijzigGebruiker(g, id, invoer));
}
export async function maakLinkActie(id: string) {
  return voerUit((g) => service.maakWachtwoordLink(g, id));
}
export async function zetAanActie(id: string, aan: boolean) {
  return voerUit((g) => service.zetGebruikerAan(g, id, aan === true));
}
export async function hefBlokkadeOpActie(id: string) {
  return voerUit((g) => service.hefBlokkadeOp(g, id));
}
export async function resetTweeStapsActie(id: string) {
  return voerUit((g) => service.resetTweeStaps(g, id));
}
