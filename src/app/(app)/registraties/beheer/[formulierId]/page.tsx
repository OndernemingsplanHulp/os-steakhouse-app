import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { datumTijd } from "@/kern/ui/datum";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { BereikLabel, StatusLabel } from "@/kern/ui/labels";
import { formulierVoorBeheer } from "@/modules/registraties/service";
import { Werkbalk } from "../../../werkbalk";
import { FormulierEditor } from "./formulier-editor";

/** Eén registratieformulier aanpassen en publiceren. */
export default async function FormulierBeheren({ params }: PageProps<"/registraties/beheer/[formulierId]">) {
  const gebruiker = await vereisGebruiker();
  const { formulierId } = await params;
  const data = await formulierVoorBeheer(gebruiker.id, formulierId);
  if (!data) notFound();
  const f = data.formulier;

  return (
    <>
      <Werkbalk terug="/registraties/beheer" titel={`Beheer · ${f.naam}`} />
      <Inhoudsvlak>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          <Paginakop
            titel={f.naam}
            onder={
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <BereikLabel vestigingNaam={f.vestigingNaam} />
                {f.gearchiveerd && <StatusLabel status="gearchiveerd" />}
                Versie {data.versie.nummer}, gepubliceerd {datumTijd(data.versie.op)}
              </p>
            }
          />
          <FormulierEditor
            key={data.versie.id}
            formulierId={f.id}
            naam={f.naam}
            rekenmodel={f.rekenmodel}
            gearchiveerd={f.gearchiveerd}
            versienummer={data.versie.nummer}
            definitie={data.definitie}
          />
        </div>
      </Inhoudsvlak>
    </>
  );
}
