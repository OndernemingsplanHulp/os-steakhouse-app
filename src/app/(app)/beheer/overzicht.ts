import { cache } from "react";
import { isBeheerder, kan, magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { startscherm, tegelBeheer } from "@/kern/tegels";
import { beheerbareLijsten } from "@/modules/registraties/taken-service";

export type OnderdeelSleutel = "handboek" | "taken" | "registraties" | "gebruikers" | "startscherm";
export type Onderdeel = { sleutel: OnderdeelSleutel; titel: string; href: string; aandacht: number };

/**
 * Welke onderdelen van Beheer deze gebruiker heeft en wat er aandacht nodig heeft: één bron voor de
 * linkerkolom en het overzicht. `null` = mag niets beheren. De schermen controleren hun rechten zelf.
 */
export const beheerOverzicht = cache(async (gebruikerId: string) => {
  const toewijzingen = await mijnToewijzingen(gebruikerId);
  if (!magIetsBeheren(toewijzingen)) return null;
  const beheerder = isBeheerder(toewijzingen);
  const [{ tegels }, tegelInst, lijsten] = await Promise.all([startscherm(gebruikerId), tegelBeheer(gebruikerId), beheerbareLijsten(gebruikerId)]);

  // Met een directe link naar precies die onderdelen. Concepten en verborgen lijsten zijn een bewuste
  // keuze en staan er daarom niet bij.
  const zonderAantallen = lijsten.vestigingen
    .map((v) => ({ ...v, aantal: lijsten.regels.filter((r) => !r.gearchiveerd && r.vestigingId === v.id && !r.verborgen && r.meldingOp.length > 0).length }))
    .filter((v) => tegels.has("taken") && v.aantal > 0);
  const zonderLink = tegelInst?.vestigingen.filter((v) => !v.nostradamusUrl).map((v) => v.naam) ?? [];
  const aandacht = [
    ...zonderAantallen.map((v) => ({
      tekst: `${v.naam}: ${v.aantal} ${v.aantal === 1 ? "takenlijst mist" : "takenlijsten missen"} aantallen op een of meer dagen`,
      href: `/beheer/taken?vestiging=${v.code.toLowerCase()}&toon=aandacht`,
    })),
    zonderLink.length > 0 && { tekst: `Inklokken: nog geen link voor ${zonderLink.join(" en ")}`, href: "/beheer/startscherm#inklokken" },
  ].filter((a) => !!a);

  // Verborgen onderdelen (SPEC §13.29) staan hier ook niet.
  const onderdelen: Onderdeel[] = [
    tegels.has("handboek") && { sleutel: "handboek" as const, titel: "Handboek", href: "/beheer/handboek", aandacht: 0 },
    tegels.has("taken") && { sleutel: "taken" as const, titel: "Taken & checklists", href: "/beheer/taken", aandacht: zonderAantallen.reduce((n, v) => n + v.aantal, 0) },
    tegels.has("registraties") && { sleutel: "registraties" as const, titel: "Registraties", href: "/beheer/registraties", aandacht: 0 },
    beheerder && { sleutel: "gebruikers" as const, titel: "Gebruikers", href: "/beheer/gebruikers", aandacht: 0 },
    (beheerder || kan(toewijzingen, "startscherm.ordenen", null)) && { sleutel: "startscherm" as const, titel: "Startscherm", href: "/beheer/startscherm", aandacht: zonderLink.length },
  ].filter((o) => !!o);
  return { beheerder, onderdelen, aandacht };
});
