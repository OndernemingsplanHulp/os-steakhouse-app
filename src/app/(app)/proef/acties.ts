"use server";
import { revalidatePath } from "next/cache";
import { actieGebruiker } from "@/kern/auth/sessie";
import { foutMelding } from "@/kern/fouten";
import { maakItem } from "@/modules/proef/service";

export type ActieResultaat = { fout: string | null };

/** Server action: nieuw proefitem. De service controleert rechten opnieuw (ook bij directe aanroep). */
export async function maakProefItemActie(_vorige: ActieResultaat, formData: FormData): Promise<ActieResultaat> {
  const gebruiker = await actieGebruiker();
  if (!gebruiker) return { fout: "Geen toegang" };
  try {
    const bestand = formData.get("bestand");
    await maakItem(gebruiker.id, {
      vestigingId: String(formData.get("vestigingId") ?? ""),
      titel: String(formData.get("titel") ?? ""),
      bestand:
        bestand instanceof File && bestand.size > 0
          ? { naam: bestand.name, type: bestand.type, data: new Uint8Array(await bestand.arrayBuffer()) }
          : undefined,
    });
  } catch (fout) {
    return { fout: foutMelding(fout) };
  }
  revalidatePath("/proef");
  return { fout: null };
}
