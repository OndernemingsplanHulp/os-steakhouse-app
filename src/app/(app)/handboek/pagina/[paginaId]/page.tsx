import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { datumTijd } from "@/kern/ui/datum";
import { Kruimelpad } from "@/kern/ui/kruimelpad";
import { BereikLabel } from "@/kern/ui/labels";
import { hoofdstukken, paginaWeergave, vestigingenVoorBereik } from "@/modules/handboek/service";
import { Inhoud } from "../../inhoud";
import { Beheerbalk } from "./beheerbalk";

export default async function Pagina({ params }: PageProps<"/handboek/pagina/[paginaId]">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await paginaWeergave(gebruiker.id, paginaId);
  if (!data) notFound();
  const { beheerder, pagina, versie, isConcept, vorige, volgende } = data;
  const [lijst, vestigingen] = beheerder
    ? await Promise.all([hoofdstukken(gebruiker.id), vestigingenVoorBereik(gebruiker.id)])
    : [null, []];

  return (
    <main className="flex flex-col gap-6">
      <Kruimelpad
        stappen={[
          { label: "Start", href: "/" },
          { label: "Handboek", href: "/handboek" },
          { label: pagina.hoofdstukNaam, href: `/handboek/${pagina.hoofdstukId}` },
          { label: versie.titel },
        ]}
      />

      {beheerder && (
        <Beheerbalk
          paginaId={pagina.id}
          versieId={versie.id}
          versienummer={versie.versienummer}
          isConcept={isConcept}
          gepubliceerd={pagina.gepubliceerdeVersieId !== null}
          gearchiveerd={pagina.gearchiveerd}
          hoofdstukId={pagina.hoofdstukId}
          vestigingId={pagina.vestigingId}
          hoofdstukken={(lijst?.hoofdstukken ?? []).filter((h) => !h.gearchiveerd).map(({ id, naam }) => ({ id, naam }))}
          vestigingen={vestigingen}
        />
      )}

      <article className="flex flex-col gap-6">
        <header className="flex flex-col gap-3 border-b border-border pb-4">
          <BereikLabel vestigingNaam={pagina.vestigingNaam} className="self-start" />
          <h1 className="text-2xl font-semibold tracking-wide uppercase sm:text-3xl">{versie.titel}</h1>
          <p className="text-sm text-muted-foreground">
            Bijgewerkt op {datumTijd(versie.gewijzigdOp)}
            {beheerder && ` door ${versie.gewijzigdDoor}`}
          </p>
        </header>
        <Inhoud inhoud={versie.inhoud} />
      </article>

      <nav aria-label="Vorige en volgende pagina" className="grid grid-cols-2 gap-3 border-t border-border pt-4">
        {vorige ? (
          <Link
            href={`/handboek/pagina/${vorige.id}`}
            className="flex min-h-14 items-center gap-2 rounded-xl border border-border px-3 hover:border-messing/60"
          >
            <ChevronLeft aria-hidden className="size-5 shrink-0" />
            <span className="flex min-w-0 flex-col">
              <span className="text-xs text-muted-foreground">Vorige</span>
              <span className="truncate">{vorige.titel}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {volgende && (
          <Link
            href={`/handboek/pagina/${volgende.id}`}
            className="flex min-h-14 items-center justify-end gap-2 rounded-xl border border-border px-3 text-right hover:border-messing/60"
          >
            <span className="flex min-w-0 flex-col">
              <span className="text-xs text-muted-foreground">Volgende</span>
              <span className="truncate">{volgende.titel}</span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </Link>
        )}
      </nav>
    </main>
  );
}
