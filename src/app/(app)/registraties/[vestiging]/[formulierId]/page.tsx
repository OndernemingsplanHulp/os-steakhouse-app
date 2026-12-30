import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Eye, Pencil, Plus } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { Leeg } from "@/kern/ui/melding";
import { Uitklap } from "@/kern/ui/uitklap";
import { cn } from "@/kern/ui/utils";
import { formulierOverzicht } from "@/modules/registraties/service";
import { RegistratiesSchil } from "../../registraties-schil";
import { Zoekveld } from "../../../zoekveld";
import { MaandKeuze } from "../../maand-keuze";
import { GESCHIEDENIS, NIEUW } from "../../teksten";
import { dagNaam, tijd } from "../../weergave";

const maandNaam = new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric", timeZone: "UTC" });

function laatsteMaanden(vandaag: string, n: number) {
  const [j, m] = vandaag.split("-").map(Number) as [number, number];
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(j, m - 1 - i, 1));
    return { waarde: d.toISOString().slice(0, 7), naam: maandNaam.format(d) };
  });
}

/** Eén formulier: bovenaan de knop om een registratie toe te voegen, daaronder uitklapbaar de geschiedenis (filter op maand, zoeken). */
export default async function FormulierOverzicht({
  params,
  searchParams,
}: PageProps<"/registraties/[vestiging]/[formulierId]">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging, formulierId } = await params;
  const zp = await searchParams;
  const maand = typeof zp.maand === "string" ? zp.maand : undefined;
  const zoek = typeof zp.zoek === "string" ? zp.zoek : undefined;
  // Dicht om rust te bewaren; open via de linkerkolom of tijdens het zoeken.
  const open = zp.geschiedenis === "open" || !!maand || !!zoek;
  const data = await formulierOverzicht(gebruiker.id, vestiging, formulierId, { maand, zoek });
  if (!data) notFound();
  const code = data.vestiging.code.toLowerCase();
  const basis = `/registraties/${code}/${data.formulier.id}`;

  // Regels per maand groeperen.
  const groepen = new Map<string, typeof data.regels>();
  for (const r of data.regels) {
    const k = r.datum.slice(0, 7);
    groepen.set(k, [...(groepen.get(k) ?? []), r]);
  }

  const stand = data.vandaagAfgerond ? "afgerond" : data.concept ? "concept" : "geen";

  return (
    <RegistratiesSchil gebruikerId={gebruiker.id} code={code} formulier={data.formulier} actief={open ? "eerder" : undefined} terug={`/registraties/${code}`}>
      <Inhoudsvlak>
        <Paginakop titel={data.formulier.naam} onder={<p className="text-sm text-muted-foreground">{data.vestiging.naam}</p>} />
        <section aria-label="Vandaag" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-card p-4 sm:p-6">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-lg font-semibold">{dagNaam(data.vandaag)}</p>
            <p className="text-sm text-muted-foreground">
              {stand === "afgerond"
                ? "De registratie van vandaag is afgerond."
                : stand === "concept"
                  ? `Je bent begonnen; laatst bewaard om ${tijd(data.concept!.bijgewerktOp)}.`
                  : "Er is vandaag nog geen registratie."}
            </p>
          </div>
          <Link
            href={stand === "afgerond" ? `${basis}/registratie/${data.vandaagAfgerond}` : `${basis}/invullen`}
            className={cn(buttonVariants(), "min-h-14 gap-3 px-6 text-lg max-sm:w-full")}
          >
            {stand === "afgerond" ? <Eye aria-hidden className="size-6" /> : stand === "concept" ? <Pencil aria-hidden className="size-6" /> : <Plus aria-hidden className="size-6" />}
            {stand === "afgerond" ? "Registratie van vandaag bekijken" : NIEUW[stand]}
          </Link>
        </section>
        {data.magBekijken && (
          <Uitklap
            open={open}
            kop={<h2 className="text-xl font-semibold">{GESCHIEDENIS}</h2>}
            kopClass="min-h-16 rounded-2xl bg-card px-4 sm:px-6"
          >
            <div className="flex flex-col gap-3 pt-3">
            <form className="flex flex-wrap gap-2" action={basis} role="search">
              <input type="hidden" name="geschiedenis" value="open" />
              <MaandKeuze waarde={maand} maanden={laatsteMaanden(data.vandaag, 24)} />
              <Zoekveld naam="zoek" label="Zoek op naam of woord" waarde={zoek} className="flex-1 basis-60" />
            </form>

            {data.regels.length === 0 ? (
              <Leeg>{maand || zoek ? "Niets gevonden." : "Er zijn nog geen afgeronde registraties."}</Leeg>
            ) : (
              <div className="overflow-hidden rounded-2xl bg-card">
                {[...groepen.entries()].map(([k, regels]) => (
                  <div key={k}>
                    <h3 className="px-4 sm:px-6 pt-4 pb-1 text-sm font-medium text-muted-foreground">
                      {maandNaam.format(new Date(`${k}-01T00:00:00Z`))}
                    </h3>
                    <ul>
                      {regels.map((r) => (
                        <li key={r.id} className="border-t border-border first:border-t-0">
                          <Link
                            href={`${basis}/registratie/${r.id}`}
                            className="flex min-h-16 items-center gap-4 px-4 sm:px-6 py-2 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
                          >
                            <span className="flex w-28 shrink-0 flex-col">
                              <span className="font-semibold">{dagNaam(r.datum, true)}</span>
                              <span className="text-xs text-muted-foreground">{tijd(r.opgeslagenOp)}</span>
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col items-start gap-1 lg:flex-row lg:items-center lg:gap-4">
                              <span className="min-w-0 flex-1 text-sm text-muted-foreground">
                                <span className="text-foreground">{r.ingevuldDoor}</span> · {r.samenvatting}
                              </span>
                              {r.gecorrigeerd && (
                                <span className="shrink-0 rounded-full border border-messing/60 px-2 py-0.5 text-xs text-messing">
                                  Gecorrigeerd
                                </span>
                              )}
                            </span>
                            <ChevronRight aria-hidden className={cn("size-5 shrink-0 text-muted-foreground")} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            </div>
          </Uitklap>
        )}
      </Inhoudsvlak>
    </RegistratiesSchil>
  );
}
