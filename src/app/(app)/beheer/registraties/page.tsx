import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { beheerbareFormulieren } from "@/modules/registraties/service";
import { BeheerLijst } from "../beheer-lijst";
import { Werkbalk } from "../../werkbalk";
import { NieuwFormulier } from "./nieuw-formulier";

/** Beheer van registratieformulieren: beheerder alles, manager de formulieren van de eigen vestiging. */
export default async function RegistratieBeheer() {
  const gebruiker = await vereisGebruiker();
  const data = await beheerbareFormulieren(gebruiker.id);
  if (!data.magAlgemeen && data.vestigingen.length === 0) {
    return (
      <>
        <Werkbalk terug="/beheer" titel="Beheer registraties" />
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
      <Werkbalk terug="/beheer" titel="Beheer registraties" />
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
                label: r.vestigingNaam ?? "Algemeen",
                gearchiveerd: r.gearchiveerd,
                href: `/beheer/registraties/${r.id}`,
                verborgen: r.verborgen,
                magVerbergen: !r.gearchiveerd,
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
