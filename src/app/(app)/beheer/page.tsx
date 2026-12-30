import Link from "next/link";
import { ChevronRight, CircleAlert, CircleCheck, Plus } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "../werkbalk";
import { BeheerOnderdelen } from "./beheer-zijbalk";
import { beheerOverzicht, type OnderdeelSleutel } from "./overzicht";

const NIEUW: Partial<Record<OnderdeelSleutel, { naam: string; href: string }>> = {
  handboek: { naam: "Handboekpagina", href: "/beheer/handboek?nieuw=1" },
  taken: { naam: "Takenlijst", href: "/beheer/taken?nieuw=1" },
  registraties: { naam: "Registratieformulier", href: "/beheer/registraties?nieuw=1" },
  gebruikers: { naam: "Gebruiker", href: "/beheer/gebruikers?nieuw=1" },
};

/**
 * Overzicht van Beheer (voorstel A in docs/ontwerp/beheer-voorstel-2.html): wat aandacht nodig heeft
 * en snel iets nieuws maken. De onderdelen staan in de linkerkolom; op de telefoon ook hier.
 */
export default async function Beheer() {
  const gebruiker = await vereisGebruiker();
  const data = await beheerOverzicht(gebruiker.id);
  if (!data) {
    return (
      <>
        <Werkbalk terug="/" titel="Beheer" />
        <NietGevonden />
      </>
    );
  }
  const nieuw = data.onderdelen.flatMap((o) => NIEUW[o.sleutel] ?? []);
  return (
    <>
      <Werkbalk terug="/" titel="Beheer" />
      <Inhoudsvlak>
        <Paginakop titel="Beheer" />
        <nav aria-label="Onderdelen" className="rounded-2xl bg-card p-2 md:hidden">
          <BeheerOnderdelen onderdelen={data.onderdelen} />
        </nav>
        {data.aandacht.length > 0 && (
          <section aria-labelledby="aandacht" className="flex flex-col gap-3">
            <h2 id="aandacht" className="text-xl font-semibold">
              Aandacht nodig
            </h2>
            <ul className="overflow-hidden rounded-2xl border border-waarschuwing/30 bg-card">
              {data.aandacht.map((a) => (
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
        {data.aandacht.length === 0 && (
          <p className="flex items-center gap-3 rounded-2xl bg-card p-4 sm:p-6">
            <CircleCheck aria-hidden className="size-5 shrink-0 text-succes" /> Alles is bijgewerkt.
          </p>
        )}
        {nieuw.length > 0 && (
          <section aria-labelledby="nieuw" className="mt-2 flex flex-col gap-3">
            <h2 id="nieuw" className="text-xl font-semibold">
              Nieuw maken
            </h2>
            <div className="flex flex-wrap gap-2">
              {nieuw.map((n) => (
                <Link key={n.href} href={n.href} className={buttonVariants({ variant: "secondary" })}>
                  <Plus aria-hidden className="size-5 text-messing" /> {n.naam}
                </Link>
              ))}
            </div>
          </section>
        )}
      </Inhoudsvlak>
    </>
  );
}
