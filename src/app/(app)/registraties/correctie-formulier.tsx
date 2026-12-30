"use client";
/** Correctie op een afgeronde registratie: nieuwe versie met verplichte reden; het origineel blijft. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Button, buttonVariants } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Melding } from "@/kern/ui/melding";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import type { Definitie, Waarde, Waarden } from "@/modules/registraties/definitie";
import { bereken } from "@/modules/registraties/rekenen";
import { corrigeerActie } from "./acties";
import { BalkKnoppen, BalkTekst, Invulbalk, probeer, RedenVeld } from "./invulbalk";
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

  const bewaar = () =>
    start(async () => {
      setFout(null);
      const r = await probeer(corrigeerActie({ vorigeId: p.vorigeId, waardenJson: JSON.stringify(opschonen(p.definitie, waarden)), reden }));
      if (!r.ok) return setFout(r.fout);
      router.push(`${p.basisUrl}/registratie/${r.data.id}`);
    });

  return (
    <>
      <fieldset disabled={!klaar || bezig} className="contents">
        <FormulierVelden definitie={p.definitie} waarden={waarden} zet={zet} uitkomsten={uitkomsten} meldingen={meldingen} namen={[]} />
        <RedenVeld reden={reden} zet={setReden} />
      </fieldset>
      <Invulbalk>
        {fout && (
          <Melding soort="fout" className="w-full">
            {fout}
          </Melding>
        )}
        <BalkTekst>Het origineel blijft bewaard</BalkTekst>
        <BalkKnoppen>
          <Button type="button" bezig={bezig} disabled={!reden.trim()} onClick={bewaar}>
            Correctie bewaren
          </Button>
          <Link href={`${p.basisUrl}/registratie/${p.vorigeId}`} className={buttonVariants({ variant: "ghost" })}>
            Annuleren
          </Link>
        </BalkKnoppen>
      </Invulbalk>
    </>
  );
}
