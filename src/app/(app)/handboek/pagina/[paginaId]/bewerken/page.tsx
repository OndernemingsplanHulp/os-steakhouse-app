import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { BereikLabel } from "@/kern/ui/labels";
import { paginaWeergave } from "@/modules/handboek/service";
import { HandboekWerkbalk } from "../../../handboek-werkbalk";
import { Editor } from "./editor";

export default async function Bewerken({
  params,
}: PageProps<"/handboek/pagina/[paginaId]/bewerken">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await paginaWeergave(gebruiker.id, paginaId);
  // Alleen wie de pagina mag wijzigen; voor anderen bestaat dit scherm niet.
  if (!data || !data.magWijzigen) notFound();
  const { pagina, versie } = data;

  return (
    <>
      <HandboekWerkbalk terug={`/handboek/pagina/${pagina.id}`} titel={pagina.hoofdstukNaam} />
      <Inhoudsvlak>
        <div className="flex items-center gap-3">
          <h1 className="text-[28px] font-bold tracking-tight">Pagina wijzigen</h1>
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
