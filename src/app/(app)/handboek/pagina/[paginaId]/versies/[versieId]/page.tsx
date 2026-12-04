import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { datumTijd } from "@/kern/ui/datum";
import { Kruimelpad } from "@/kern/ui/kruimelpad";
import { GeenToegangFout } from "@/kern/rechten";
import { versieBekijken } from "@/modules/handboek/service";
import { Inhoud } from "../../../../inhoud";
import { HerstelKnop } from "../herstel-knop";

export default async function Versie({ params }: PageProps<"/handboek/pagina/[paginaId]/versies/[versieId]">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId, versieId } = await params;
  const { pagina, versie } = await versieBekijken(gebruiker.id, paginaId, versieId).catch((f) => {
    if (f instanceof GeenToegangFout) notFound();
    throw f;
  });

  return (
    <main className="flex flex-col gap-6">
      <Kruimelpad
        stappen={[
          { label: "Start", href: "/" },
          { label: "Handboek", href: "/handboek" },
          { label: pagina.titel, href: `/handboek/pagina/${pagina.id}` },
          { label: "Versies", href: `/handboek/pagina/${pagina.id}/versies` },
          { label: `Versie ${versie.versienummer}` },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-messing/60 p-4">
        <p className="text-sm">
          Je bekijkt <strong>versie {versie.versienummer}</strong> van {datumTijd(versie.gewijzigdOp)} door{" "}
          {versie.gewijzigdDoor}.
        </p>
        <HerstelKnop paginaId={pagina.id} versieId={versie.id} versienummer={versie.versienummer} />
      </div>
      <article className="flex flex-col gap-6">
        <h1 className="border-b border-border pb-4 text-2xl font-semibold tracking-wide uppercase">{versie.titel}</h1>
        <Inhoud inhoud={versie.inhoud} />
      </article>
    </main>
  );
}
