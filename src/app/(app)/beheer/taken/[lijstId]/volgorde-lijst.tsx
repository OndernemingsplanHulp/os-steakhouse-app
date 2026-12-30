"use client";
import { Leeg } from "@/kern/ui/melding";
import { SLEEP_RIJ, SorteerKnoppen, useSorteer } from "@/kern/ui/sorteer";
import { cn } from "@/kern/ui/utils";

type Blok = { id: string; titel: string; delen: { id: string; naam: string }[]; bewaar: (ids: string[]) => void };

/** Zet de delen met deze ids in de nieuwe volgorde; de rest blijft op zijn plek. */
export function herschik<T>(lijst: T[], id: (x: T) => string, ids: string[]): T[] {
  const nieuw = ids.map((i) => lijst.find((x) => id(x) === i)!);
  return lijst.map((x) => (ids.includes(id(x)) ? nieuw.shift()! : x));
}

/** Stand "Volgorde wijzigen" van een takenlijst en een registratieformulier: per blok een gewone lijst. */
export function VolgordeLijst({ blokken }: { blokken: Blok[] }) {
  const teOrdenen = blokken.filter((b) => b.delen.length > 1);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      {teOrdenen.length === 0 && <Leeg>Er is nog niets om op volgorde te zetten.</Leeg>}
      {teOrdenen.map((b) => <VolgordeBlok key={b.id} {...b} />)}
    </div>
  );
}

function VolgordeBlok({ titel, delen, bewaar }: Blok) {
  const { lijst, rij, ...s } = useSorteer(delen.map((d) => d.id), bewaar);
  return (
    <section aria-label={`Volgorde ${titel}`} className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{titel}</h2>
      <ul ref={lijst} className="flex flex-col overflow-hidden rounded-2xl bg-card">
        {delen.map((d) => (
          <li key={d.id} {...rij(d.id)} className={cn("flex min-h-16 items-center gap-3 border-t border-border py-2 pr-2 pl-4 first:border-t-0", SLEEP_RIJ)}>
            <span className="min-w-0 flex-1 wrap-anywhere">{d.naam}</span>
            <SorteerKnoppen s={s} id={d.id} naam={d.naam} />
          </li>
        ))}
      </ul>
    </section>
  );
}
