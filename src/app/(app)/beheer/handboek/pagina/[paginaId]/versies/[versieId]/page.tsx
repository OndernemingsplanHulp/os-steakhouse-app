import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { datumTijd } from "@/kern/ui/datum";
import { Inhoudsvlak, TITEL } from "@/kern/ui/kop";
import { GeenToegangFout } from "@/kern/rechten";
import { versieBekijken } from "@/modules/handboek/service";
import { Inhoud } from "@/app/(app)/handboek/inhoud";
import { Werkbalk } from "../../../../../../werkbalk";
import { appPagina } from "../../../../../naar-app";
import { HerstelKnop } from "../herstel-knop";

export default async function Versie({
  params,
}: PageProps<"/beheer/handboek/pagina/[paginaId]/versies/[versieId]">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId, versieId } = await params;
  const { pagina, versie } = await versieBekijken(gebruiker.id, paginaId, versieId).catch((f) => {
    if (f instanceof GeenToegangFout) notFound();
    throw f;
  });

  return (
    <>
      <Werkbalk
        app={await appPagina(gebruiker.id, pagina.id)}
        terug={`/beheer/handboek/pagina/${pagina.id}/versies`}
        titel={pagina.titel}
      />
      <Inhoudsvlak>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-messing/60 p-4 sm:p-6">
          <p className="text-sm">
            Je bekijkt <strong>versie {versie.versienummer}</strong> van{" "}
            {datumTijd(versie.gewijzigdOp)} door {versie.gewijzigdDoor}.
          </p>
          <HerstelKnop
            paginaId={pagina.id}
            versieId={versie.id}
            versienummer={versie.versienummer}
          />
        </div>
        <article className="flex flex-col gap-6">
          <h1 className={TITEL}>
            {versie.titel}
          </h1>
          <Inhoud inhoud={versie.inhoud} />
        </article>
      </Inhoudsvlak>
    </>
  );
}
