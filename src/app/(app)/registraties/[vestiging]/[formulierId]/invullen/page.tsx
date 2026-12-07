import { notFound, redirect } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { invulGegevens, vandaag } from "@/modules/registraties/service";
import { Werkbalk } from "../../../../werkbalk";
import { Invulformulier } from "../../../invulformulier";
import { dagNaam } from "../../../weergave";

/** Registratie invullen voor vandaag (of een eerdere dag via ?datum=). */
export default async function Invullen({ params, searchParams }: PageProps<"/registraties/[vestiging]/[formulierId]/invullen">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging, formulierId } = await params;
  const { datum } = await searchParams;
  const data = await invulGegevens(gebruiker.id, vestiging, formulierId, typeof datum === "string" ? datum : undefined);
  if (!data) notFound();
  const basisUrl = `/registraties/${data.vestiging.code.toLowerCase()}/${data.formulier.id}`;
  if (data.afgerondId) redirect(`${basisUrl}/registratie/${data.afgerondId}`);

  return (
    <>
      <Werkbalk terug={basisUrl} titel={`${data.formulier.naam} · ${data.vestiging.naam}`} />
      <Inhoudsvlak>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]">
            {data.formulier.naam}
            <span className="block text-base font-normal text-muted-foreground">{dagNaam(data.datum)}</span>
          </h1>
          <Invulformulier
            key={`${data.datum}-${data.versieId}`}
            basisUrl={basisUrl}
            vestigingId={data.vestiging.id}
            vestigingNaam={data.vestiging.naam}
            formulierId={data.formulier.id}
            versieId={data.versieId}
            rekenmodel={data.formulier.rekenmodel}
            definitie={data.definitie}
            datum={data.datum}
            vandaag={vandaag()}
            waarden={data.waarden}
            concept={data.concept}
            namen={data.namen}
          />
        </div>
      </Inhoudsvlak>
    </>
  );
}
