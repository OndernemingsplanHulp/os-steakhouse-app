import Link from "next/link";
import { Layers, Store } from "lucide-react";
import type { ReactNode } from "react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { beheerbareFormulieren, registratieVestigingen } from "@/modules/registraties/service";
import { BeheerLijst, type BeheerGroep } from "../beheer-lijst";
import { Werkbalk } from "../../werkbalk";
import { NieuwFormulier } from "./nieuw-formulier";

/** Beheer van registratieformulieren: per vestiging een uitklapbare regel (algemene bovenaan); wie er één heeft ziet meteen de lijst. */
export default async function RegistratieBeheer({ searchParams }: PageProps<"/beheer/registraties">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging, nieuw } = await searchParams;
  const [data, metCode] = await Promise.all([beheerbareFormulieren(gebruiker.id), registratieVestigingen(gebruiker.id)]);
  if (!data.magAlgemeen && data.vestigingen.length === 0) {
    return (
      <>
        <Werkbalk app="/registraties" terug="/beheer" titel="Registraties" />
        <NietGevonden />
      </>
    );
  }
  const bereiken = [
    ...(data.magAlgemeen ? [{ id: null as string | null, naam: "Algemeen (alle vestigingen)" }] : []),
    ...data.vestigingen.map((v) => ({ id: v.id as string | null, naam: `Alleen ${v.naam}` })),
  ];
  const vestigingen = metCode.filter((v) => data.vestigingen.some((x) => x.id === v.id));
  const keuze = vestigingen.find((v) => v.code.toLowerCase() === vestiging);
  const hier = `/beheer/registraties${keuze ? `?vestiging=${keuze.code.toLowerCase()}` : ""}`;
  const los = vestigingen.length < 2;
  const formulieren = (regels: typeof data.regels): BeheerGroep => ({
    rijen: regels.map((r) => ({
      id: r.id,
      soort: "formulier" as const,
      naam: r.naam,
      sub: r.rekenmodel ? "Met vaste berekening" : undefined,
      bereik: los && r.vestigingNaam === null ? null : undefined,
      gearchiveerd: r.gearchiveerd,
      href: `/beheer/registraties/${r.id}`,
      verborgen: r.verborgen,
      magVerbergen: !r.gearchiveerd,
    })),
  });
  const algemeen = data.regels.filter((r) => r.vestigingId === null);
  const regel = (id: string, naam: string, icoon: ReactNode, regels: typeof data.regels) => {
    const aantal = regels.filter((r) => !r.gearchiveerd).length;
    return {
      id,
      soort: "vestiging" as const,
      naam,
      sub: `${aantal} ${aantal === 1 ? "registratieformulier" : "registratieformulieren"}`,
      icoon,
      verborgen: false,
      magVerbergen: false,
      binnen: [formulieren(regels)],
    };
  };
  const groepen: BeheerGroep[] = los
    ? [formulieren(data.regels)]
    : [
        {
          rijen: [
            ...(algemeen.length > 0 ? [regel("algemeen", "Algemeen", <Layers />, algemeen)] : []),
            ...vestigingen.map((v) => regel(v.code.toLowerCase(), v.naam, <Store />, data.regels.filter((r) => r.vestigingId === v.id))),
          ],
        },
      ];

  return (
    <>
      <Werkbalk app={`/registraties${keuze ? `/${keuze.code.toLowerCase()}` : ""}`} terug="/beheer" titel="Registraties" />
      <Inhoudsvlak>
        <Paginakop
          titel="Registraties"
          acties={
            nieuw !== "1" && (
              <Link href={`${hier}${keuze ? "&" : "?"}nieuw=1`} className={buttonVariants()}>
                Nieuw registratieformulier
              </Link>
            )
          }
        />
        {nieuw === "1" && <NieuwFormulier terug={hier} bereiken={bereiken} begin={keuze?.id ?? vestigingen[0]?.id} />}
        <BeheerLijst
          vestiging={typeof vestiging === "string" ? vestiging : undefined}
          groepen={groepen}
          leeg={los ? "Er zijn nog geen registratieformulieren." : "Er zijn nog geen registratieformulieren voor deze vestiging."}
        />
      </Inhoudsvlak>
    </>
  );
}
