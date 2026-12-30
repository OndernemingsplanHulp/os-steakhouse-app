import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { registratieDetail } from "@/modules/registraties/service";
import { RegistratiesSchil } from "../../../../../registraties-schil";
import { CorrectieFormulier } from "../../../../../correctie-formulier";
import { dagNaam } from "../../../../../weergave";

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
      <Inhoudsvlak>
        <div className="flex w-full flex-col gap-4">
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]">
            Correctie {data.formulier.naam}
            <span className="block text-base font-normal text-muted-foreground">
              {dagNaam(data.datum)} · {data.vestiging.naam}. Het origineel blijft bewaard.
            </span>
          </h1>
          <CorrectieFormulier
            basisUrl={basis}
            vorigeId={v.id}
            rekenmodel={data.formulier.rekenmodel}
            definitie={v.definitie}
            waarden={v.waarden}
          />
        </div>
      </Inhoudsvlak>
    </RegistratiesSchil>
  );
}
