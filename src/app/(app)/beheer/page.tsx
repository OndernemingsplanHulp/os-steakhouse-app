import Link from "next/link";
import { BookOpen, ChevronRight, ClipboardList, LayoutGrid, ListChecks, type LucideIcon } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { isBeheerder, magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { startscherm, tegelBeheer, TEGELS, type Tegel } from "@/kern/tegels";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { handboekBeheer } from "@/modules/handboek/service";
import { beheerbareFormulieren } from "@/modules/registraties/service";
import { beheerbareLijsten } from "@/modules/registraties/taken-service";
import { Werkbalk } from "../werkbalk";

/**
 * Beheer (tandwiel op het startscherm): één ingang per onderdeel, met per onderdeel hoeveel er
 * verborgen is (ontwerp beheer-voorstel.html). De schermen zelf controleren hun rechten opnieuw.
 */
export default async function Beheer() {
  const gebruiker = await vereisGebruiker();
  const toewijzingen = await mijnToewijzingen(gebruiker.id);
  if (!magIetsBeheren(toewijzingen)) {
    return (
      <>
        <Werkbalk terug="/" titel="Beheer" />
        <NietGevonden />
      </>
    );
  }
  const beheerder = isBeheerder(toewijzingen);
  const [handboek, lijsten, formulieren] = await Promise.all([
    handboekBeheer(gebruiker.id),
    beheerbareLijsten(gebruiker.id),
    beheerbareFormulieren(gebruiker.id),
  ]);
  const paginas = handboek?.hoofdstukken.flatMap((h) => h.paginas) ?? [];
  const verborgenHandboek = (handboek?.hoofdstukken.filter((h) => beheerder && h.verborgen).length ?? 0) + paginas.filter((p) => p.verborgen).length;
  const actieveLijsten = lijsten.regels.filter((r) => !r.gearchiveerd);
  const actieveFormulieren = formulieren.regels.filter((r) => !r.gearchiveerd);

  const [{ tegels, inklokken }, tegelInst] = await Promise.all([startscherm(gebruiker.id), tegelBeheer(gebruiker.id)]);
  const alleKaarten: { href: string; tegel?: Tegel; icoon: LucideIcon; titel: string; uitleg: string; tellers: string[] }[] = [
    {
      tegel: "handboek",
      href: "/beheer/handboek",
      icoon: BookOpen,
      titel: "Handboek",
      uitleg: beheerder ? "Hoofdstukken, pagina's en zichtbaarheid; importeren uit Word" : "Pagina's van je vestiging en hun zichtbaarheid",
      tellers: [beheerder ? `${handboek?.hoofdstukken.length ?? 0} hoofdstukken` : `${paginas.length} pagina's`, `${verborgenHandboek} verborgen`],
    },
    {
      tegel: "taken",
      href: "/taken/beheer",
      icoon: ListChecks,
      titel: "Taken & checklists",
      uitleg: "Lijsten, regels en normen per dag; zichtbaarheid en afvinken",
      tellers: [
        `${actieveLijsten.length} lijsten`,
        `${actieveLijsten.filter((r) => r.verborgen).length} verborgen`,
        `${actieveLijsten.filter((r) => r.afvinken).length} met afvinken`,
      ],
    },
    {
      tegel: "registraties",
      href: "/registraties/beheer",
      icoon: ClipboardList,
      titel: "Registraties",
      uitleg: "Velden en keuzelijsten van de formulieren; zichtbaarheid",
      tellers: [`${actieveFormulieren.length} formulieren`, `${actieveFormulieren.filter((r) => r.verborgen).length} verborgen`],
    },
    ...(beheerder
      ? [
          {
            href: "/beheer/startscherm",
            icoon: LayoutGrid,
            titel: "Startscherm",
            uitleg: "Tegels per rol tonen of verbergen; link voor Inklokken per vestiging",
            tellers: [
              `${tegelInst?.tegels.filter((t) => t.verborgenVoor.length > 0).length ?? 0} van ${TEGELS.length} tegels verborgen voor een rol`,
              `Inklokken: ${inklokken.length} ${inklokken.length === 1 ? "link" : "links"}`,
            ],
          },
        ]
      : []),
  ];
  // Verborgen onderdelen (SPEC §13.29) staan hier ook niet.
  const kaarten = alleKaarten.filter((k) => !k.tegel || tegels.has(k.tegel));

  return (
    <>
      <Werkbalk terug="/" titel="Beheer" />
      <Inhoudsvlak smal>
        <Paginakop
          titel="Beheer"
          onder={<p className="text-muted-foreground">{beheerder ? "Alle vestigingen." : "Alleen je eigen vestiging."} Kies wat je wilt aanpassen.</p>}
        />
        <ul className="flex flex-col gap-3" aria-label="Beheeronderdelen">
          {kaarten.map((k) => (
            <li key={k.href}>
              <Link
                href={k.href}
                className="flex min-h-22 items-center gap-4 rounded-2xl bg-card px-5 py-4 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-messing/15 text-messing">
                  <k.icoon aria-hidden className="size-6" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-lg font-semibold">{k.titel}</span>
                  <span className="text-sm text-muted-foreground">{k.uitleg}</span>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {k.tellers.map((t) => (
                      <span key={t} className="rounded-full border border-border px-2.5 py-0.5 text-[13px] text-muted-foreground">
                        {t}
                      </span>
                    ))}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Inhoudsvlak>
    </>
  );
}
