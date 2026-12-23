"use client";
/**
 * Tegels van het startscherm per rol tonen of verbergen (oogje met tekst, geldt meteen) en de
 * Nostradamus-link per vestiging voor de knop Inklokken.
 */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button, buttonVariants } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { cn } from "@/kern/ui/utils";
import { zetLinksActie, zetTegelActie } from "./acties";

const ROLLEN = [
  { rol: "vestigingsmanager", naam: "Managers" },
  { rol: "medewerker", naam: "Medewerkers" },
] as const;

type TegelRij = { sleutel: string; naam: string; verborgenVoor: string[] };

export function TegelInstellingen({ tegels }: { tegels: TegelRij[] }) {
  const router = useRouter();
  const [stand, setStand] = useState(() => Object.fromEntries(tegels.map((t) => [t.sleutel, t.verborgenVoor])));
  const [melding, setMelding] = useState<{ tekst: string; fout?: boolean; terug?: () => void } | null>(null);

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
    <section aria-labelledby="tegels" className="flex flex-col gap-2">
      <h2 id="tegels" className="ml-1 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
        Tegels
      </h2>
      <ul className="overflow-hidden rounded-2xl bg-card">
        {tegels.map((t) => (
          <li key={t.sleutel} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3 first:border-t-0">
            <span className="min-w-40 flex-1 font-semibold">{t.naam}</span>
            {ROLLEN.map(({ rol, naam }) => {
              const verborgen = (stand[t.sleutel] ?? []).includes(rol);
              return (
                <button
                  key={rol}
                  type="button"
                  aria-label={`${t.naam} voor ${naam.toLowerCase()}: ${verborgen ? "verborgen, klik om zichtbaar te maken" : "zichtbaar, klik om te verbergen"}`}
                  onClick={() => wissel(t, rol, naam)}
                  className={cn(
                    "inline-flex min-h-12 min-w-44 items-center gap-2 rounded-xl border border-border px-3 text-sm hover:bg-secondary",
                    verborgen && "border-dashed text-muted-foreground",
                  )}
                >
                  {verborgen ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                  {naam}: {verborgen ? "verborgen" : "zichtbaar"}
                </button>
              );
            })}
          </li>
        ))}
      </ul>
      <p className="ml-1 text-sm text-muted-foreground">
        Verborgen betekent: de tegel staat niet op het startscherm en het onderdeel is voor die rol ook niet te openen. Jij als beheerder ziet altijd alles.
      </p>
      <div role="status" aria-live="polite">
        {melding && (
          <p className={cn("flex flex-wrap items-center gap-3 text-sm", melding.fout && "text-destructive")}>
            {melding.tekst}
            {melding.terug && (
              <button type="button" onClick={melding.terug} className="min-h-11 rounded-xl px-3 font-semibold text-messing hover:bg-secondary">
                Ongedaan maken
              </button>
            )}
          </p>
        )}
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
      <h2 id="inklokken" className="ml-1 scroll-mt-20 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
        Inklokken: link naar Nostradamus
      </h2>
      <div className="flex flex-col gap-4 rounded-2xl bg-card p-4">
        {vestigingen.map((v) => (
          <div key={v.id} className="flex flex-col gap-1.5">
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
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={bezig}>
            Bewaren
          </Button>
          {melding && (
            <span role={melding.ok ? "status" : "alert"} className={cn("text-sm", melding.ok ? "text-succes" : "text-destructive")}>
              {melding.tekst}
            </span>
          )}
        </div>
      </div>
    </form>
  );
}
