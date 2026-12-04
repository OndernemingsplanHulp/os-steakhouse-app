import "server-only";
import { withGebruiker } from "@/kern/db/withGebruiker";
import type { RolToewijzing } from "./index";
import { rolToewijzingen } from "./toewijzingen";

/** Rol-toewijzingen van de ingelogde gebruiker (eigen transactie via de wrapper). */
export function mijnToewijzingen(gebruikerId: string): Promise<RolToewijzing[]> {
  return withGebruiker(gebruikerId, (tx) => rolToewijzingen(tx, gebruikerId));
}
