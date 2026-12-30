import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { datumTijd } from "@/kern/ui/datum";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { BereikLabel, StatusLabel } from "@/kern/ui/labels";
import { TYPE_NAAM } from "@/modules/registraties/taken";
import { lijstVoorBeheer } from "@/modules/registraties/taken-service";
import { Werkbalk } from "../../../werkbalk";
import { WeeklijstEditor } from "./weeklijst-editor";

/** Eén lijst aanpassen in de weeklijst-editor en publiceren. */
export default async function LijstBeheren({ params }: PageProps<"/beheer/taken/[lijstId]">) {
  const gebruiker = await vereisGebruiker();
  const { lijstId } = await params;
  const data = await lijstVoorBeheer(gebruiker.id, lijstId);
  if (!data) notFound();
  const l = data.lijst;
  return (
    <>
      <Werkbalk terug={`/beheer/taken${l.vestigingCode ? `?vestiging=${l.vestigingCode.toLowerCase()}` : ""}`} titel={`Beheer · ${l.naam}`} />
      <Inhoudsvlak breed>
        <Paginakop
          titel={l.naam}
          onder={
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <BereikLabel vestigingNaam={l.vestigingNaam} />
              {l.gearchiveerd && <StatusLabel status="gearchiveerd" />}
              {TYPE_NAAM[data.definitie.type]} · versie {data.versie.nummer}, gepubliceerd {datumTijd(data.versie.op)}
            </p>
          }
        />
        <WeeklijstEditor
          key={data.versie.nummer}
          lijstId={l.id}
          naam={l.naam}
          gearchiveerd={l.gearchiveerd}
          versienummer={data.versie.nummer}
          definitie={data.definitie}
        />
      </Inhoudsvlak>
    </>
  );
}
