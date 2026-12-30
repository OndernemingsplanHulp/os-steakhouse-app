import { withGebruiker } from "@/kern/db/withGebruiker";
import { zichtbareTegels } from "@/kern/tegels";
import { datumTijd } from "@/kern/ui/datum";
import { TITEL } from "@/kern/ui/kop";
import { BereikLabel, StatusLabel } from "@/kern/ui/labels";
import { metNummer } from "@/modules/handboek/nummering";
import type { paginaWeergave } from "@/modules/handboek/service";
import { registratieVerwijzingen } from "@/modules/registraties/service";
import { Inhoud } from "./inhoud";

/** Handboekpagina zoals lezers hem zien; in Beheer ook wie hem wijzigde en verwijzingen zonder doel. */
export async function PaginaArtikel({
  gebruikerId,
  data: { pagina, versie },
  inBeheer = false,
}: {
  gebruikerId: string;
  data: Pick<NonNullable<Awaited<ReturnType<typeof paginaWeergave>>>, "pagina" | "versie">;
  inBeheer?: boolean;
}) {
  const [verwijzingen, tegels] = await Promise.all([
    registratieVerwijzingen(gebruikerId),
    withGebruiker(gebruikerId, (tx) => zichtbareTegels(tx, gebruikerId)),
  ]);
  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <span className="flex flex-wrap gap-2">
          <BereikLabel vestigingNaam={pagina.vestigingNaam} />
          {pagina.verborgen && <StatusLabel status="verborgen" />}
        </span>
        <h1 className={TITEL}>
          {metNummer(pagina.nummer, versie.titel)}
        </h1>
        <p className="text-sm text-muted-foreground">
          Bijgewerkt op {datumTijd(versie.gewijzigdOp)}
          {inBeheer && ` door ${versie.gewijzigdDoor}`}
        </p>
      </header>
      {/* Een voor deze rol verborgen onderdeel wordt geen link (SPEC §13.29). */}
      <Inhoud inhoud={versie.inhoud} verwijzingen={verwijzingen.filter((v) => tegels.has(v.onderdeel))} toonOnbekend={inBeheer} />
    </article>
  );
}
