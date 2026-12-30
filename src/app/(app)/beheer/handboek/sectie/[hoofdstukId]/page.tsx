import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { BereikLabel, StatusLabel } from "@/kern/ui/labels";
import { cn } from "@/kern/ui/utils";
import { metNummer } from "@/modules/handboek/nummering";
import { hoofdstukMetPaginas } from "@/modules/handboek/service";
import { Werkbalk } from "../../../../werkbalk";
import { ActieKnop } from "../../actie-knop";
import { terugUitArchiefPaginaActie, verplaatsPaginaActie } from "../../acties";

/** Hoofdstuk beheren (alleen beheerder): pagina's, volgorde en verwijderde pagina's terugzetten. */
export default async function SectieBeheren({ params }: PageProps<"/beheer/handboek/sectie/[hoofdstukId]">) {
  const gebruiker = await vereisGebruiker();
  const { hoofdstukId } = await params;
  const data = await hoofdstukMetPaginas(gebruiker.id, hoofdstukId);
  if (!data?.beheerder) notFound();
  const { hoofdstuk, paginas } = data;
  const actief = paginas.filter((p) => !p.gearchiveerd);
  const verwijderd = paginas.filter((p) => p.gearchiveerd);

  return (
    <>
      <Werkbalk terug="/beheer/handboek" titel="Hoofdstuk beheren" />
      <Inhoudsvlak>
        <Paginakop
          titel={metNummer(hoofdstuk.nummer, hoofdstuk.naam)}
          acties={
            <Link href={`/beheer/handboek/nieuw?hoofdstuk=${hoofdstuk.id}`} className={buttonVariants({ variant: "outline" })}>
              Nieuwe pagina
            </Link>
          }
        />
        {actief.length === 0 ? (
          <p className="text-muted-foreground">Nog geen pagina&apos;s in dit hoofdstuk.</p>
        ) : (
          <ul className="flex flex-col gap-2" aria-label="Pagina's">
            {actief.map((p, i) => (
              <li key={p.id} className="flex items-center gap-2">
                <Link
                  href={`/beheer/handboek/pagina/${p.id}`}
                  className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60"
                >
                  <span className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                    <span className="font-medium">{metNummer(p.nummer, p.titel)}</span>
                    <span className="flex flex-wrap gap-2">
                      <BereikLabel vestigingNaam={p.vestigingNaam} />
                      {p.heeftConcept && <StatusLabel status="concept" />}
                      {(p.verborgen || hoofdstuk.verborgen) && <StatusLabel status="verborgen" />}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                </Link>
                <span className="flex max-sm:flex-col">
                  <ActieKnop actie={verplaatsPaginaActie.bind(null, p.id, "omhoog")} label={`${p.titel} omhoog`} size="icon" variant="ghost">
                    <ChevronUp aria-hidden className={cn(i === 0 && "opacity-30")} />
                  </ActieKnop>
                  <ActieKnop actie={verplaatsPaginaActie.bind(null, p.id, "omlaag")} label={`${p.titel} omlaag`} size="icon" variant="ghost">
                    <ChevronDown aria-hidden className={cn(i === actief.length - 1 && "opacity-30")} />
                  </ActieKnop>
                </span>
              </li>
            ))}
          </ul>
        )}

        {verwijderd.length > 0 && (
          <section className="mt-2 flex flex-col gap-3">
            <h2 className="text-xl font-semibold">Verwijderd</h2>
            <ul className="flex flex-col gap-2" aria-label="Verwijderde pagina's">
              {verwijderd.map((p) => (
                <li
                  key={p.id}
                  className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-dashed border-border px-4 py-2 text-muted-foreground"
                >
                  <Link href={`/beheer/handboek/pagina/${p.id}`} className="min-h-12 content-center hover:text-foreground">
                    {p.titel}
                  </Link>
                  <ActieKnop actie={terugUitArchiefPaginaActie.bind(null, p.id)}>Terugzetten</ActieKnop>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Inhoudsvlak>
    </>
  );
}
