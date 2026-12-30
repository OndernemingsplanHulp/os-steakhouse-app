import Link from "next/link";
import { Printer } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { AFDELING_NAAM, DAGNAMEN, dagIndex, verschuif } from "@/modules/registraties/taken";
import { takenLijst, takenOverzicht, takenVestigingen } from "@/modules/registraties/taken-service";
import { dagNaam } from "../../../registraties/weergave";
import { Schil } from "../../../schil";
import { Werkbalk } from "../../../werkbalk";
import { ZijbalkKnop } from "../../../zijbalk-schil";
import { DatumKiezer } from "../../datum-kiezer";
import { opVolgorde } from "../../blokken";
import { TakenZijbalk } from "../../taken-zijbalk";
import { LijstInvullen } from "./lijst";

type Props = {
  params: Promise<{ vestiging: string; lijstId: string }>;
  searchParams: Promise<{ datum?: string; corrigeren?: string }>;
};

/** Eén lijst, met links de andere lijsten van de dag. Vandaag invullen, andere dagen bekijken, of corrigeren. */
export default async function TakenLijst({ params, searchParams }: Props) {
  const { vestiging: code, lijstId } = await params;
  const { datum, corrigeren } = await searchParams;
  const gebruiker = await vereisGebruiker();
  const [data, overzicht, vestigingen] = await Promise.all([
    takenLijst(gebruiker.id, code, lijstId, datum),
    takenOverzicht(gebruiker.id, code, datum),
    takenVestigingen(gebruiker.id),
  ]);
  const terug = `/taken/${code.toLowerCase()}`;
  if (!data || !overzicht) {
    return (
      <>
        <Werkbalk terug={terug} titel="Taken & checklists" />
        <NietGevonden />
      </>
    );
  }
  const d = dagIndex(data.datum);
  const modus = data.bewerkbaar ? "invullen" : corrigeren === "1" && data.magCorrigeren ? "corrigeren" : "bekijken";
  const isVandaag = data.datum === data.vandaag;
  const zoek = isVandaag ? "" : `?datum=${data.datum}`;
  const basisUrl = `${terug}/${data.lijst.id}`;
  const volgorde = opVolgorde(overzicht.lijsten);
  const plek = volgorde.findIndex((l) => l.id === data.lijst.id);
  const [vorige, volgende] = plek < 0 ? [] : [volgorde[plek - 1], volgorde[plek + 1]];
  const stap = "flex min-h-12 min-w-0 items-center rounded-xl px-1 text-messing hover:underline";
  return (
    <Schil
      label="Lijsten"
      zijbalk={
        <TakenZijbalk
          key={`${code}-${data.lijst.afdeling}`}
          vestigingen={vestigingen}
          code={data.vestiging.code}
          lijsten={overzicht.lijsten}
          actief={data.lijst.id}
          afdeling={data.lijst.afdeling}
          zoek={zoek}
        />
      }
    >
      <Werkbalk
        links={<ZijbalkKnop />}
        terug={`${terug}${zoek}`}
        titel={`Taken & checklists – ${data.lijst.naam}`}
        beheer={overzicht.magBeheren ? `/beheer/taken?vestiging=${code.toLowerCase()}` : undefined}
        acties={
          <Link href={`${basisUrl}/print${zoek}`} aria-label="Printen" title="Printen" className={buttonVariants({ variant: "werkbalk", size: "icon" })}>
            <Printer aria-hidden className="size-6" strokeWidth={1.75} />
          </Link>
        }
      />
      <LijstInvullen
        key={`${data.lijst.versieId}-${data.datum}-${modus}`}
        modus={modus}
        kop={
          // Tijdens corrigeren geen andere dag kiezen: dan raak je de correctie kwijt.
          modus !== "corrigeren" && (
            <DatumKiezer
              datum={data.datum}
              label={isVandaag ? `Vandaag, ${dagNaam(data.datum, true).toLowerCase()}` : dagNaam(data.datum, true)}
              vorige={verschuif(data.datum, -1)}
              volgende={verschuif(data.datum, 1)}
              basisUrl={basisUrl}
            />
          )
        }
        onder={
          (vorige || volgende) && (
            <nav aria-label="Vorige en volgende lijst" className="mt-8 mb-4 flex items-center justify-between gap-3 border-t border-border pt-3">
              {vorige ? (
                <Link href={`${terug}/${vorige.id}${zoek}`} className={stap}>
                  <span className="truncate">‹ {vorige.naam}</span>
                </Link>
              ) : (
                <span />
              )}
              {volgende && (
                <Link href={`${terug}/${volgende.id}${zoek}`} className={stap}>
                  <span className="truncate">{volgende.naam} ›</span>
                </Link>
              )}
            </nav>
          )
        }
        afdeling={AFDELING_NAAM[data.lijst.afdeling]}
        basisUrl={basisUrl}
        vestigingId={data.vestiging.id}
        lijst={data.lijst}
        magBeheren={data.magBeheren}
        datum={data.datum}
        morgen={DAGNAMEN[(d + 1) % 7]!}
        dagkaart={DAGNAMEN[d]!}
        regels={data.regels}
        waarden={data.waarden}
        namen={data.namen}
        ik={{ id: gebruiker.id, naam: gebruiker.naam }}
        concept={data.concept}
        afgerond={data.afgerond}
        magCorrigeren={data.magCorrigeren}
        melding={data.melding}
      />
    </Schil>
  );
}
