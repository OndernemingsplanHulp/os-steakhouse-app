"use client";
/**
 * Een registratie invullen: bewaart zichzelf als concept (bijv. gedurende de dag); afronden bij de
 * dagafsluiting. Pas na afronden is hij onveranderbaar. Berekeningen lopen live mee; de server
 * rekent bij afronden zelf opnieuw.
 */
import { useRouter } from "next/navigation";
import { useImperativeHandle, useMemo, useRef, useState, useTransition, type ReactNode, type Ref } from "react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Melding } from "@/kern/ui/melding";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import { alleVelden, isIngevuld, type Definitie, type Waarden } from "@/modules/registraties/definitie";
import { bereken } from "@/modules/registraties/rekenen";
import { Dagbalk } from "../dagbalk";
import { rondAfActie } from "./acties";
import { useConcept } from "./gebruik-concept";
import { AfrondPaneel, BalkKnoppen, BewaarStand, Invulbalk, probeer } from "./invulbalk";
import { FormulierVelden, opschonen } from "./velden";

type Props = {
  /** De titel, onder de dagbalk. */
  titel: ReactNode;
  basisUrl: string;
  vestigingId: string;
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

type Bewaar = () => Promise<boolean>;

/** De dagbalk blijft staan bij het wisselen van dag (focus en voorlezen); het formulier eronder begint opnieuw. */
export function Invulformulier(p: Props) {
  const bewaar = useRef<Bewaar>(null);
  return (
    <>
      <Dagbalk
        datum={p.datum}
        vandaag={p.vandaag}
        basisUrl={`${p.basisUrl}/invullen`}
        zin="Je vult een eerdere dag in."
        eerst={async () => (await bewaar.current?.()) ?? true}
      />
      {p.titel}
      <FormulierVanDag key={`${p.vestigingId}-${p.versieId}-${p.datum}`} {...p} bewaar={bewaar} />
    </>
  );
}

function FormulierVanDag(p: Props & { bewaar: Ref<Bewaar> }) {
  const router = useRouter();
  const c = useConcept(p);
  const { waarden, status, botsing } = c;
  useImperativeHandle(p.bewaar, () => c.bewaar, [c.bewaar]);
  const [afronden, setAfronden] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();

  const schoon = useMemo(() => opschonen(p.definitie, waarden), [p.definitie, waarden]);
  const { uitkomsten, meldingen } = useMemo(() => bereken(p.rekenmodel, p.definitie, schoon), [p.rekenmodel, p.definitie, schoon]);

  // Een klik binnen de app is geen probleem zolang het bewaren op de achtergrond lukt.
  useVerlaatWaarschuwing(c.onrustig, status.soort === "fout" || !!botsing);

  const leeg = alleVelden(p.definitie).filter((v) => {
    const w = schoon[v.sleutel];
    return !["berekend", "instructie", "jaNee"].includes(v.type) && (!isIngevuld(v, w) || (typeof w === "object" && Object.keys(w!).length === 0));
  });
  const verplicht = leeg.filter((v) => "verplicht" in v && v.verplicht);

  const rondAf = () =>
    start(async () => {
      setFout(null);
      if (!(await c.bewaar())) return setFout("Niet alles is bewaard. Sluit dit paneel en kijk onderin wat er aan de hand is.");
      const { vestigingId, formulierId, versieId, datum } = p;
      const r = await probeer(rondAfActie({ vestigingId, formulierId, versieId, datum, waardenJson: JSON.stringify(schoon), basis: c.basis() }));
      if (!r.ok) return setFout(r.fout);
      router.push(`${p.basisUrl}/registratie/${r.data.id}?afgerond=1`);
    });

  return (
    <>
      <fieldset disabled={!klaar || bezig} className="contents">
        <FormulierVelden definitie={p.definitie} waarden={waarden} zet={c.zet} uitkomsten={uitkomsten} meldingen={meldingen} namen={p.namen} />
      </fieldset>

      <Invulbalk>
        {botsing && (
          <Melding soort="waarschuwing" className="w-full">
            <p>
              {botsing.door} heeft intussen ook gewijzigd: {botsing.velden}. Wat jij hebt ingevuld staat er nog, maar is niet bewaard.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={() => c.kies(true)}>
                Mijn invoer bewaren
              </Button>
              <Button type="button" variant="outline" className="text-foreground" onClick={() => c.kies(false)}>
                Andere invoer overnemen
              </Button>
            </div>
          </Melding>
        )}
        {c.verouderd && (
          <Melding soort="waarschuwing" className="w-full">
            Het registratieformulier is intussen gewijzigd. Wat je hebt ingevuld is bewaard.{" "}
            <button type="button" className="min-h-12 underline underline-offset-2" onClick={async () => (await c.bewaar()) && router.refresh()}>
              Laad de pagina opnieuw
            </button>
          </Melding>
        )}
        {!botsing && <BewaarStand status={status} onrustig={c.onrustig} opnieuw={c.bewaar} />}
        <BalkKnoppen>
          {p.concept && (
            <BevestigKnop
              vraag="Concept weggooien?"
              bevestigLabel="Ja, weggooien"
              soort="destructive"
              variant="ghost"
              disabled={bezig}
              onBevestig={() => start(async () => void ((await c.gooiWeg()) && router.push(p.basisUrl)))}
            >
              Concept weggooien
            </BevestigKnop>
          )}
          <Button type="button" variant={afronden ? "outline" : "laatste"} disabled={bezig || !klaar || !!botsing} onClick={() => setAfronden(true)}>
            Afronden
          </Button>
        </BalkKnoppen>
      </Invulbalk>

      {afronden && (
        <AfrondPaneel
          wat="registratie"
          vraag={verplicht.length ? "Nog niet alles is ingevuld" : "Registratie afronden?"}
          openKop={verplicht.length ? "Vul eerst in:" : "Niet ingevuld:"}
          open={(verplicht.length ? verplicht : leeg).map((v) => v.label)}
          uit={verplicht.length > 0}
          bezig={bezig}
          fout={fout}
          sluit={() => {
            setAfronden(false);
            setFout(null);
          }}
          rondAf={rondAf}
        />
      )}
    </>
  );
}
