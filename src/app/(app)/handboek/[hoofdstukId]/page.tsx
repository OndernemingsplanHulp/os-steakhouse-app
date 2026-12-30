import { notFound, redirect } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { metNummer } from "@/modules/handboek/nummering";
import { HandboekWerkbalk } from "../handboek-werkbalk";
import { haalNavigatie } from "../navigatie";
import { directePagina } from "../secties";

/** Startpagina van een sectie: titel en inleiding. De pagina's staan in de zijbalk. */
export default async function Sectie({ params }: PageProps<"/handboek/[hoofdstukId]">) {
  const gebruiker = await vereisGebruiker();
  const { hoofdstukId } = await params;
  const sectie = (await haalNavigatie(gebruiker.id)).find((s) => s.id === hoofdstukId);
  if (!sectie) notFound();
  const direct = directePagina(sectie);
  if (direct) redirect(direct);

  return (
    <>
      <HandboekWerkbalk terug="/" titel={sectie.naam} />
      <Inhoudsvlak>
        <Paginakop titel={metNummer(sectie.nummer, sectie.naam)} />
        {sectie.omschrijving ? (
          <p className="text-lg leading-relaxed whitespace-pre-line">{sectie.omschrijving}</p>
        ) : (
          <p className="text-muted-foreground">Kies links een pagina.</p>
        )}
      </Inhoudsvlak>
    </>
  );
}
