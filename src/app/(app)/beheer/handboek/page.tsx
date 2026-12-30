import Link from "next/link";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { Leeg } from "@/kern/ui/melding";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import type { HoofdstukIcoon as Icoon } from "@/modules/handboek/iconen";
import { metNummer } from "@/modules/handboek/nummering";
import { handboekBeheer, hoofdstukken, vestigingenVoorBereik } from "@/modules/handboek/service";
import { HoofdstukIcoon } from "../../handboek/icoon";
import { Werkbalk } from "../../werkbalk";
import { BeheerLijst, type BeheerGroep } from "../beheer-lijst";
import { HandboekMenu } from "./handboek-menu";
import { HoofdstukFormulier } from "./hoofdstuk-formulier";
import { NieuwePagina } from "./nieuwe-pagina";

const tekst = (x: string | string[] | undefined) => (typeof x === "string" ? x : undefined);

/**
 * Handboek beheren in één lijst: de beheerder klapt een hoofdstuk open en wijzigt het via de drie
 * puntjes; een manager ziet de pagina's van de eigen vestiging. Een verborgen hoofdstuk verbergt al
 * zijn pagina's (SPEC §13.28).
 */
export default async function HandboekBeheer({ searchParams }: PageProps<"/beheer/handboek">) {
  const gebruiker = await vereisGebruiker();
  const [{ toon, nieuw, hoofdstuk }, data, { hoofdstukken: gegevens }, bereik] = await Promise.all([
    searchParams,
    handboekBeheer(gebruiker.id, true),
    hoofdstukken(gebruiker.id),
    vestigingenVoorBereik(gebruiker.id),
  ]);
  if (!data) {
    return (
      <>
        <Werkbalk app="/handboek" terug="/beheer" titel="Handboek" />
        <NietGevonden />
      </>
    );
  }

  const groepen: BeheerGroep[] = [
    {
      rijen: data.hoofdstukken.map((h) => {
        const g = gegevens.find((x) => x.id === h.id);
        const icoon = (g?.icoon ?? "boek") as Icoon;
        const aantal = h.paginas.filter((p) => h.gearchiveerd || !p.gearchiveerd).length;
        return {
          id: h.id,
          soort: "hoofdstuk" as const,
          naam: metNummer(h.nummer, h.naam),
          sub: `${aantal} ${aantal === 1 ? "pagina" : "pagina's"}`,
          icoon: <HoofdstukIcoon naam={icoon} />,
          // Een hoofdstuk zelf wijzigen of verbergen mag alleen de beheerder.
          verborgen: data.beheerder && h.verborgen,
          magVerbergen: data.beheerder && !h.gearchiveerd,
          gearchiveerd: h.gearchiveerd,
          hoofdstuk: data.beheerder && !h.gearchiveerd ? { naam: h.naam, omschrijving: g?.omschrijving ?? "", icoon } : undefined,
          binnen: [
            {
              rijen: h.paginas.map((p) => {
                const weg = h.gearchiveerd || p.gearchiveerd;
                return {
                  id: p.id,
                  soort: "pagina" as const,
                  naam: metNummer(p.nummer, p.titel),
                  bereik: p.vestigingNaam,
                  concept: weg || p.status === "gepubliceerd" ? undefined : p.status,
                  verborgen: p.verborgen,
                  magVerbergen: !weg,
                  gearchiveerd: weg,
                  // Een verborgen pagina is voor de manager ook zelf niet te openen (eerst zichtbaar maken).
                  href: data.beheerder || !p.verborgen ? `/beheer/handboek/pagina/${p.id}` : undefined,
                };
              }),
            },
          ],
        };
      }),
    },
  ];
  const keuzes = gegevens.filter((h) => !h.gearchiveerd).map((h) => ({ id: h.id, naam: metNummer(h.nummer, h.naam) }));

  return (
    <>
      <Werkbalk app="/handboek" terug="/beheer" titel="Handboek" />
      <Inhoudsvlak>
        <Paginakop
          titel="Handboek"
          onder={!data.beheerder && <p className="text-muted-foreground">De pagina&apos;s van je eigen vestiging.</p>}
          acties={
            <>
              {nieuw !== "1" && (
                <Link href="/beheer/handboek?nieuw=1" className={buttonVariants()}>
                  Nieuwe pagina
                </Link>
              )}
              {data.beheerder && <HandboekMenu />}
            </>
          }
        />
        {nieuw === "1" &&
          (keuzes.length > 0 ? (
            <NieuwePagina key={tekst(hoofdstuk)} hoofdstukken={keuzes} gekozen={tekst(hoofdstuk)} bereik={bereik} />
          ) : (
            <Leeg>Er zijn nog geen hoofdstukken om een pagina in te zetten.</Leeg>
          ))}
        {nieuw === "hoofdstuk" && data.beheerder && <HoofdstukFormulier />}
        <BeheerLijst groepen={groepen} toon={tekst(toon)} volgorde={data.beheerder} handboek={data.beheerder} leeg="Er zijn nog geen pagina's om te beheren." />
      </Inhoudsvlak>
    </>
  );
}
