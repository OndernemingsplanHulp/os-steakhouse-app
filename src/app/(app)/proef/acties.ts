"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { auth } from "@/kern/auth/auth";
import { GeenToegangFout } from "@/kern/rechten";
import { maakItem } from "@/modules/proef/service";

export type ActieResultaat = { fout: string | null };

/** Server action: nieuw proefitem. De service controleert rechten opnieuw (ook bij directe aanroep). */
export async function maakProefItemActie(_vorige: ActieResultaat, formData: FormData): Promise<ActieResultaat> {
  const sessie = await auth.api.getSession({ headers: await headers() });
  if (!sessie || sessie.user.twoFactorEnabled !== true) return { fout: "Geen toegang" };
  try {
    const bestand = formData.get("bestand");
    await maakItem(sessie.user.id, {
      vestigingId: String(formData.get("vestigingId") ?? ""),
      titel: String(formData.get("titel") ?? ""),
      bestand:
        bestand instanceof File && bestand.size > 0
          ? { naam: bestand.name, type: bestand.type, data: new Uint8Array(await bestand.arrayBuffer()) }
          : undefined,
    });
  } catch (fout) {
    if (fout instanceof GeenToegangFout) return { fout: "Geen toegang" };
    if (fout instanceof ZodError) return { fout: fout.issues[0]?.message ?? "Ongeldige invoer" };
    return { fout: "Er ging iets mis" };
  }
  revalidatePath("/proef");
  return { fout: null };
}
