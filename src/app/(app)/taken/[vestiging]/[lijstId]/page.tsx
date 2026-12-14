import Link from "next/link";
import { Printer } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { AFDELING_NAAM, DAGNAMEN, dagIndex } from "@/modules/registraties/taken";
import { takenLijst } from "@/modules/registraties/taken-service";
import { Werkbalk } from "../../../werkbalk";
import { LijstInvullen } from "./lijst";

type Props = {
  params: Promise<{ vestiging: string; lijstId: string }>;
  searchParams: Promise<{ datum?: string; corrigeren?: string }>;
};

/** Eén lijst: vandaag invullen (automatisch bewaren), andere dagen bekijken, of corrigeren. */
export default async function TakenLijst({ params, searchParams }: Props) {
  const { vestiging: code, lijstId } = await params;
  const { datum, corrigeren } = await searchParams;
  const gebruiker = await vereisGebruiker();
  const data = await takenLijst(gebruiker.id, code, lijstId, datum);
  const terug = `/taken/${code.toLowerCase()}`;
  if (!data) {
    return (
      <>
        <Werkbalk terug={terug} titel="Taken & checklists" />
        <NietGevonden />
      </>
    );
  }
  const d = dagIndex(data.datum);
  const modus = data.bewerkbaar ? "invullen" : corrigeren === "1" && data.magCorrigeren ? "corrigeren" : "bekijken";
  const zoek = new URLSearchParams({ afd: data.lijst.afdeling, ...(data.datum !== data.vandaag ? { datum: data.datum } : {}) });
  return (
    <>
      <Werkbalk
        terug={`${terug}?${zoek}`}
        titel={`${data.vestiging.naam} · ${AFDELING_NAAM[data.lijst.afdeling]} · ${DAGNAMEN[d]}`}
        acties={
          <Link
            href={`${terug}/${data.lijst.id}/print${data.datum !== data.vandaag ? `?datum=${data.datum}` : ""}`}
            className={buttonVariants({ variant: "tekst" })}
          >
            <Printer aria-hidden className="size-5" />
            Printen
          </Link>
        }
      />
      <LijstInvullen
        key={`${data.lijst.versieId}-${data.datum}-${modus}`}
        modus={modus}
        terug={`${terug}?${zoek}`}
        basisUrl={`${terug}/${data.lijst.id}`}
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
    </>
  );
}
