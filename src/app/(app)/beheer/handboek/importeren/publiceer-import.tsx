"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Bevestiging } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { Vinkje } from "@/kern/ui/input";
import { Melding } from "@/kern/ui/melding";
import { Uitklap } from "@/kern/ui/uitklap";
import { publiceerImportActie } from "../acties";
import { metNummer } from "@/modules/handboek/nummering";

type Pagina = { id: string; titel: string; nummer: string | null };

function Titels({ kop, paginas }: { kop: string; paginas: Pagina[] }) {
  if (paginas.length === 0) return null;
  return (
    <Uitklap className="rounded-xl border border-border px-4" kopClass="font-medium" kop={kop}>
      <ul className="max-h-80 overflow-y-auto pb-3">
        {paginas.map((p) => (
          <li key={p.id}>
            <Link
              href={`/beheer/handboek/pagina/${p.id}`}
              className="flex min-h-12 items-center underline-offset-4 hover:underline"
            >
              {metNummer(p.nummer, p.titel)}
            </Link>
          </li>
        ))}
      </ul>
    </Uitklap>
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
  const [vraag, setVraag] = useState(false);
  const [goedgekeurd, setGoedgekeurd] = useState(false);
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);

  const publiceer = () =>
    start(async () => {
      setMelding(null);
      const res = await publiceerImportActie(goedgekeurd);
      setVraag(false);
      if (!res.ok) return setMelding({ ok: false, tekst: res.fout });
      setMelding({ ok: true, tekst: `${res.data} pagina's gepubliceerd.` });
      router.refresh();
    });

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 sm:p-6" aria-label="Import publiceren">
      <h2 className="text-xl font-semibold">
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
      {aantal > 0 &&
        (vraag ? (
          <Bevestiging
            vraag="Weet je zeker dat je dit wilt publiceren? Het is meteen zichtbaar voor managers."
            bevestigLabel="Ja, publiceren"
            soort="laatste"
            bezig={bezig}
            uit={!goedgekeurd}
            onBevestig={publiceer}
            onAnnuleer={() => setVraag(false)}
          >
            <label className="flex min-h-12 items-center gap-3">
              <Vinkje checked={goedgekeurd} onChange={(e) => setGoedgekeurd(e.target.checked)} />
              Ja, deze teksten zijn goedgekeurd door Os.
            </label>
          </Bevestiging>
        ) : (
          <Button
            type="button"
            variant="laatste"
            className="self-start"
            onClick={() => {
              setGoedgekeurd(false);
              setVraag(true);
            }}
          >
            Import publiceren
          </Button>
        ))}
      {melding && <Melding soort={melding.ok ? "gelukt" : "fout"}>{melding.tekst}</Melding>}
    </section>
  );
}
