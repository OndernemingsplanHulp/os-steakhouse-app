"use server";
/** Startscherm-instellingen (SPEC §13.29). De kernfuncties controleren rechten en invoer. */
import { revalidatePath } from "next/cache";
import { actieGebruiker } from "@/kern/auth/sessie";
import { foutMelding } from "@/kern/fouten";
import { zetNostradamusLinks, zetTegel, zetVolgorde } from "@/kern/tegels";

type Uitkomst = { ok: true } | { ok: false; fout: string };

async function voerUit(fn: (gebruikerId: string) => Promise<unknown>): Promise<Uitkomst> {
  const gebruiker = await actieGebruiker();
  if (!gebruiker) return { ok: false, fout: "Geen toegang." };
  try {
    await fn(gebruiker.id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (fout) {
    return { ok: false, fout: foutMelding(fout) };
  }
}

export async function zetTegelActie(sleutel: string, verborgenVoor: string[]) {
  return voerUit((g) => zetTegel(g, { sleutel, verborgenVoor } as Parameters<typeof zetTegel>[1]));
}

export async function zetVolgordeActie(vestigingId: string | null, volgorde: string[]) {
  return voerUit((g) => zetVolgorde(g, { vestigingId, volgorde } as Parameters<typeof zetVolgorde>[1]));
}

export async function zetLinksActie(links: { vestigingId: string; url: string }[]) {
  return voerUit((g) => zetNostradamusLinks(g, links));
}
