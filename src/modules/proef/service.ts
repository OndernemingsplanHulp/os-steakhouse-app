/**
 * TIJDELIJK (M0): autorisatieproef. Model voor het handboek in M1:
 * lezen per vestiging, schrijven alleen beheerder, bestanden alleen na rechtencontrole.
 * Elke functie controleert rechten in code (laag 1) en loopt via withGebruiker (laag 2: RLS).
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { proefBijlage, proefItem, vestiging } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { standaardOpslag, type Opslag } from "@/kern/opslag";
import { GeenToegangFout, toegestaneVestigingen, vereisRecht } from "@/kern/rechten";
import { rolToewijzingen } from "@/kern/rechten/toewijzingen";

export const TOEGESTANE_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"] as const;
export const MAX_BESTAND = 20 * 1024 * 1024;

const nieuwItemSchema = z.object({
  vestigingId: z.uuid(),
  titel: z.string().trim().min(1, "Titel is verplicht.").max(200),
  bestand: z
    .object({
      naam: z.string().trim().min(1).max(200),
      type: z.enum(TOEGESTANE_TYPES, { error: "Bestandstype niet toegestaan." }),
      data: z.instanceof(Uint8Array).refine((d) => d.byteLength <= MAX_BESTAND, "Bestand is groter dan 20 MB."),
    })
    .optional(),
});
/** Onvertrouwde invoer; wordt in `maakItem` met Zod gevalideerd. */
export type NieuwItem = {
  vestigingId: string;
  titel: string;
  bestand?: { naam: string; type: string; data: Uint8Array };
};

export type ProefItemWeergave = {
  id: string;
  titel: string;
  vestigingId: string;
  vestigingNaam: string;
  bijlagen: { id: string; bestandsnaam: string }[];
};

/** Items die de gebruiker mag zien, met bijlagen. */
export async function lijstItems(gebruikerId: string): Promise<ProefItemWeergave[]> {
  return withGebruiker(gebruikerId, async (tx) => {
    const bereik = toegestaneVestigingen(await rolToewijzingen(tx, gebruikerId), "proef.bekijken");
    if (bereik !== "alle" && bereik.length === 0) return [];

    const items = await tx
      .select({
        id: proefItem.id,
        titel: proefItem.titel,
        vestigingId: proefItem.vestigingId,
        vestigingNaam: vestiging.naam,
      })
      .from(proefItem)
      .innerJoin(vestiging, eq(vestiging.id, proefItem.vestigingId))
      .where(bereik === "alle" ? undefined : inArray(proefItem.vestigingId, bereik))
      .orderBy(asc(vestiging.naam), asc(proefItem.aangemaaktOp));

    const ids = items.map((i) => i.id);
    const bijlagen = ids.length
      ? await tx
          .select({ id: proefBijlage.id, itemId: proefBijlage.proefItemId, bestandsnaam: proefBijlage.bestandsnaam })
          .from(proefBijlage)
          .where(inArray(proefBijlage.proefItemId, ids))
      : [];

    return items.map((i) => ({
      ...i,
      bijlagen: bijlagen.filter((b) => b.itemId === i.id).map(({ id, bestandsnaam }) => ({ id, bestandsnaam })),
    }));
  });
}

/** Vestigingen waarvoor de gebruiker items mag aanmaken (voor het formulier). */
export async function vestigingenVoorBewerken(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const bereik = toegestaneVestigingen(await rolToewijzingen(tx, gebruikerId), "proef.bewerken");
    if (bereik !== "alle" && bereik.length === 0) return [];
    return tx
      .select({ id: vestiging.id, naam: vestiging.naam })
      .from(vestiging)
      .where(bereik === "alle" ? eq(vestiging.actief, true) : inArray(vestiging.id, bereik))
      .orderBy(asc(vestiging.naam));
  });
}

/** Nieuw item (alleen beheerder). Bestand wordt pas bewaard nadat de rechten zijn gecontroleerd. */
export async function maakItem(
  gebruikerId: string,
  invoer: NieuwItem,
  opslag: Opslag = standaardOpslag(),
): Promise<{ id: string }> {
  const { vestigingId, titel, bestand } = nieuwItemSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "proef.bewerken", vestigingId);
    const [item] = await tx
      .insert(proefItem)
      .values({ vestigingId, titel, aangemaaktDoor: gebruikerId })
      .returning({ id: proefItem.id });
    if (!item) throw new Error("Item niet aangemaakt.");
    if (bestand) {
      const sleutel = randomUUID();
      await tx.insert(proefBijlage).values({
        proefItemId: item.id,
        vestigingId,
        opslagSleutel: sleutel,
        bestandsnaam: bestand.naam.replace(/[^\p{L}\p{N} ._-]/gu, "_"),
        mimeType: bestand.type,
        grootte: bestand.data.byteLength,
        geuploadDoor: gebruikerId,
      });
      await opslag.bewaar(sleutel, bestand.data);
    }
    return item;
  });
}

/**
 * Bijlage ophalen voor download. Niet gevonden of geen recht → altijd `GeenToegangFout`,
 * zodat niet te achterhalen is of een id bestaat.
 */
export async function haalBijlage(gebruikerId: string, bijlageId: string, opslag: Opslag = standaardOpslag()) {
  const id = z.uuid().safeParse(bijlageId);
  if (!id.success) throw new GeenToegangFout();
  return withGebruiker(gebruikerId, async (tx) => {
    const [bijlage] = await tx.select().from(proefBijlage).where(eq(proefBijlage.id, id.data));
    if (!bijlage) throw new GeenToegangFout();
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "proef.bekijken", bijlage.vestigingId);
    return {
      bestandsnaam: bijlage.bestandsnaam,
      mimeType: bijlage.mimeType,
      data: await opslag.lees(bijlage.opslagSleutel),
    };
  });
}
