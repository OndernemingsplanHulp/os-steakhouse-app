import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, TITEL } from "@/kern/ui/kop";
import { BereikLabel } from "@/kern/ui/labels";
import { paginaBeheer } from "@/modules/handboek/service";
import { Werkbalk } from "../../../../../werkbalk";
import { appPagina } from "../../../../naar-app";
import { Editor } from "./editor";

export default async function Bewerken({
  params,
}: PageProps<"/beheer/handboek/pagina/[paginaId]/bewerken">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await paginaBeheer(gebruiker.id, paginaId);
  // Alleen wie de pagina mag wijzigen; voor anderen bestaat dit scherm niet.
  if (!data) notFound();
  const { pagina, versie } = data;

  return (
    <>
      <Werkbalk app={await appPagina(gebruiker.id, pagina.id)} terug={`/beheer/handboek/pagina/${pagina.id}`} titel={versie.titel} />
      <Inhoudsvlak>
        <div className="flex items-center gap-3">
          <h1 className={TITEL}>Pagina wijzigen</h1>
          <BereikLabel vestigingNaam={pagina.vestigingNaam} />
        </div>
        <Editor
          paginaId={pagina.id}
          titel={versie.titel}
          inhoud={versie.inhoud}
          basisVersie={versie.versienummer}
        />
      </Inhoudsvlak>
    </>
  );
}
