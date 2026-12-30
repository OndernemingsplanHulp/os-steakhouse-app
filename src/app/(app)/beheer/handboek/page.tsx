import Link from "next/link";
import { metNummer } from "@/modules/handboek/nummering";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { handboekBeheer } from "@/modules/handboek/service";
import { Werkbalk } from "../../werkbalk";
import { BeheerLijst, type BeheerGroep } from "../beheer-lijst";

/**
 * Handboek beheren: oogje per hoofdstuk en pagina (beheerder), of per pagina van de eigen
 * vestiging (manager). Een verborgen hoofdstuk verbergt al zijn pagina's (SPEC §13.28).
 */
export default async function HandboekBeheer() {
  const gebruiker = await vereisGebruiker();
  const data = await handboekBeheer(gebruiker.id);
  if (!data) {
    return (
      <>
        <Werkbalk terug="/beheer" titel="Beheer handboek" />
        <NietGevonden />
      </>
    );
  }
  const pagina = (p: (typeof data.hoofdstukken)[number]["paginas"][number]) => ({
    id: p.id,
    soort: "pagina" as const,
    naam: metNummer(p.nummer, p.titel),
    label: p.vestigingNaam ?? "Algemeen",
    concept: p.status === "concept" ? "Concept" : p.status === "wijzigingen" ? "Wijzigingen niet gepubliceerd" : undefined,
    verborgen: p.verborgen,
    magVerbergen: true,
    // Een verborgen pagina is voor de manager ook zelf niet te openen (eerst zichtbaar maken).
    href: data.beheerder || !p.verborgen ? `/beheer/handboek/pagina/${p.id}` : undefined,
  });
  const groepen: BeheerGroep[] = data.beheerder
    ? [
        {
          rijen: data.hoofdstukken.map((h) => ({
            id: h.id,
            soort: "hoofdstuk" as const,
            naam: metNummer(h.nummer, h.naam),
            sub: `${h.paginas.length} ${h.paginas.length === 1 ? "pagina" : "pagina's"}`,
            verborgen: h.verborgen,
            magVerbergen: true,
            href: `/beheer/handboek/sectie/${h.id}`,
            kinderen: h.paginas.map(pagina),
          })),
        },
      ]
    : data.hoofdstukken.map((h) => ({ titel: metNummer(h.nummer, h.naam), rijen: h.paginas.map(pagina) }));

  return (
    <>
      <Werkbalk terug="/beheer" titel="Beheer handboek" />
      <Inhoudsvlak>
        <Paginakop
          titel="Handboek"
          onder={
            <p className="text-muted-foreground">
              {data.beheerder
                ? "Klap een hoofdstuk open om de pagina's te zien. Een verborgen hoofdstuk verbergt al zijn pagina's voor managers."
                : "Je beheert de pagina's van je eigen vestiging. Algemene pagina's en hoofdstukken beheert de beheerder."}
            </p>
          }
          acties={
            <>
              <Link href="/beheer/handboek/nieuw" className={buttonVariants({ variant: "outline" })}>
                Nieuwe pagina
              </Link>
              {data.beheerder && (
                <>
                  <Link href="/beheer/handboek/hoofdstukken" className={buttonVariants({ variant: "outline" })}>
                    Hoofdstukken
                  </Link>
                  <Link href="/beheer/handboek/importeren" className={buttonVariants({ variant: "outline" })}>
                    Importeren
                  </Link>
                </>
              )}
            </>
          }
        />
        <BeheerLijst groepen={groepen} zoeken verwijderen={data.beheerder} leeg="Er zijn nog geen pagina's om te beheren." />
      </Inhoudsvlak>
    </>
  );
}
