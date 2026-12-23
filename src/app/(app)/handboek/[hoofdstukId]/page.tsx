import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Archive, ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { BereikLabel, StatusLabel } from "@/kern/ui/labels";
import { cn } from "@/kern/ui/utils";
import { metNummer } from "@/modules/handboek/nummering";
import { hoofdstukMetPaginas, vestigingenVoorBereik } from "@/modules/handboek/service";
import { BeheerKnop } from "../../beheer-knop";
import { ActieKnop } from "../actie-knop";
import { terugUitArchiefPaginaActie, verplaatsPaginaActie } from "../acties";
import { HandboekWerkbalk } from "../handboek-werkbalk";
import { HoofdstukIcoon } from "../icoon";
import { ImportKnop } from "../import-knop";
import { NieuwePagina } from "./nieuwe-pagina";

export default async function Hoofdstuk({ params }: PageProps<"/handboek/[hoofdstukId]">) {
  const gebruiker = await vereisGebruiker();
  const { hoofdstukId } = await params;
  const data = await hoofdstukMetPaginas(gebruiker.id, hoofdstukId);
  if (!data) notFound();
  const { beheerder, magMaken, hoofdstuk, paginas } = data;
  // Lezers gaan direct naar de eerste pagina van de sectie; de zijbalk toont de rest.
  if (!magMaken) redirect(`/handboek/pagina/${paginas[0]!.id}`);
  const bereik = await vestigingenVoorBereik(gebruiker.id);
  const actief = paginas.filter((p) => !p.gearchiveerd);
  const archief = paginas.filter((p) => p.gearchiveerd);

  return (
    <>
      <HandboekWerkbalk
        terug="/handboek"
        titel="Sectie beheren"
        acties={
          <>
            {beheerder && <ImportKnop />}
            <BeheerKnop href="/beheer/handboek" />
          </>
        }
      />
      <Inhoudsvlak>
        <Paginakop
          titel={metNummer(hoofdstuk.nummer, hoofdstuk.naam)}
          onder={
            <div className="flex items-center gap-2 text-muted-foreground">
              <HoofdstukIcoon naam={hoofdstuk.icoon} className="size-5 text-messing" />
              {hoofdstuk.omschrijving}
            </div>
          }
        />

        {actief.length === 0 ? (
          <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground">
            Nog geen pagina&apos;s in dit hoofdstuk.
          </p>
        ) : (
          <ul className="flex flex-col gap-2" aria-label="Pagina's">
            {actief.map((p, i) => (
              <li key={p.id} className="flex items-center gap-2">
                <Link
                  href={`/handboek/pagina/${p.id}`}
                  className="flex min-h-16 flex-1 items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
                >
                  <span className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                    <span className="font-medium">{metNummer(p.nummer, p.titel)}</span>
                    <span className="flex flex-wrap gap-2">
                      <BereikLabel vestigingNaam={p.vestigingNaam} />
                      {p.heeftConcept && <StatusLabel status="concept" />}
                      {(p.verborgen || hoofdstuk.verborgen) && <StatusLabel status="verborgen" />}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                </Link>
                {beheerder && (
                  <span className="flex gap-1">
                    <ActieKnop
                      actie={verplaatsPaginaActie.bind(null, p.id, "omhoog")}
                      label={`${p.titel} omhoog`}
                      size="icon"
                      variant="ghost"
                    >
                      <ChevronUp aria-hidden className={cn(i === 0 && "opacity-30")} />
                    </ActieKnop>
                    <ActieKnop
                      actie={verplaatsPaginaActie.bind(null, p.id, "omlaag")}
                      label={`${p.titel} omlaag`}
                      size="icon"
                      variant="ghost"
                    >
                      <ChevronDown
                        aria-hidden
                        className={cn(i === actief.length - 1 && "opacity-30")}
                      />
                    </ActieKnop>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <NieuwePagina hoofdstukId={hoofdstuk.id} bereik={bereik} />

        {archief.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <Archive aria-hidden className="size-4" /> Verwijderd
            </h2>
            <ul className="flex flex-col gap-2">
              {archief.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border px-4 py-2 text-muted-foreground"
                >
                  <Link
                    href={`/handboek/pagina/${p.id}`}
                    className="min-h-12 content-center hover:text-foreground"
                  >
                    {p.titel}
                  </Link>
                  <ActieKnop actie={terugUitArchiefPaginaActie.bind(null, p.id)}>
                    Terugzetten
                  </ActieKnop>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Inhoudsvlak>
    </>
  );
}
