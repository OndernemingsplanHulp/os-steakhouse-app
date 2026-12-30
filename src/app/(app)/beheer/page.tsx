import Link from "next/link";
import { BookOpen, ChevronRight, CircleAlert, ClipboardList, LayoutGrid, ListChecks, Users, type LucideIcon } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { gebruikersOverzicht } from "@/kern/gebruikers/service";
import { isBeheerder, kan, magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { startscherm, tegelBeheer, TEGELS, type Tegel } from "@/kern/tegels";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { handboekBeheer } from "@/modules/handboek/service";
import { beheerbareFormulieren } from "@/modules/registraties/service";
import { beheerbareLijsten } from "@/modules/registraties/taken-service";
import { Werkbalk } from "../werkbalk";

/**
 * Beheer (knop rechtsboven op het startscherm): één ingang per onderdeel, met per onderdeel hoeveel er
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
  const meervoud = (n: number, een: string, meer: string) => `${n} ${n === 1 ? een : meer}`;
  const concepten = paginas.filter((p) => p.status !== "gepubliceerd").length;
  const verborgenHandboek = (handboek?.hoofdstukken.filter((h) => beheerder && h.verborgen).length ?? 0) + paginas.filter((p) => p.verborgen).length;
  const actieveLijsten = lijsten.regels.filter((r) => !r.gearchiveerd);
  const actieveFormulieren = formulieren.regels.filter((r) => !r.gearchiveerd);

  const [{ tegels, inklokken }, tegelInst, accounts] = await Promise.all([
    startscherm(gebruiker.id),
    tegelBeheer(gebruiker.id),
    gebruikersOverzicht(gebruiker.id),
  ]);
  const actief = accounts?.gebruikers.filter((g) => g.status !== "uitgezet") ?? [];
  const wachtend = actief.filter((g) => g.status === "wacht").length;
  const alleKaarten: { href: string; tegel?: Tegel; icoon: LucideIcon; titel: string; uitleg: string; tellers: string[] }[] = [
    {
      tegel: "handboek",
      href: "/beheer/handboek",
      icoon: BookOpen,
      titel: "Handboek",
      uitleg: beheerder ? "Hoofdstukken, pagina's en zichtbaarheid; importeren uit Word" : "Pagina's van je vestiging en hun zichtbaarheid",
      tellers: [beheerder ? `${handboek?.hoofdstukken.length ?? 0} hoofdstukken` : `${paginas.length} pagina's`, `${verborgenHandboek} verborgen`, ...(concepten > 0 ? [meervoud(concepten, "concept", "concepten")] : [])],
    },
    {
      tegel: "taken",
      href: "/beheer/taken",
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
      href: "/beheer/registraties",
      icoon: ClipboardList,
      titel: "Registraties",
      uitleg: "Velden en keuzelijsten van de formulieren; zichtbaarheid",
      tellers: [`${actieveFormulieren.length} formulieren`, `${actieveFormulieren.filter((r) => r.verborgen).length} verborgen`],
    },
    ...(beheerder
      ? [
          {
            href: "/beheer/gebruikers",
            icoon: Users,
            titel: "Gebruikers",
            uitleg: "Accounts aanmaken, rol en vestiging, wachtwoord vergeten",
            tellers: [
              meervoud(actief.filter((g) => g.rol === "org_beheerder").length, "beheerder", "beheerders"),
              meervoud(actief.filter((g) => g.rol === "vestigingsmanager").length, "manager", "managers"),
              ...(wachtend > 0 ? [`${wachtend} zonder wachtwoord`] : []),
            ],
          },
        ]
      : []),
    ...(beheerder || kan(toewijzingen, "startscherm.ordenen", null)
      ? [
          {
            href: "/beheer/startscherm",
            icoon: LayoutGrid,
            titel: "Startscherm",
            uitleg: beheerder ? "Volgorde en zichtbaarheid van de tegels; link voor Inklokken per vestiging" : "Volgorde van de tegels van je vestiging",
            tellers: !beheerder ? [] : [
              `${tegelInst?.tegels.filter((t) => t.verborgenVoor.length > 0).length ?? 0} van ${TEGELS.length} tegels verborgen voor een rol`,
              `Inklokken: ${inklokken.length} ${inklokken.length === 1 ? "link" : "links"}`,
            ],
          },
        ]
      : []),
  ];
  // Verborgen onderdelen (SPEC §13.29) staan hier ook niet.
  const kaarten = alleKaarten.filter((k) => !k.tegel || tegels.has(k.tegel));

  // Wat aandacht nodig heeft, met een directe link naar precies die onderdelen. Concepten en verborgen
  // lijsten zijn een bewuste keuze en staan er daarom niet bij.
  const zonderNormen = lijsten.vestigingen
    .map((v) => ({ ...v, aantal: actieveLijsten.filter((r) => r.vestigingId === v.id && !r.verborgen && r.meldingOp.length > 0).length }))
    .filter((v) => tegels.has("taken") && v.aantal > 0);
  const zonderLink = tegelInst?.vestigingen.filter((v) => !v.nostradamusUrl).map((v) => v.naam) ?? [];
  const aandacht = [
    ...zonderNormen.map((v) => ({
      tekst: `${v.naam}: ${meervoud(v.aantal, "lijst mist", "lijsten missen")} normen op een of meer dagen`,
      href: `/beheer/taken?vestiging=${v.code.toLowerCase()}&toon=aandacht`,
    })),
    zonderLink.length > 0 && { tekst: `Inklokken: nog geen link voor ${zonderLink.join(" en ")}`, href: "/beheer/startscherm#inklokken" },
  ].filter((a) => !!a);

  return (
    <>
      <Werkbalk terug="/" titel="Beheer" />
      <Inhoudsvlak>
        <Paginakop
          titel="Beheer"
          onder={<p className="text-muted-foreground">{beheerder ? "Alle vestigingen." : "Alleen je eigen vestiging."} Kies wat je wilt aanpassen.</p>}
        />
        {aandacht.length > 0 && (
          <section aria-labelledby="aandacht" className="mt-2 flex flex-col gap-3">
            <h2 id="aandacht" className="text-xl font-semibold">
              Aandacht nodig
            </h2>
            <ul className="overflow-hidden rounded-2xl border border-waarschuwing/30 bg-card">
              {aandacht.map((a) => (
                <li key={a.tekst} className="border-t border-border first:border-t-0">
                  <Link href={a.href} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none">
                    <CircleAlert aria-hidden className="size-5 shrink-0 text-waarschuwing" />
                    <span className="flex-1">{a.tekst}</span>
                    <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <ul className="flex flex-col gap-3" aria-label="Beheeronderdelen">
          {kaarten.map((k) => (
            <li key={k.href}>
              <Link
                href={k.href}
                className="flex min-h-22 items-center gap-4 rounded-2xl bg-card px-4 sm:px-6 py-4 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-messing/15 text-messing">
                  <k.icoon aria-hidden className="size-6" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-lg font-semibold">{k.titel}</span>
                  <span className="text-sm text-muted-foreground">{k.uitleg}</span>
                  <span className="mt-1 flex flex-wrap gap-2">
                    {k.tellers.map((t) => (
                      <span key={t} className="rounded-full border border-border px-3 py-0.5 text-xs text-muted-foreground">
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
