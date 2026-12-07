import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Plus } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { cn } from "@/kern/ui/utils";
import { formulierOverzicht } from "@/modules/registraties/service";
import { Werkbalk } from "../../../werkbalk";
import { dagNaam, tijd } from "../../weergave";

const maandNaam = new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric", timeZone: "UTC" });

function laatsteMaanden(vandaag: string, n: number) {
  const [j, m] = vandaag.split("-").map(Number) as [number, number];
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(j, m - 1 - i, 1));
    return { waarde: d.toISOString().slice(0, 7), naam: maandNaam.format(d) };
  });
}

/**
 * Eén registratie van een vestiging: bovenaan één grote knop voor vandaag, daaronder de eerder
 * afgeronde registraties (filter op maand, zoeken op naam of woord).
 */
export default async function FormulierOverzicht({
  params,
  searchParams,
}: PageProps<"/registraties/[vestiging]/[formulierId]">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging, formulierId } = await params;
  const zp = await searchParams;
  const maand = typeof zp.maand === "string" ? zp.maand : undefined;
  const zoek = typeof zp.zoek === "string" ? zp.zoek : undefined;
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

  const vandaagKnop = data.vandaagAfgerond
    ? { href: `${basis}/registratie/${data.vandaagAfgerond}`, titel: `${data.formulier.naam} van vandaag bekijken`, onder: "Vandaag al afgerond" }
    : data.concept
      ? { href: `${basis}/invullen`, titel: "Verder met vandaag", onder: `Concept, laatst bewaard om ${tijd(data.concept.bijgewerktOp)}` }
      : { href: `${basis}/invullen`, titel: `${data.formulier.naam} van vandaag`, onder: dagNaam(data.vandaag) };

  return (
    <>
      <Werkbalk terug={`/registraties/${code}`} titel={`${data.formulier.naam} · ${data.vestiging.naam}`} />
      <Inhoudsvlak smal>
        <h1 className="sr-only">
          {data.formulier.naam} {data.vestiging.naam}
        </h1>
        <Link
          href={vandaagKnop.href}
          className="flex min-h-22 items-center gap-4 rounded-2xl bg-messing px-6 text-[#131313] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <Plus aria-hidden className="size-7 shrink-0" strokeWidth={2} />
          <span className="flex min-w-0 flex-col">
            <span className="text-lg font-bold">{vandaagKnop.titel}</span>
            <span className="text-sm font-medium opacity-80">{vandaagKnop.onder}</span>
          </span>
          <ChevronRight aria-hidden className="ml-auto size-6 shrink-0" />
        </Link>

        {data.magBekijken && (
          <section aria-labelledby="eerder" className="flex flex-col gap-3">
            <h2 id="eerder" className="text-[17px] font-semibold">
              Eerder ingevuld
            </h2>
            <form className="flex flex-wrap gap-2" action={basis}>
              <label className="sr-only" htmlFor="maand">
                Maand
              </label>
              <select
                id="maand"
                name="maand"
                defaultValue={maand ?? ""}
                className="h-12 rounded-lg border border-input bg-card px-3 text-base"
              >
                <option value="">Laatste registraties</option>
                {laatsteMaanden(data.vandaag, 24).map((m) => (
                  <option key={m.waarde} value={m.waarde}>
                    {m.naam}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor="zoek">
                Zoek op naam of woord
              </label>
              <input
                id="zoek"
                name="zoek"
                type="search"
                defaultValue={zoek ?? ""}
                placeholder="Zoek op naam of woord"
                className="h-12 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-base placeholder:text-muted-foreground"
              />
              <button type="submit" className={buttonVariants({ variant: "secondary" })}>
                Zoeken
              </button>
            </form>

            {data.regels.length === 0 ? (
              <p className="rounded-2xl bg-card px-5 py-6 text-muted-foreground">
                {maand || zoek ? "Niets gevonden." : "Er zijn nog geen afgeronde registraties."}
              </p>
            ) : (
              <div className="overflow-hidden rounded-2xl bg-card">
                {[...groepen.entries()].map(([k, regels]) => (
                  <div key={k}>
                    <h3 className="px-5 pt-4 pb-1 text-sm font-medium text-muted-foreground">
                      {maandNaam.format(new Date(`${k}-01T00:00:00Z`))}
                    </h3>
                    <ul>
                      {regels.map((r) => (
                        <li key={r.id} className="border-t border-border first:border-t-0">
                          <Link
                            href={`${basis}/registratie/${r.id}`}
                            className="flex min-h-16 items-center gap-4 px-5 py-2 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
                          >
                            <span className="flex w-28 shrink-0 flex-col">
                              <span className="font-semibold">{dagNaam(r.datum, true)}</span>
                              <span className="text-xs text-muted-foreground">{tijd(r.opgeslagenOp)}</span>
                            </span>
                            <span className="min-w-0 flex-1 text-[15px] text-muted-foreground">
                              <span className="text-foreground">{r.ingevuldDoor}</span> · {r.samenvatting}
                            </span>
                            {r.gecorrigeerd && (
                              <span className="shrink-0 rounded-full border border-messing/60 px-2 py-0.5 text-xs text-messing">
                                Gecorrigeerd
                              </span>
                            )}
                            <ChevronRight aria-hidden className={cn("size-5 shrink-0 text-muted-foreground")} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </Inhoudsvlak>
    </>
  );
}
