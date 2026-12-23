import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { StatusLabel } from "@/kern/ui/labels";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { cn } from "@/kern/ui/utils";
import { AFDELING_NAAM, AFDELINGEN, DAGEN, DAGNAMEN, dagIndex, MOMENT_NAAM, MOMENTEN, TYPE_NAAM, verschuif, type Afdeling } from "@/modules/registraties/taken";
import { takenOverzicht, takenVestigingen, type LijstStand } from "@/modules/registraties/taken-service";
import { dagNaam, tijd } from "../../registraties/weergave";
import { Werkbalk } from "../../werkbalk";
import { DatumKiezer } from "../datum-kiezer";
import { Ring } from "../ring";

type Props = { params: Promise<{ vestiging: string }>; searchParams: Promise<{ datum?: string; afd?: string }> };

/**
 * Overzicht van één vestiging (ontwerp v3, scherm 2): de dag als kop met ‹ ›, tabbladen Front of
 * house / Keuken, lijsten per moment in de volgorde van de dienst, bestellijsten als één groep en
 * afgeronde lijsten compact onderaan. Andere dagen zijn alleen te bekijken.
 */
export default async function TakenOverzicht({ params, searchParams }: Props) {
  const { vestiging: code } = await params;
  const { datum, afd } = await searchParams;
  const gebruiker = await vereisGebruiker();
  const data = await takenOverzicht(gebruiker.id, code, datum);
  if (!data) {
    return (
      <>
        <Werkbalk terug="/taken" titel="Taken & checklists" />
        <NietGevonden />
      </>
    );
  }
  const meerVestigingen = (await takenVestigingen(gebruiker.id)).length > 1;
  const afdeling: Afdeling = afd === "foh" || afd === "keuken" ? afd : "foh";
  const basis = `/taken/${code.toLowerCase()}`;
  const url = (d: string, a: Afdeling = afdeling) => `${basis}?${new URLSearchParams({ ...(d !== data.vandaag ? { datum: d } : {}), afd: a })}`;
  const isVandaag = data.datum === data.vandaag;
  const maandag = verschuif(data.datum, -dagIndex(data.datum));
  const lijsten = data.lijsten.filter((l) => l.afdeling === afdeling);
  // Afvinken uit (SPEC §13.28): een werkdocument, zonder status; nooit bij "Afgerond".
  const afgerond = (l: LijstStand) => l.afvinken && l.stand === "afgerond";
  const open = lijsten.filter((l) => !afgerond(l));
  const morgen = DAGNAMEN[(dagIndex(data.datum) + 1) % 7];
  const perMoment = (m: (typeof MOMENTEN)[number]) => ({
    sleutel: m,
    titel: MOMENT_NAAM[m],
    hier: open.filter((l) => l.moment === m && !l.voorMorgen),
  });
  const groepen = [
    perMoment("opening"),
    perMoment("overdag"),
    { sleutel: "morgen", titel: `Voor morgen (${morgen?.toLowerCase()})`, hier: open.filter((l) => l.voorMorgen) },
    perMoment("sluiting"),
  ];
  const lijstUrl = (l: LijstStand) => `${basis}/${l.id}${isVandaag ? "" : `?datum=${data.datum}`}`;

  return (
    <>
      <Werkbalk
        terug={meerVestigingen ? "/taken" : "/"}
        titel={`Taken & checklists · ${data.vestiging.naam}`}
        acties={
          data.magBeheren && (
            <Link href={`/beheer/taken?vestiging=${code.toLowerCase()}`} className={buttonVariants({ variant: "tekst" })}>
              Beheer
            </Link>
          )
        }
      />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-1 pb-16 sm:px-10">
        {/* Datum: tik voor de kalender; de weekbalk voor de dagen eromheen (‹ › per week). */}
        <h1 className="sr-only">{`${data.vestiging.naam} · ${isVandaag ? "Vandaag, " : ""}${dagNaam(data.datum)}`}</h1>
        <div className="mb-2 flex items-center gap-2">
          <DatumKiezer
            datum={data.datum}
            label={isVandaag ? `Vandaag, ${dagNaam(data.datum).toLowerCase()}` : dagNaam(data.datum)}
            onder={isVandaag ? "Je kunt alleen de lijsten van vandaag invullen" : "Alleen te bekijken"}
            url={`${basis}?datum=__DATUM__&afd=${afdeling}`}
          />
          {!isVandaag && (
            <Link href={url(data.vandaag)} className={buttonVariants({ variant: "outline" })}>
              Vandaag
            </Link>
          )}
        </div>
        <nav aria-label="Week" className="mb-3 flex items-center gap-1">
          <Link href={url(verschuif(data.datum, -7))} aria-label="Vorige week" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "shrink-0")}>
            <ChevronLeft aria-hidden className="size-6" />
          </Link>
          <ol className="grid flex-1 grid-cols-7 gap-1">
            {DAGEN.map((d, i) => {
              const dag = verschuif(maandag, i);
              const gekozen = dag === data.datum;
              return (
                <li key={d}>
                  <Link
                    href={url(dag)}
                    aria-current={gekozen ? "date" : undefined}
                    aria-label={`${dagNaam(dag)}${dag === data.vandaag ? " (vandaag)" : ""}`}
                    className={cn(
                      "flex min-h-14 flex-col items-center justify-center rounded-xl text-sm text-muted-foreground hover:bg-card",
                      gekozen && "bg-secondary font-semibold text-foreground shadow-[inset_0_-2px_0_var(--messing)] hover:bg-secondary",
                    )}
                  >
                    <span>{d}</span>
                    <span className={cn("text-base tabular-nums", dag === data.vandaag && "text-messing")}>{Number(dag.slice(8))}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link href={url(verschuif(data.datum, 7))} aria-label="Volgende week" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "shrink-0")}>
            <ChevronRight aria-hidden className="size-6" />
          </Link>
        </nav>

        <nav aria-label="Afdeling" className="flex gap-1 rounded-2xl bg-card p-1">
          {AFDELINGEN.map((a) => {
            const hier = data.lijsten.filter((l) => l.afdeling === a && l.afvinken);
            const n = hier.filter((l) => !afgerond(l)).length;
            return (
              <Link
                key={a}
                href={url(data.datum, a)}
                aria-current={a === afdeling ? "page" : undefined}
                className={cn(
                  "flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl text-base text-muted-foreground",
                  a === afdeling && "bg-secondary font-semibold text-foreground shadow-[inset_0_-2px_0_var(--messing)]",
                )}
              >
                {AFDELING_NAAM[a]}
                {hier.length > 0 && <span className="text-sm font-normal text-muted-foreground">{n} open</span>}
              </Link>
            );
          })}
        </nav>

        {/* Volgorde van de dienst; uithalen en bestellen (voor morgen) staan vóór de sluitlijsten. */}
        {lijsten.length === 0 && <p className="mt-10 text-center text-muted-foreground">Geen lijsten op deze dag.</p>}

        {groepen.map(({ sleutel, titel, hier }) => {
          if (hier.length === 0) return null;
          const bestel = hier.filter((l) => l.type === "bestel");
          const eersteBestel = hier.findIndex((l) => l.type === "bestel");
          return (
            <section key={sleutel} aria-labelledby={`groep-${sleutel}`}>
              <h2 id={`groep-${sleutel}`} className="mt-6 mb-2 ml-1 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
                {titel}
              </h2>
              <ul className="flex flex-col gap-2">
                {hier.map((l, i) => {
                  // Meerdere bestellijsten staan samen; één gezamenlijke lijst staat er gewoon tussen.
                  if (l.type === "bestel" && i !== eersteBestel) return null;
                  if (l.type === "bestel" && bestel.length > 1) {
                    return (
                      <li key="bestel">
                        <p className="mt-1 mb-1.5 ml-1 text-sm text-muted-foreground">Bestellen</p>
                        <ul className="overflow-hidden rounded-2xl bg-card" aria-label="Bestellen">
                          {bestel.map((b) => (
                            <li key={b.id} className="border-t border-border first:border-t-0">
                              <LijstRegel l={b} href={lijstUrl(b)} dag={DAGNAMEN[dagIndex(data.datum)]} morgen={morgen} groep />
                            </li>
                          ))}
                        </ul>
                      </li>
                    );
                  }
                  return (
                    <li key={l.id}>
                      <LijstRegel l={l} href={lijstUrl(l)} dag={DAGNAMEN[dagIndex(data.datum)]} morgen={morgen} />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {lijsten.some(afgerond) && (
          <section aria-labelledby="afgerond">
            <h2 id="afgerond" className="mt-6 mb-2 ml-1 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
              Afgerond
            </h2>
            <ul className="flex flex-col gap-2">
              {lijsten
                .filter(afgerond)
                .map((l) => (
                  <li key={l.id}>
                    <Link
                      href={lijstUrl(l)}
                      className="flex min-h-13 items-center gap-3 rounded-2xl border border-border px-4 py-2 hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
                    >
                      <Check aria-hidden className="size-5 text-succes" />
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">{l.naam}</span>
                      <span className="text-sm text-succes">
                        {l.klaar}/{l.totaal} · {l.laatst ? `${tijd(l.laatst.op)} · ${l.laatst.naam}` : ""}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}

function LijstRegel({ l, href, dag, morgen, groep }: { l: LijstStand; href: string; dag: string | undefined; morgen: string | undefined; groep?: boolean }) {
  const onder = !l.afvinken
    ? l.type === "dagkaart"
      ? `Dagkaart van ${dag}`
      : TYPE_NAAM[l.type]
    : l.stand === "bezig" && l.laatst
      ? `Bijgewerkt ${tijd(l.laatst.op)} door ${l.laatst.naam}`
      : l.voorMorgen && !groep
        ? `Voor morgen (${morgen})`
        : "Nog niet begonnen";
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-18 items-center gap-3.5 px-4 py-2.5 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none",
        !groep && "rounded-2xl bg-card",
      )}
    >
      {l.afvinken ? <Ring klaar={l.klaar} totaal={l.totaal} /> : <FileText aria-hidden className="size-6 shrink-0 text-messing" strokeWidth={1.75} />}
      <span className={cn("flex min-w-0 flex-1 flex-col", l.verborgen && "opacity-60")}>
        <span className="truncate font-semibold">{l.naam}</span>
        <span className="truncate text-sm text-muted-foreground">{onder}</span>
      </span>
      {l.afvinken && (
        <span className="sr-only">
          {l.klaar} van {l.totaal} klaar
        </span>
      )}
      {l.verborgen && <StatusLabel status="verborgen" />}
      {l.afvinken && l.stand === "bezig" && <span className="rounded-full bg-waarschuwing/15 px-2.5 py-1 text-sm text-waarschuwing">Bezig</span>}
      {l.melding && (
        <span className="rounded-full border border-waarschuwing/50 px-2.5 py-1 text-sm whitespace-nowrap text-waarschuwing">
          {l.melding.soort === "leeg" ? "Dagkaart leeg" : l.melding.leegIn ? "Deels leeg" : `${l.melding.aantal} ${l.melding.aantal === 1 ? "norm ontbreekt" : "normen ontbreken"}`}
        </span>
      )}
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}
