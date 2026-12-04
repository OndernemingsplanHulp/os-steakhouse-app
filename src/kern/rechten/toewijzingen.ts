import "server-only";
import { eq } from "drizzle-orm";
import { gebruikerRol } from "@/kern/db/schema";
import type { Tx } from "@/kern/db/withGebruiker";
import type { RolToewijzing } from "./index";

/** Rol-toewijzingen van de gebruiker, gelezen binnen `withGebruiker` (RLS: eigen rijen). */
export async function rolToewijzingen(tx: Tx, gebruikerId: string): Promise<RolToewijzing[]> {
  return tx
    .select({ rol: gebruikerRol.rol, vestigingId: gebruikerRol.vestigingId })
    .from(gebruikerRol)
    .where(eq(gebruikerRol.gebruikerId, gebruikerId));
}
