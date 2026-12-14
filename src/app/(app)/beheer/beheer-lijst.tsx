"use client";
/**
 * Beheeroverzicht (ontwerp docs/ontwerp/beheer-voorstel.html): per rij een oogje mét tekst
 * (Zichtbaar/Verborgen), bij werklijsten de schakelaar Afvinken, en een pijl om te bewerken.
 * Wijzigingen gelden meteen, met "Ongedaan maken" in plaats van een bevestigingsvraag.
 * Met Selecteren verberg of toon je meerdere tegelijk. De server controleert de rechten.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";
import { zetAfvinkenActie, zetVerborgenActie, type BeheerSoort } from "./acties";

export type BeheerRij = {
  id: string;
  soort: BeheerSoort;
  naam: string;
  sub?: string;
  /** Label zoals "Algemeen", vestigingsnaam of "Gearchiveerd". */
  label?: string;
  waarschuwing?: string;
  href?: string;
  verborgen: boolean;
  /** Alleen bij werklijsten. */
  afvinken?: boolean;
  /** Mag deze gebruiker de zichtbaarheid wijzigen? (anders alleen lezen) */
  magVerbergen: boolean;
  kinderen?: BeheerRij[];
};
export type BeheerGroep = { titel?: string; rijen: BeheerRij[] };

type Filter = "alle" | "zichtbaar" | "verborgen";
type Melding = { tekst: string; terug?: () => Promise<unknown> };

const sleutel = (r: Pick<BeheerRij, "soort" | "id">) => `${r.soort}:${r.id}`;

