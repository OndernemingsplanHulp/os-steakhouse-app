"use client";
/**
 * Een registratie invullen: tussentijds opslaan als concept (bijv. gedurende de dag) en afronden
 * bij de dagafsluiting. Pas na afronden is hij onveranderbaar. Berekeningen lopen live mee; de
 * server rekent bij afronden zelf opnieuw.
 */
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import type { Definitie, Waarde, Waarden } from "@/modules/registraties/definitie";
import { bereken } from "@/modules/registraties/rekenen";
import { rondAfActie, slaConceptOpActie, verwijderConceptActie } from "./acties";
import { FormulierVelden, opschonen } from "./velden";
import { tijd } from "./weergave";

type Props = {
  basisUrl: string;
  vestigingId: string;
  vestigingNaam: string;
  formulierId: string;
  versieId: string;
  rekenmodel: string | null;
  definitie: Definitie;
  datum: string;
  vandaag: string;
  waarden: Waarden;
  concept: { bijgewerktOp: Date } | null;
  namen: string[];
};

export function Invulformulier(p: Props) {
  const router = useRouter();
  const [waarden, setWaarden] = useState<Waarden>(p.waarden);
  const [gewijzigd, setGewijzigd] = useState(false);
  const [bewaard, setBewaard] = useState<Date | null>(p.concept?.bijgewerktOp ?? null);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();

  const { uitkomsten, meldingen } = useMemo(
    () => bereken(p.rekenmodel, p.definitie, opschonen(p.definitie, waarden)),
    [p.rekenmodel, p.definitie, waarden],
  );

  // Waarschuwen bij weggaan met niet-opgeslagen wijzigingen.
  useEffect(() => {
    if (!gewijzigd) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [gewijzigd]);

  const zet = (sleutel: string, w: Waarde | undefined) => {
    setWaarden((oud) => {
      const nieuw = { ...oud };
      if (w === undefined) delete nieuw[sleutel];
      else nieuw[sleutel] = w;
      return nieuw;
    });
    setGewijzigd(true);
  };

  const invoer = (datum = p.datum) => ({
    vestigingId: p.vestigingId,
    formulierId: p.formulierId,
    versieId: p.versieId,
    datum,
    waardenJson: JSON.stringify(opschonen(p.definitie, waarden)),
  });

  const slaOp = (daarna?: () => void) =>
    start(async () => {
      setFout(null);
      const r = await slaConceptOpActie(invoer());
      if (!r.ok) return setFout(r.fout);
      setBewaard(new Date(r.data.bijgewerktOp));
      setGewijzigd(false);
      daarna?.();
    });

  const rondAf = () =>
    start(async () => {
      setFout(null);
      const r = await rondAfActie(invoer());
      if (!r.ok) return setFout(r.fout);
      setGewijzigd(false);
      router.push(`${p.basisUrl}/registratie/${r.data.id}?afgerond=1`);
    });

  const kiesDatum = (datum: string) => {
    if (!datum || datum === p.datum) return;
    const ga = () => router.push(`${p.basisUrl}/invullen?datum=${datum}`);
    // Eerst bewaren, zodat er niets verloren gaat.
    if (gewijzigd) slaOp(ga);
    else ga();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 rounded-2xl bg-card p-5 sm:grid-cols-2">
        <div>
          <label htmlFor="datum" className="mb-1.5 block text-base">
            Datum
          </label>
          <input
            id="datum"
            type="date"
            disabled={!klaar}
            max={p.vandaag}
            value={p.datum}
            onChange={(e) => kiesDatum(e.target.value)}
            className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base [color-scheme:dark]"
          />
        </div>
        <div>
          <p className="mb-1.5 text-base">Vestiging</p>
          <p className="flex h-12 items-center rounded-lg bg-secondary px-3 text-muted-foreground">{p.vestigingNaam}</p>
        </div>
      </div>

      <fieldset disabled={!klaar} className="contents">
        <FormulierVelden definitie={p.definitie} waarden={waarden} zet={zet} uitkomsten={uitkomsten} meldingen={meldingen} namen={p.namen} />
      </fieldset>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-12 sm:px-12">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground" aria-live="polite">
          {fout ? (
            <span role="alert" className="text-destructive">
              {fout}
            </span>
          ) : gewijzigd ? (
            "Niet opgeslagen wijzigingen"
          ) : bewaard ? (
            `Concept bewaard om ${tijd(bewaard)}`
          ) : (
            "Nog niets opgeslagen"
          )}
        </p>
        {p.concept && !gewijzigd && (
          <BevestigKnop
            vraag="Concept weggooien?"
            bevestigLabel="Ja, weggooien"
            variant="ghost"
            disabled={bezig}
            onBevestig={() =>
              start(async () => {
                const r = await verwijderConceptActie({ vestigingId: p.vestigingId, formulierId: p.formulierId, datum: p.datum });
                if (!r.ok) return setFout(r.fout);
                router.push(p.basisUrl);
              })
            }
          >
            Concept weggooien
          </BevestigKnop>
        )}
        <Button type="button" variant="outline" disabled={bezig || !klaar} onClick={() => slaOp()}>
          Opslaan als concept
        </Button>
        <BevestigKnop
          vraag="Afronden? Daarna kan alleen een manager nog corrigeren."
          bevestigLabel="Ja, afronden"
          variant="default"
          disabled={bezig || !klaar}
          onBevestig={rondAf}
        >
          Afronden
        </BevestigKnop>
      </div>
    </div>
  );
}
