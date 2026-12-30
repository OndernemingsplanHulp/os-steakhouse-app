"use client";
/** Correctie op een afgeronde registratie: nieuwe versie met verplichte reden; het origineel blijft. */
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import type { Definitie, Waarde, Waarden } from "@/modules/registraties/definitie";
import { bereken } from "@/modules/registraties/rekenen";
import { corrigeerActie } from "./acties";
import { FormulierVelden, opschonen } from "./velden";

export function CorrectieFormulier(p: {
  basisUrl: string;
  vorigeId: string;
  rekenmodel: string | null;
  definitie: Definitie;
  waarden: Waarden;
}) {
  const router = useRouter();
  const [waarden, setWaarden] = useState<Waarden>(p.waarden);
  const [reden, setReden] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();
  useVerlaatWaarschuwing(!bezig && (waarden !== p.waarden || reden !== ""));
  const { uitkomsten, meldingen } = useMemo(
    () => bereken(p.rekenmodel, p.definitie, opschonen(p.definitie, waarden)),
    [p.rekenmodel, p.definitie, waarden],
  );
  const zet = (sleutel: string, w: Waarde | undefined) =>
    setWaarden((oud) => {
      const nieuw = { ...oud };
      if (w === undefined) delete nieuw[sleutel];
      else nieuw[sleutel] = w;
      return nieuw;
    });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setFout(null);
          const r = await corrigeerActie({
            vorigeId: p.vorigeId,
            waardenJson: JSON.stringify(opschonen(p.definitie, waarden)),
            reden,
          });
          if (!r.ok) return setFout(r.fout);
          router.push(`${p.basisUrl}/registratie/${r.data.id}`);
        });
      }}
    >
      <fieldset disabled={!klaar} className="contents">
        <FormulierVelden definitie={p.definitie} waarden={waarden} zet={zet} uitkomsten={uitkomsten} meldingen={meldingen} namen={[]} />
      </fieldset>
      <section className="rounded-2xl border border-messing/50 bg-card p-4 sm:p-6">
        <label htmlFor="reden" className="mb-2 block text-base font-semibold">
          Reden van de correctie <span className="text-messing">*</span>
        </label>
        <textarea
          id="reden"
          required
          disabled={!klaar}
          maxLength={1000}
          value={reden}
          onChange={(e) => setReden(e.target.value)}
          className="min-h-24 w-full rounded-lg border border-input bg-background px-3 py-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </section>
      <div className="flex flex-wrap items-center gap-3">
        {fout && (
          <p role="alert" className="flex-1 text-destructive">
            {fout}
          </p>
        )}
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Annuleren
        </Button>
        <Button type="submit" disabled={bezig}>
          Correctie opslaan
        </Button>
      </div>
    </form>
  );
}
