import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { beheerbareFormulieren } from "@/modules/registraties/service";
import { BeheerLijst } from "../../beheer/beheer-lijst";
import { Werkbalk } from "../../werkbalk";
import { NieuwFormulier } from "./nieuw-formulier";

/** Beheer van registratieformulieren: beheerder alles, manager de formulieren van de eigen vestiging. */
export default async function RegistratieBeheer({ searchParams }: PageProps<"/registraties/beheer">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging } = await searchParams;
  const terug = typeof vestiging === "string" && /^[a-z]{2,10}$/.test(vestiging) ? `/registraties/${vestiging}` : "/registraties";
  const data = await beheerbareFormulieren(gebruiker.id);
  if (!data.magAlgemeen && data.vestigingen.length === 0) {
    return (
      <>
        <Werkbalk terug="/registraties" titel="Beheer registraties" />
        <NietGevonden />
      </>
    );
  }
  const bereiken = [
    ...(data.magAlgemeen ? [{ id: null as string | null, naam: "Algemeen (alle vestigingen)" }] : []),
    ...data.vestigingen.map((v) => ({ id: v.id as string | null, naam: `Alleen ${v.naam}` })),
  ];

  return (
    <>
      <Werkbalk terug={terug} titel="Beheer registraties" />
      <Inhoudsvlak smal>
        <Paginakop
          titel="Formulieren"
          onder={
            <p className="text-muted-foreground">
              Pas velden, namen en lijsten aan via de pijl; dat geldt voor nieuwe registraties. Een verborgen formulier is niet meer in te vullen; ingevulde registraties blijven bewaard.
            </p>
          }
        />
        <BeheerLijst
          groepen={[
            {
              rijen: data.regels.map((r) => ({
                id: r.id,
                soort: "formulier" as const,
                naam: r.naam,
                sub: `Versie ${r.versienummer}${r.rekenmodel ? " · met vaste berekening" : ""}`,
                label: r.gearchiveerd ? "Gearchiveerd" : (r.vestigingNaam ?? "Algemeen"),
                href: `/registraties/beheer/${r.id}`,
                verborgen: r.verborgen,
                magVerbergen: true,
              })),
            },
          ]}
          leeg="Er zijn nog geen formulieren."
        />
        <NieuwFormulier bereiken={bereiken} />
      </Inhoudsvlak>
    </>
  );
}
