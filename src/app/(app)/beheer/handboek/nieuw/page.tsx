import { notFound } from "next/navigation";
import { z } from "zod";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { metNummer } from "@/modules/handboek/nummering";
import { hoofdstukken, vestigingenVoorBereik } from "@/modules/handboek/service";
import { Werkbalk } from "../../../werkbalk";
import { NieuwePagina } from "./formulier";

const zoekParams = z.object({ hoofdstuk: z.uuid().optional().catch(undefined) });

/** Nieuwe pagina: beheerder overal, manager alleen voor de eigen vestiging (de service controleert). */
export default async function Nieuw({ searchParams }: PageProps<"/beheer/handboek/nieuw">) {
  const gebruiker = await vereisGebruiker();
  const { hoofdstuk } = zoekParams.parse(await searchParams);
  const [{ magMaken, hoofdstukken: alle }, bereik] = await Promise.all([
    hoofdstukken(gebruiker.id),
    vestigingenVoorBereik(gebruiker.id),
  ]);
  if (!magMaken) notFound();
  const lijst = alle.filter((h) => !h.gearchiveerd);

  return (
    <>
      <Werkbalk terug="/beheer/handboek" titel="Nieuwe pagina" />
      <Inhoudsvlak>
        <Paginakop titel="Nieuwe pagina" />
        {lijst.length > 0 ? (
          <NieuwePagina
            hoofdstukken={lijst.map((h) => ({ id: h.id, naam: metNummer(h.nummer, h.naam) }))}
            gekozen={hoofdstuk}
            bereik={bereik}
          />
        ) : (
          <p className="text-muted-foreground">Er zijn nog geen hoofdstukken om een pagina in te zetten.</p>
        )}
      </Inhoudsvlak>
    </>
  );
}
