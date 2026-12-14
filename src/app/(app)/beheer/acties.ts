"use server";
/**
 * Zichtbaarheid en afvinken vanuit Beheer (SPEC §13.28). De services controleren zelf de rechten
 * (beheerder alles, manager eigen vestiging) en de invoer, ook bij een directe aanroep.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actieGebruiker } from "@/kern/auth/sessie";
import { foutMelding } from "@/kern/fouten";
import { vereisOnderdeel } from "@/kern/tegels";
import { zetHoofdstukVerborgen, zetPaginaVerborgen } from "@/modules/handboek/service";
import { zetFormulierVerborgen } from "@/modules/registraties/service";
import { zetLijstInstelling, zetLijstVolgorde } from "@/modules/registraties/taken-service";

export type BeheerSoort = "lijst" | "formulier" | "hoofdstuk" | "pagina";
type Uitkomst = { ok: true } | { ok: false; fout: string };

const items = z.array(z.object({ soort: z.enum(["lijst", "formulier", "hoofdstuk", "pagina"]), id: z.string() })).min(1).max(500);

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

export async function zetVerborgenActie(invoer: { soort: BeheerSoort; id: string }[], verborgen: boolean) {
  return voerUit(async (g) => {
    const lijst = items.parse(invoer);
    const ONDERDEEL = { lijst: "taken", formulier: "registraties", hoofdstuk: "handboek", pagina: "handboek" } as const;
    for (const o of new Set(lijst.map((x) => ONDERDEEL[x.soort]))) await vereisOnderdeel(g, o);
    const v = z.boolean().parse(verborgen);
    const zet = {
      lijst: zetLijstInstelling,
      formulier: zetFormulierVerborgen,
      hoofdstuk: zetHoofdstukVerborgen,
      pagina: zetPaginaVerborgen,
    } as const;
    for (const s of Object.keys(zet) as BeheerSoort[]) {
      const ids = lijst.filter((x) => x.soort === s).map((x) => x.id);
      if (ids.length) await zet[s](g, { ids, verborgen: v });
    }
  });
}

export async function zetAfvinkenActie(lijstIds: string[], aan: boolean) {
  return voerUit(async (g) => {
    await vereisOnderdeel(g, "taken");
    return zetLijstInstelling(g, { ids: z.array(z.string()).parse(lijstIds), afvinken: z.boolean().parse(aan) });
  });
}

export async function zetLijstVolgordeActie(lijstIds: string[]) {
  return voerUit(async (g) => {
    await vereisOnderdeel(g, "taken");
    return zetLijstVolgorde(g, z.array(z.string()).parse(lijstIds));
  });
}