export function BeheerLijst({ groepen, leeg = "Er is nog niets om te beheren." }: { groepen: BeheerGroep[]; leeg?: string }) {
  const router = useRouter();
  const [stand, setStand] = useState<Record<string, { verborgen?: boolean; afvinken?: boolean }>>({});
  const [filter, setFilter] = useState<Filter>("alle");
  const [selecteren, setSelecteren] = useState(false);
  const [gekozen, setGekozen] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [melding, setMelding] = useState<Melding | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Nieuwe gegevens van de server: eigen tussenstand vergeten.
  const [vorige, setVorige] = useState(groepen);
  if (vorige !== groepen) {
    setVorige(groepen);
    setStand({});
  }

  const verborgen = (r: BeheerRij) => stand[sleutel(r)]?.verborgen ?? r.verborgen;
  const afvinken = (r: BeheerRij) => stand[sleutel(r)]?.afvinken ?? r.afvinken;
  const alleRijen = groepen.flatMap((g) => g.rijen.flatMap((r) => [r, ...(r.kinderen ?? [])]));
  const telling = (f: Filter) => alleRijen.filter((r) => past(f, verborgen(r))).length;

  function toon(m: Melding) {
    clearTimeout(timer.current);
    setMelding(m);
    timer.current = setTimeout(() => setMelding(null), 6000);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  async function verberg(rijen: BeheerRij[], aan: boolean, terugzetten = true) {
    const voor = rijen.map((r) => ({ r, was: verborgen(r) }));
    setStand((s) => ({ ...s, ...Object.fromEntries(rijen.map((r) => [sleutel(r), { ...s[sleutel(r)], verborgen: aan }])) }));
    const u = await zetVerborgenActie(rijen.map((r) => ({ soort: r.soort, id: r.id })), aan);
    if (!u.ok) {
      setStand((s) => ({ ...s, ...Object.fromEntries(voor.map(({ r, was }) => [sleutel(r), { ...s[sleutel(r)], verborgen: was }])) }));
      return toon({ tekst: u.fout });
    }
    router.refresh();
    if (!terugzetten) return;
    const wat = rijen.length === 1 ? `"${rijen[0]!.naam}"` : `${rijen.length} onderdelen`;
    toon({
      tekst: aan ? `${wat} ${rijen.length === 1 ? "is" : "zijn"} verborgen voor managers.` : `${wat} ${rijen.length === 1 ? "is" : "zijn"} weer zichtbaar.`,
      terug: async () => {
        for (const was of [true, false]) {
          const groep = voor.filter((x) => x.was === was).map((x) => x.r);
          if (groep.length) await verberg(groep, was, false);
        }
      },
    });
  }

  async function zetAfvinken(r: BeheerRij, aan: boolean, terugzetten = true) {
    setStand((s) => ({ ...s, [sleutel(r)]: { ...s[sleutel(r)], afvinken: aan } }));
    const u = await zetAfvinkenActie(r.id, aan);
    if (!u.ok) {
      setStand((s) => ({ ...s, [sleutel(r)]: { ...s[sleutel(r)], afvinken: !aan } }));
      return toon({ tekst: u.fout });
    }
    router.refresh();
    if (terugzetten) {
      toon({
        tekst: aan ? `Afvinken staat aan voor "${r.naam}".` : `Afvinken staat uit voor "${r.naam}". Ingevulde lijsten blijven bewaard.`,
        terug: () => zetAfvinken(r, !aan, false),
      });
    }
  }

  const kies = (r: BeheerRij) =>
    setGekozen((g) => {
      const n = new Set(g);
      if (n.has(sleutel(r))) n.delete(sleutel(r));
      else n.add(sleutel(r));
      return n;
    });
  const selectie = alleRijen.filter((r) => gekozen.has(sleutel(r)));
  const kanSelecteren = alleRijen.some((r) => r.magVerbergen);

  function rij(r: BeheerRij, ouderVerborgen = false, kind = false) {
    const v = verborgen(r);
    const a = afvinken(r);
    const heeftKinderen = (r.kinderen?.length ?? 0) > 0;
    const isOpen = open.has(sleutel(r));
    const kinderen = (r.kinderen ?? []).filter((k) => past(filter, verborgen(k)));
    return (
      <li key={sleutel(r)} className="border-t border-border first:border-t-0">
        <div className={cn("flex min-h-18 flex-wrap items-center gap-x-3 gap-y-1 py-2 pr-2", kind ? "bg-background/40 pl-19" : "pl-4")}>
          {selecteren && r.magVerbergen && (
            <button
              type="button"
              role="checkbox"
              aria-checked={gekozen.has(sleutel(r))}
              aria-label={`${r.naam} selecteren`}
              onClick={() => kies(r)}
              className="grid size-12 shrink-0 place-items-center rounded-xl hover:bg-secondary"
            >
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-lg border-2",
                  gekozen.has(sleutel(r)) ? "border-messing bg-messing text-background" : "border-[#8a8a8a]",
                )}
              >
                {gekozen.has(sleutel(r)) && <Check aria-hidden className="size-5" strokeWidth={3} />}
              </span>
            </button>
          )}
          {heeftKinderen && (
            <button
              type="button"
              aria-expanded={isOpen}
              aria-label={`${r.naam} ${isOpen ? "dichtklappen" : "openklappen"}`}
              onClick={() => setOpen((o) => (o.has(sleutel(r)) ? new Set([...o].filter((x) => x !== sleutel(r))) : new Set([...o, sleutel(r)])))}
              className="grid size-12 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-secondary"
            >
              <ChevronRight aria-hidden className={cn("size-5 transition-transform", isOpen && "rotate-90")} />
            </button>
          )}
          <span className={cn("flex min-w-0 flex-1 basis-56 flex-col gap-1", (v || ouderVerborgen) && "opacity-60")}>
            <span className="font-semibold">{r.naam}</span>
            {r.sub && <span className="text-sm text-muted-foreground">{r.sub}</span>}
            {(r.label || r.waarschuwing || v || ouderVerborgen) && (
              <span className="flex flex-wrap gap-1.5">
                {r.label && <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">{r.label}</span>}
                {(v || ouderVerborgen) && (
                  <span className="rounded-md border border-dashed border-muted-foreground px-2 py-0.5 text-xs">
                    {ouderVerborgen && !v ? "Verborgen via hoofdstuk" : "Verborgen voor managers"}
                  </span>
                )}
                {r.waarschuwing && (
                  <span className="rounded-md border border-waarschuwing/50 px-2 py-0.5 text-xs text-waarschuwing">{r.waarschuwing}</span>
                )}
              </span>
            )}
          </span>
          {!selecteren && (
            <span className="flex items-center gap-1">
              {r.magVerbergen && (
                <button
                  type="button"
                  aria-label={`${r.naam}: ${v ? "verborgen, klik om zichtbaar te maken" : "zichtbaar, klik om te verbergen"}`}
                  disabled={ouderVerborgen}
                  onClick={() => verberg([r], !v)}
                  className={cn(
                    "inline-flex min-h-12 min-w-34 items-center gap-2 rounded-xl border border-border px-3 text-sm hover:bg-secondary disabled:opacity-40",
                    v && "border-dashed text-muted-foreground",
                  )}
                >
                  {v ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                  {v ? "Verborgen" : "Zichtbaar"}
                </button>
              )}
              {a !== undefined && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={a}
                  aria-label={`Afvinken voor ${r.naam}`}
                  onClick={() => zetAfvinken(r, !a)}
                  className={cn("flex min-h-12 items-center gap-2.5 rounded-xl px-2 text-sm hover:bg-secondary", a ? "text-foreground" : "text-muted-foreground")}
                >
                  <span className={cn("relative h-6 w-10 rounded-full border border-border bg-secondary transition-colors", a && "border-messing bg-messing")}>
                    <span
                      className={cn("absolute top-0.5 left-0.5 size-[18px] rounded-full bg-muted-foreground transition-transform", a && "translate-x-4 bg-background")}
                    />
                  </span>
                  Afvinken
                </button>
              )}
              {r.href ? (
                <Link href={r.href} aria-label={`${r.naam} openen`} className="grid size-12 place-items-center rounded-xl text-muted-foreground hover:bg-secondary">
                  <ChevronRight aria-hidden className="size-5" />
                </Link>
              ) : (
                <span className="size-12" aria-hidden />
              )}
            </span>
          )}
        </div>
        {heeftKinderen && isOpen && kinderen.length > 0 && <ul>{kinderen.map((k) => rij(k, v || ouderVerborgen, true))}</ul>}
      </li>
    );
  }

  const zichtbareGroepen = groepen
    .map((g) => ({ ...g, rijen: g.rijen.filter((r) => past(filter, verborgen(r)) || (r.kinderen ?? []).some((k) => past(filter, verborgen(k)))) }))
    .filter((g) => g.rijen.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Tonen" className="flex gap-1 rounded-2xl bg-card p-1">
          {(["alle", "zichtbaar", "verborgen"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-[15px] text-muted-foreground",
                filter === f && "bg-secondary font-semibold text-foreground shadow-[inset_0_-2px_0_var(--messing)]",
              )}
            >
              {f === "alle" ? "Alle" : f === "zichtbaar" ? "Zichtbaar" : "Verborgen"}
              <span className="text-sm font-normal text-muted-foreground">{telling(f)}</span>
            </button>
          ))}
        </div>
        {kanSelecteren && (
          <Button
            type="button"
            variant="outline"
            className="ml-auto"
            onClick={() => {
              setSelecteren((s) => !s);
              setGekozen(new Set());
            }}
          >
            {selecteren ? "Klaar" : "Selecteren"}
          </Button>
        )}
      </div>

      {zichtbareGroepen.length === 0 && <p className="text-muted-foreground">{filter === "alle" ? leeg : "Niets met deze filter."}</p>}
      {zichtbareGroepen.map((g, i) => (
        <section key={g.titel ?? i} aria-label={g.titel}>
          {g.titel && <h2 className="mb-2 ml-1 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">{g.titel}</h2>}
          <ul className="overflow-hidden rounded-2xl bg-card">{g.rijen.map((r) => rij(r))}</ul>
        </section>
      ))}

      {selecteren && (
        <div role="region" aria-label="Acties voor selectie" className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background px-4 py-2 shadow-2xl">
            <span className="mr-2 font-semibold">{selectie.length} geselecteerd</span>
            <Button type="button" variant="outline" disabled={!selectie.length} onClick={() => verberg(selectie, true).then(() => setGekozen(new Set()))}>
              <EyeOff aria-hidden className="size-5" />
              Verbergen
            </Button>
            <Button type="button" variant="outline" disabled={!selectie.length} onClick={() => verberg(selectie, false).then(() => setGekozen(new Set()))}>
              <Eye aria-hidden className="size-5" />
              Zichtbaar maken
            </Button>
          </div>
        </div>
      )}

      <div role="status" aria-live="polite" className={cn("fixed inset-x-0 z-40 flex justify-center px-4", selecteren ? "bottom-24" : "bottom-4")}>
        {melding && (
          <div className="flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-secondary py-1.5 pr-1.5 pl-4 shadow-2xl">
            <span className="flex-1">{melding.tekst}</span>
            {melding.terug && (
              <button
                type="button"
                onClick={() => {
                  const t = melding.terug!;
                  setMelding(null);
                  void t();
                }}
                className="min-h-11 rounded-xl px-3 font-semibold whitespace-nowrap text-messing hover:bg-card"
              >
                Ongedaan maken
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function past(f: Filter, verborgen: boolean) {
  return f === "alle" || (f === "verborgen") === verborgen;
}
