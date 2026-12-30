import "server-only";
import { eq } from "drizzle-orm";
import { handboekBestand } from "@/kern/db/schema";
import type { Tx } from "@/kern/db/withGebruiker";

/**
 * Bestandsopslag achter een interface (SPEC §9.4). De inhoud staat in de database: zo zit hij in
 * dezelfde transactie, afscherming (RLS) en back-up als de rest, en is er geen aparte opslagdienst
 * nodig. Downloaden gaat altijd via een route met rechtencontrole.
 */
export interface Opslag {
  bewaar(tx: Tx, sleutel: string, data: Uint8Array): Promise<void>;
  lees(tx: Tx, sleutel: string): Promise<Uint8Array>;
}

/** De bijbehorende rij in handboek_bijlage moet al bestaan (foreign key en RLS). */
export const standaardOpslag: Opslag = {
  async bewaar(tx, sleutel, data) {
    await tx.insert(handboekBestand).values({ sleutel, data });
  },
  async lees(tx, sleutel) {
    const [r] = await tx.select({ data: handboekBestand.data }).from(handboekBestand).where(eq(handboekBestand.sleutel, sleutel));
    if (!r) throw new Error("Bestand ontbreekt in de opslag.");
    return r.data;
  },
};
