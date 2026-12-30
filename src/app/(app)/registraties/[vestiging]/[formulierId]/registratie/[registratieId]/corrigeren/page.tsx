import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, TITEL } from "@/kern/ui/kop";
import { registratieDetail, vandaag } from "@/modules/registraties/service";
import { Dagbalk } from "../../../../../../dagbalk";
import { RegistratiesSchil } from "../../../../../registraties-schil";
import { CorrectieFormulier } from "../../../../../correctie-formulier";

/** Correctie vastleggen (manager eigen vestiging, beheerder). Alleen op de laatste versie. */
export default async function Corrigeren({
  params,
}: PageProps<"/registraties/[vestiging]/[formulierId]/registratie/[registratieId]/corrigeren">) {
  const gebruiker = await vereisGebruiker();
  const { registratieId } = await params;
  const data = await registratieDetail(gebruiker.id, registratieId);
  if (!data || !data.magCorrigeren || data.versies[0]!.id !== data.gevraagd.id) notFound();
  const basis = `/registraties/${data.vestiging.code.toLowerCase()}/${data.formulier.id}`;
  const v = data.gevraagd;

  return (
    <RegistratiesSchil
      gebruikerId={gebruiker.id}
      code={data.vestiging.code}
      formulier={data.formulier}
      actief="eerder"
      terug={`${basis}/registratie/${v.id}`}
    >
      <Inhoudsvlak className="pb-0">
        {/* Tijdens corrigeren geen andere dag kiezen: dan raak je de correctie kwijt. */}
        <Dagbalk datum={data.datum} vandaag={vandaag()} zin="Je corrigeert een eerdere dag." />
        <h1 className={TITEL}>
          Correctie {data.formulier.naam}
          <span className="mt-2 block text-sm font-normal tracking-normal text-muted-foreground">
            {data.vestiging.naam}. Het origineel blijft bewaard.
          </span>
        </h1>
        <CorrectieFormulier
          basisUrl={basis}
          vorigeId={v.id}
          rekenmodel={data.formulier.rekenmodel}
          definitie={v.definitie}
          waarden={v.waarden}
        />
      </Inhoudsvlak>
    </RegistratiesSchil>
  );
}
