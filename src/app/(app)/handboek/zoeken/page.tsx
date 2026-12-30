import Link from "next/link";
import { z } from "zod";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { BereikLabel } from "@/kern/ui/labels";
import { metNummer } from "@/modules/handboek/nummering";
import { zoek } from "@/modules/handboek/service";
import { HandboekWerkbalk } from "../handboek-werkbalk";
import { HandboekZoeken } from "../../zoekveld";

const zoekParams = z.object({ q: z.string().max(200).optional().catch(undefined) });

/** Markeer de zoekterm in een stuk tekst (zonder HTML te injecteren). */
function Markeer({ tekst, term }: { tekst: string; term: string }) {
  const delen = tekst.split(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return delen.map((d, i) =>
    d.toLowerCase() === term.toLowerCase() ? (
      <mark key={i} className="rounded-sm bg-messing/35 px-0.5 text-foreground">
        {d}
      </mark>
    ) : (
      d
    ),
  );
}

/** Zoeken in het handboek: alleen gepubliceerde pagina's binnen bereik (service controleert rechten). */
export default async function Zoeken({ searchParams }: PageProps<"/handboek/zoeken">) {
  const gebruiker = await vereisGebruiker();
  const { q = "" } = zoekParams.parse(await searchParams);
  const term = q.trim();
  const resultaten = term ? await zoek(gebruiker.id, term) : null;

  return (
    <>
      <HandboekWerkbalk terug="/handboek" titel="Zoeken" />
      <Inhoudsvlak>
        <Paginakop titel="Zoeken" />
        <HandboekZoeken key={term} waarde={term} autoFocus={!term} />

        {term && resultaten === null && (
          <p className="text-muted-foreground">Typ minstens 2 tekens.</p>
        )}
        {resultaten && resultaten.length === 0 && (
          <p className="text-muted-foreground">Niets gevonden voor “{term}”.</p>
        )}
        {resultaten && resultaten.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Zoekresultaten">
            {resultaten.map((r) => (
              <li key={r.paginaId}>
                <Link
                  href={`/handboek/pagina/${r.paginaId}`}
                  className="flex flex-col gap-2 rounded-2xl bg-card p-4 sm:p-6 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60"
                >
                  <span className="flex flex-wrap items-center gap-3 text-lg font-semibold">
                    <span>
                      <Markeer tekst={metNummer(r.nummer, r.titel)} term={term} />
                    </span>
                    <BereikLabel vestigingNaam={r.vestigingNaam} />
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {r.hoofdstukNaam}
                    {r.fragment && (
                      <>
                        {" · "}
                        <Markeer tekst={r.fragment} term={term} />
                      </>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Inhoudsvlak>
    </>
  );
}
