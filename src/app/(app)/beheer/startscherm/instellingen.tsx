"use client";
/**
 * Tegels van het startscherm per rol tonen of verbergen (schakelaars, geldt meteen) en de
 * Nostradamus-link per vestiging voor de knop Inklokken.
 */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Melding } from "@/kern/ui/melding";
import { Schakelaar } from "@/kern/ui/schakelaar";
import { ZWEVEND, ZwevendeMelding, type Gemeld } from "../zwevende-melding";
import { zetLinksActie, zetTegelActie } from "./acties";

const ROLLEN = [
  { rol: "vestigingsmanager", naam: "Managers" },
  { rol: "medewerker", naam: "Medewerkers" },
] as const;

type TegelRij = { sleutel: string; naam: string; verborgenVoor: string[] };

export function TegelInstellingen({ tegels }: { tegels: TegelRij[] }) {
  const router = useRouter();
  const [stand, setStand] = useState(() => Object.fromEntries(tegels.map((t) => [t.sleutel, t.verborgenVoor])));
  const [melding, setMelding] = useState<Gemeld | null>(null);

  async function zet(t: TegelRij, oud: string[], nieuw: string[], tekst?: string) {
    setStand((s) => ({ ...s, [t.sleutel]: nieuw }));
    const u = await zetTegelActie(t.sleutel, nieuw);
    if (!u.ok) {
      setStand((s) => ({ ...s, [t.sleutel]: oud }));
      return setMelding({ tekst: u.fout, fout: true });
    }
    router.refresh();
    setMelding(tekst ? { tekst, terug: () => zet(t, nieuw, oud) } : null);
  }

  function wissel(t: TegelRij, rol: string, naam: string) {
    const oud = stand[t.sleutel] ?? [];
    const weg = !oud.includes(rol);
    const nieuw = weg ? [...oud, rol] : oud.filter((r) => r !== rol);
    void zet(t, oud, nieuw, `${t.naam} is ${weg ? "verborgen" : "weer zichtbaar"} voor ${naam.toLowerCase()}.`);
  }

  return (
    <section aria-labelledby="tegels" className="flex flex-col gap-3">
      <h2 id="tegels" className="text-xl font-semibold">
        Wie ziet welke tegel
      </h2>
      <ul className="overflow-hidden rounded-2xl bg-card">
        {tegels.map((t) => (
          <li key={t.sleutel} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3 first:border-t-0">
            <span className="w-full font-semibold lg:w-auto lg:flex-1">{t.naam}</span>
            <div className="-mx-2 flex w-full flex-wrap justify-between lg:mx-0 lg:w-auto lg:gap-3">
              {ROLLEN.map(({ rol, naam }) => (
                <Schakelaar
                  key={rol}
                  aan={!(stand[t.sleutel] ?? []).includes(rol)}
                  zet={() => wissel(t, rol, naam)}
                  label={`${t.naam} zichtbaar voor ${naam.toLowerCase()}`}
                  zichtbaarLabel={naam}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        Staat de schakelaar uit, dan ziet die rol de tegel niet en is het onderdeel ook niet te openen. Jij als beheerder ziet altijd alles.
      </p>
      <div className={ZWEVEND}>
        <ZwevendeMelding melding={melding} sluit={() => setMelding(null)} />
      </div>
    </section>
  );
}

export function InklokLinks({ vestigingen }: { vestigingen: { id: string; naam: string; nostradamusUrl: string | null }[] }) {
  const router = useRouter();
  const [links, setLinks] = useState(() => Object.fromEntries(vestigingen.map((v) => [v.id, v.nostradamusUrl ?? ""])));
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);
  const [bezig, start] = useTransition();

  return (
    <form
      aria-labelledby="inklokken"
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const u = await zetLinksActie(vestigingen.map((v) => ({ vestigingId: v.id, url: links[v.id] ?? "" })));
          setMelding(u.ok ? { ok: true, tekst: "Links bewaard." } : { ok: false, tekst: u.fout });
          if (u.ok) router.refresh();
        });
      }}
    >
      <h2 id="inklokken" className="scroll-mt-20 text-xl font-semibold">
        Inklokken: link naar Nostradamus
      </h2>
      <div className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6">
        {vestigingen.map((v) => (
          <div key={v.id} className="flex flex-col gap-2">
            <label htmlFor={`link-${v.id}`} className="text-sm text-muted-foreground">
              {v.naam}
            </label>
            <span className="flex gap-2">
              <Input
                id={`link-${v.id}`}
                type="url"
                inputMode="url"
                placeholder="https://…"
                value={links[v.id] ?? ""}
                onChange={(e) => setLinks((l) => ({ ...l, [v.id]: e.target.value }))}
              />
              {/^https:\/\/\S+$/i.test(links[v.id] ?? "") && (
                <a
                  href={links[v.id]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline" })}
                  aria-label={`Link voor ${v.naam} testen (opent in een nieuw tabblad)`}
                >
                  Testen
                </a>
              )}
            </span>
          </div>
        ))}
        <p className="text-sm text-muted-foreground">Leeg laten: de knop Inklokken toont &ldquo;binnenkort&rdquo;. De link opent in een nieuw tabblad.</p>
        {melding && <Melding soort={melding.ok ? "gelukt" : "fout"}>{melding.tekst}</Melding>}
        <Button type="submit" bezig={bezig} className="self-start">
          Bewaren
        </Button>
      </div>
    </form>
  );
}
