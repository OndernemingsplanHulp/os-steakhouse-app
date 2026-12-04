import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./client";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Voert databasewerk uit namens een gebruiker. Zet `app.gebruiker_id` transactie-lokaal,
 * zodat de RLS-policies weten wie er vraagt. Zonder deze context geven RLS-tabellen niets terug.
 */
export async function withGebruiker<T>(gebruikerId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!gebruikerId) throw new Error("withGebruiker: gebruikerId ontbreekt.");
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.gebruiker_id', ${gebruikerId}, true)`);
    return fn(tx);
  });
}
