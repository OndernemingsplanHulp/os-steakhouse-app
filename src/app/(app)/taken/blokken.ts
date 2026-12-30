import type { LijstStand } from "@/modules/registraties/taken-service";

type Lijst = Pick<LijstStand, "moment" | "voorMorgen">;
export type Blok<L = LijstStand> = { naam: "Openen" | "Voorbereiden" | "Sluiten"; lijsten: L[] };

/** Melding van de geopende lijst aan de linkerkolom: zoveel regels zijn nu klaar. */
export const STAND_GEWIJZIGD = "taken-stand";
export type StandGewijzigd = { id: string; klaar: number };

/** Werk voor morgen (uithalen, bestellen) is voorbereiding, ook als het aan het eind van de dag gebeurt. */
const blokVan = (l: Lijst): Blok["naam"] => (l.voorMorgen || l.moment === "overdag" ? "Voorbereiden" : l.moment === "opening" ? "Openen" : "Sluiten");

/** Lijsten van één afdeling in blokken; `null` bij minder dan vier lijsten (dan is een gewoon rijtje duidelijker). */
export function inBlokken<L extends Lijst>(lijsten: L[]): Blok<L>[] | null {
  if (lijsten.length < 4) return null;
  return (["Openen", "Voorbereiden", "Sluiten"] as const)
    .map((naam) => ({ naam, lijsten: lijsten.filter((l) => blokVan(l) === naam) }))
    .filter((b) => b.lijsten.length > 0);
}

/** Volgorde zoals in de linkerkolom: Front of house eerst, per afdeling in de volgorde van de blokken. */
export function opVolgorde<L extends Lijst & Pick<LijstStand, "afdeling">>(lijsten: L[]): L[] {
  return (["foh", "keuken"] as const).flatMap((a) => {
    const hier = lijsten.filter((l) => l.afdeling === a);
    return inBlokken(hier)?.flatMap((b) => b.lijsten) ?? hier;
  });
}
