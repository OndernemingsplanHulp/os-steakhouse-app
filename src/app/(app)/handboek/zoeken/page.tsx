import Link from "next/link";
import { Search } from "lucide-react";
import { z } from "zod";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { BereikLabel } from "@/kern/ui/labels";
import { metNummer } from "@/modules/handboek/nummering";
import { zoek } from "@/modules/handboek/service";
import { HandboekWerkbalk } from "../handboek-werkbalk";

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

/** Zoeken in het handboek: alleen in wat de gebruiker mag zien (service controleert rechten). */
export default async function Zoeken({ searchParams }: PageProps<"/handboek/zoeken">) {
  const gebruiker = await vereisGebruiker();
  const { q = "" } = zoekParams.parse(await searchParams);
  const term = q.trim();
  const resultaten = term ? await zoek(gebruiker.id, term) : null;

  return (
    <>
      <HandboekWerkbalk terug="/handboek" />
      <Inhoudsvlak smal>
        <Paginakop titel="Zoeken" />
        <form action="/handboek/zoeken" role="search">
          <label className="flex h-14 items-center gap-3 rounded-2xl bg-card px-4 text-muted-foreground focus-within:ring-3 focus-within:ring-ring/60">
            <Search aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
            <span className="sr-only">Zoekterm</span>
            <input
              type="search"
              name="q"
              defaultValue={term}
              placeholder="Zoek in het handboek"
              enterKeyHint="search"
              minLength={2}
              maxLength={100}
              required
              autoFocus={!term}
              className="min-w-0 flex-1 bg-transparent text-[17px] text-foreground outline-none placeholder:text-muted-foreground/70"
            />
          </label>
        </form>

        {term && resultaten === null && (
          <p className="text-muted-foreground">Typ minstens 2 tekens.</p>
        )}
        {resultaten && resultaten.length === 0 && (
          <p className="text-muted-foreground">Niets gevonden voor “{term}”.</p>
        )}
        {resultaten && resultaten.length > 0 && (
          <ul className="flex flex-col gap-2.5" aria-label="Zoekresultaten">
            {resultaten.map((r) => (
              <li key={r.paginaId}>
                <Link
                  href={`/handboek/pagina/${r.paginaId}`}
                  className="flex flex-col gap-1.5 rounded-2xl bg-card px-5 py-4 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60"
                >
                  <span className="flex flex-wrap items-center gap-2.5 text-[17px] font-semibold">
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
