import Link from "next/link";
import { notFound } from "next/navigation";
import { History } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { datumTijd } from "@/kern/ui/datum";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { BereikLabel, StatusLabel } from "@/kern/ui/labels";
import { metNummer } from "@/modules/handboek/nummering";
import { hoofdstukken, paginaWeergave, vestigingenVoorBereik } from "@/modules/handboek/service";
import { registratieVerwijzingen } from "@/modules/registraties/service";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { zichtbareTegels } from "@/kern/tegels";
import { HandboekWerkbalk } from "../../handboek-werkbalk";
import { Inhoud } from "../../inhoud";
import { Beheerbalk } from "./beheerbalk";

/** Eén handboekpagina (Kop 2). Lezers: alleen tekst. Wie mag wijzigen: Versies en Wijzig in de werkbalk. */
export default async function Pagina({ params }: PageProps<"/handboek/pagina/[paginaId]">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await paginaWeergave(gebruiker.id, paginaId);
  if (!data) notFound();
  const { magWijzigen, pagina, versie, isConcept, vorige, volgende } = data;
  const [lijst, bereik, alleVerwijzingen, tegels] = await Promise.all([
    magWijzigen ? hoofdstukken(gebruiker.id) : null,
    magWijzigen ? vestigingenVoorBereik(gebruiker.id) : null,
    registratieVerwijzingen(gebruiker.id),
    withGebruiker(gebruiker.id, (tx) => zichtbareTegels(tx, gebruiker.id)),
  ]);
  // Een voor deze rol verborgen onderdeel wordt geen link (SPEC §13.29).
  const verwijzingen = alleVerwijzingen.filter((v) => tegels.has(v.onderdeel));

  return (
    <>
      <HandboekWerkbalk
        terug="/handboek"
        titel={`${pagina.hoofdstukNaam} – ${versie.titel}`}
        acties={
          magWijzigen && (
            <>
              <Link
                href={`/handboek/pagina/${pagina.id}/versies`}
                aria-label="Versies"
                title="Versies"
                className={buttonVariants({ variant: "werkbalk", size: "icon" })}
              >
                <History aria-hidden className="size-6" strokeWidth={1.75} />
              </Link>
              <Link
                href={`/handboek/pagina/${pagina.id}/bewerken`}
                className={buttonVariants({ variant: "tekst" })}
              >
                Wijzig
              </Link>
            </>
          )
        }
      />
      <Inhoudsvlak smal>
        {magWijzigen && bereik && (
          <Beheerbalk
            paginaId={pagina.id}
            versieId={versie.id}
            versienummer={versie.versienummer}
            isConcept={isConcept}
            gepubliceerd={pagina.gepubliceerdeVersieId !== null}
            gearchiveerd={pagina.gearchiveerd}
            hoofdstukId={pagina.hoofdstukId}
            vestigingId={pagina.vestigingId}
            hoofdstukken={(lijst?.hoofdstukken ?? [])
              .filter((h) => !h.gearchiveerd)
              .map(({ id, naam }) => ({ id, naam }))}
            bereik={bereik}
          />
        )}

        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-3">
            <span className="flex flex-wrap gap-2">
              <BereikLabel vestigingNaam={pagina.vestigingNaam} />
              {pagina.verborgen && <StatusLabel status="verborgen" />}
            </span>
            <h1 className="text-[28px] leading-tight sm:text-[34px] font-bold tracking-tight">
              {metNummer(pagina.nummer, versie.titel)}
            </h1>
            <p className="text-sm text-muted-foreground">
              Bijgewerkt op {datumTijd(versie.gewijzigdOp)}
              {magWijzigen && ` door ${versie.gewijzigdDoor}`}
            </p>
          </header>
          <Inhoud inhoud={versie.inhoud} verwijzingen={verwijzingen} toonOnbekend={magWijzigen} />
        </article>

        <nav
          aria-label="Vorige en volgende pagina"
          className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3"
        >
          {vorige ? (
            <Link
              href={`/handboek/pagina/${vorige.id}`}
              className="flex min-h-12 min-w-0 items-center rounded-lg px-1 text-messing hover:underline"
            >
              <span className="truncate">‹ {metNummer(vorige.nummer, vorige.titel)}</span>
            </Link>
          ) : (
            <span />
          )}
          {volgende && (
            <Link
              href={`/handboek/pagina/${volgende.id}`}
              className="flex min-h-12 min-w-0 items-center rounded-lg px-1 text-right text-messing hover:underline"
            >
              <span className="truncate">{metNummer(volgende.nummer, volgende.titel)} ›</span>
            </Link>
          )}
        </nav>
      </Inhoudsvlak>
    </>
  );
}
