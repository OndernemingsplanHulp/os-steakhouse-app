import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Kruimelpad } from "@/kern/ui/kruimelpad";
import { BereikLabel } from "@/kern/ui/labels";
import { paginaWeergave } from "@/modules/handboek/service";
import { Editor } from "./editor";

export default async function Bewerken({ params }: PageProps<"/handboek/pagina/[paginaId]/bewerken">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await paginaWeergave(gebruiker.id, paginaId);
  // Alleen beheerders bewerken; voor anderen bestaat deze pagina niet.
  if (!data || !data.beheerder) notFound();
  const { pagina, versie } = data;

  return (
    <main className="flex flex-col gap-4">
      <Kruimelpad
        stappen={[
          { label: "Start", href: "/" },
          { label: "Handboek", href: "/handboek" },
          { label: pagina.hoofdstukNaam, href: `/handboek/${pagina.hoofdstukId}` },
          { label: versie.titel, href: `/handboek/pagina/${pagina.id}` },
          { label: "Bewerken" },
        ]}
      />
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold tracking-wide uppercase">Pagina bewerken</h1>
        <BereikLabel vestigingNaam={pagina.vestigingNaam} />
      </div>
      <Editor paginaId={pagina.id} titel={versie.titel} inhoud={versie.inhoud} basisVersie={versie.versienummer} />
    </main>
  );
}
