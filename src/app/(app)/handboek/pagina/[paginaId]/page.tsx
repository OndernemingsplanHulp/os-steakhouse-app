import Link from "next/link";
import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { isLeeswijzer, metNummer } from "@/modules/handboek/nummering";
import { paginaWeergave } from "@/modules/handboek/service";
import { HandboekWerkbalk } from "../../handboek-werkbalk";
import { PaginaArtikel } from "../../pagina-artikel";

const bladerLink =
  "flex min-h-12 min-w-0 items-center rounded-xl px-1 text-messing outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/60";

/** Eén handboekpagina (Kop 2) om te lezen: voor iedereen de gepubliceerde versie. Wijzigen kan in Beheer. */
export default async function Pagina({ params }: PageProps<"/handboek/pagina/[paginaId]">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await paginaWeergave(gebruiker.id, paginaId);
  if (!data) notFound();
  const { pagina, versie, vorige, volgende } = data;

  return (
    <>
      <HandboekWerkbalk
        terug={isLeeswijzer(pagina.hoofdstukNaam) ? "/" : `/handboek/${pagina.hoofdstukId}`}
        titel={pagina.hoofdstukNaam === versie.titel ? versie.titel : `${pagina.hoofdstukNaam} – ${versie.titel}`}
        beheer={data.magWijzigen ? `/beheer/handboek/pagina/${pagina.id}` : undefined}
      />
      <Inhoudsvlak>
        <PaginaArtikel gebruikerId={gebruiker.id} data={data} />
        <nav aria-label="Vorige en volgende pagina" className="flex items-center justify-between gap-3 border-t border-border pt-3">
          {vorige ? (
            <Link href={`/handboek/pagina/${vorige.id}`} className={bladerLink}>
              <span className="truncate">‹ {metNummer(vorige.nummer, vorige.titel)}</span>
            </Link>
          ) : (
            <span />
          )}
          {volgende && (
            <Link href={`/handboek/pagina/${volgende.id}`} className={bladerLink}>
              <span className="truncate">{metNummer(volgende.nummer, volgende.titel)} ›</span>
            </Link>
          )}
        </nav>
      </Inhoudsvlak>
    </>
  );
}
