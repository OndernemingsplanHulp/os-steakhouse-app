"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { publiceerImportActie } from "@/app/(app)/handboek/acties";
import { metNummer } from "@/modules/handboek/nummering";

type Pagina = { id: string; titel: string; nummer: string | null };

function Titels({ kop, paginas }: { kop: string; paginas: Pagina[] }) {
  if (paginas.length === 0) return null;
  return (
    <details className="rounded-xl border border-border px-4">
      <summary className="flex min-h-12 cursor-pointer items-center font-medium">{kop}</summary>
      <ul className="max-h-80 overflow-y-auto pb-3">
        {paginas.map((p) => (
          <li key={p.id}>
            <Link
              href={`/handboek/pagina/${p.id}`}
              className="flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              {metNummer(p.nummer, p.titel)}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** "Publiceer de import": laat eerst zien wat er live gaat; pagina's met <<…>> gaan niet mee. */
export function PubliceerImport({
  publiceren,
  overslaan,
}: {
  publiceren: Pagina[];
  overslaan: Pagina[];
}) {
  const router = useRouter();
  const aantal = publiceren.length;
  const [bezig, start] = useTransition();
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-messing/50 bg-card p-5"
      aria-label="Import publiceren"
      action={(fd) =>
        start(async () => {
          setMelding(null);
          const res = await publiceerImportActie(fd.get("goedgekeurd") === "ja");
          if (!res.ok) setMelding({ ok: false, tekst: res.fout });
          else {
            setMelding({ ok: true, tekst: `${res.data} pagina's gepubliceerd.` });
            router.refresh();
          }
        })
      }
    >
      <h2 className="text-lg font-semibold">
        {aantal === 0
          ? "Geen geïmporteerde pagina's klaar om te publiceren"
          : `${aantal} geïmporteerde ${aantal === 1 ? "pagina" : "pagina's"} klaar om te publiceren`}
      </h2>
      <p className="text-muted-foreground">
        Lege pagina&apos;s en pagina&apos;s die na de import in de app zijn gewijzigd worden niet
        meegenomen. Pagina&apos;s met een notitie tussen &lt;&lt; &gt;&gt; zijn nog niet zeker en
        blijven concept.
      </p>
      <Titels kop={`Wordt gepubliceerd (${aantal})`} paginas={publiceren} />
      <Titels kop={`Blijft concept: nog niet zeker (${overslaan.length})`} paginas={overslaan} />
      {aantal > 0 && (
        <>
          <label className="flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              name="goedgekeurd"
              value="ja"
              required
              className="size-6 accent-[var(--messing)]"
            />
            Ja, deze teksten zijn goedgekeurd door Os en mogen zichtbaar worden voor de vestigingen.
          </label>
          <div>
            <Button type="submit" disabled={bezig}>
              {bezig ? "Bezig…" : "Publiceer de import"}
            </Button>
          </div>
        </>
      )}
      {melding && (
        <p
          role={melding.ok ? "status" : "alert"}
          className={melding.ok ? "text-succes" : "text-destructive"}
        >
          {melding.tekst}
        </p>
      )}
    </form>
  );
}
