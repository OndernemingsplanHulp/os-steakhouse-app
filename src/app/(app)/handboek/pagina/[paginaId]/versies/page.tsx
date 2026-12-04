import Link from "next/link";
import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { datumTijd } from "@/kern/ui/datum";
import { Kruimelpad } from "@/kern/ui/kruimelpad";
import { StatusLabel } from "@/kern/ui/labels";
import { GeenToegangFout } from "@/kern/rechten";
import { versies } from "@/modules/handboek/service";
import { HerstelKnop } from "./herstel-knop";

const BRON = { handmatig: "Bewerkt", import: "Geïmporteerd", ai: "AI-concept", herstel: "Teruggezet" } as const;

export default async function Versies({ params }: PageProps<"/handboek/pagina/[paginaId]/versies">) {
  const gebruiker = await vereisGebruiker();
  const { paginaId } = await params;
  const data = await versies(gebruiker.id, paginaId).catch((f) => {
    if (f instanceof GeenToegangFout) notFound();
    throw f;
  });
  const { pagina, versies: lijst, publicaties } = data;

  return (
    <main className="flex flex-col gap-6">
      <Kruimelpad
        stappen={[
          { label: "Start", href: "/" },
          { label: "Handboek", href: "/handboek" },
          { label: pagina.titel, href: `/handboek/pagina/${pagina.id}` },
          { label: "Versies" },
        ]}
      />
      <h1 className="text-2xl font-semibold tracking-wide uppercase">Versies</h1>
      <ol className="flex flex-col gap-2" aria-label="Versies">
        {lijst.map((v) => (
          <li
            key={v.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
          >
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">Versie {v.versienummer}</span>
                {v.id === pagina.gepubliceerdeVersieId && <StatusLabel status="gepubliceerd" />}
                <span className="text-sm text-muted-foreground">{BRON[v.bron]}</span>
              </div>
              <span className="text-sm text-muted-foreground">
                {datumTijd(v.gewijzigdOp)} · {v.gewijzigdDoor} · {v.titel}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/handboek/pagina/${pagina.id}/versies/${v.id}`}
                className={buttonVariants({ variant: "ghost" })}
              >
                Bekijken
              </Link>
              {v.versienummer !== lijst[0]!.versienummer && (
                <HerstelKnop paginaId={pagina.id} versieId={v.id} versienummer={v.versienummer} />
              )}
            </div>
          </li>
        ))}
      </ol>

      {publicaties.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Publicatiegeschiedenis</h2>
          <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
            {publicaties.map((p, i) => {
              const nr = lijst.find((v) => v.id === p.versieId)?.versienummer;
              return (
                <li key={i}>
                  {datumTijd(p.op)} — {p.actie === "gepubliceerd" ? `versie ${nr} gepubliceerd` : "publicatie ingetrokken"}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
