import { notFound, redirect } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, TITEL } from "@/kern/ui/kop";
import { invulGegevens, vandaag } from "@/modules/registraties/service";
import { Invulformulier } from "../../../invulformulier";
import { RegistratiesSchil } from "../../../registraties-schil";
import { NIEUW } from "../../../teksten";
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
    <RegistratiesSchil gebruikerId={gebruiker.id} code={vestiging} formulier={data.formulier} actief="vandaag" terug={basisUrl}>
      <Inhoudsvlak className="pb-0">
        <Invulformulier
          key={`${data.vestiging.id}-${data.versieId}-${data.datum}`}
          titel={
            <h1 className={TITEL}>
              {data.concept ? NIEUW.concept : NIEUW.geen}
              <span className="mt-2 block text-sm font-normal tracking-normal text-muted-foreground">
                {data.formulier.naam} · {data.vestiging.naam} · {dagNaam(data.datum)}
              </span>
            </h1>
          }
          basisUrl={basisUrl}
          vestigingId={data.vestiging.id}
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
      </Inhoudsvlak>
    </RegistratiesSchil>
  );
}
