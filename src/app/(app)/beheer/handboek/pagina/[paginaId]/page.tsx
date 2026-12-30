import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { hoofdstukken, paginaBeheer, vestigingenVoorBereik } from "@/modules/handboek/service";
import { PaginaArtikel } from "@/app/(app)/handboek/pagina-artikel";
import { Werkbalk } from "../../../../werkbalk";
import { appPagina } from "../../../naar-app";
import { Beheerbalk } from "./beheerbalk";

/** Handboekpagina in Beheer, met het concept. Alleen voor wie hem mag wijzigen; anders "niet gevonden". */
export default async function PaginaBeheren({ params }: PageProps<"/beheer/handboek/pagina/[paginaId]">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await paginaBeheer(gebruiker.id, paginaId);
  if (!data) notFound();
  const { pagina, versie, isConcept } = data;
  const [{ hoofdstukken: lijst }, bereik] = await Promise.all([
    hoofdstukken(gebruiker.id),
    vestigingenVoorBereik(gebruiker.id),
  ]);

  return (
    <>
      <Werkbalk app={await appPagina(gebruiker.id, pagina.id)} terug="/beheer/handboek" titel={versie.titel} />
      <Inhoudsvlak>
        <Beheerbalk
          paginaId={pagina.id}
          versieId={versie.id}
          versienummer={versie.versienummer}
          isConcept={isConcept}
          gepubliceerd={pagina.gepubliceerdeVersieId !== null}
          gearchiveerd={pagina.gearchiveerd}
          hoofdstukId={pagina.hoofdstukId}
          vestigingId={pagina.vestigingId}
          hoofdstukken={lijst.filter((h) => !h.gearchiveerd).map(({ id, naam }) => ({ id, naam }))}
          bereik={bereik}
        />
        <PaginaArtikel gebruikerId={gebruiker.id} data={data} inBeheer />
      </Inhoudsvlak>
    </>
  );
}
