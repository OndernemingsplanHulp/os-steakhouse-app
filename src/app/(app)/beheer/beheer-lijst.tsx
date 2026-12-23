"use client";
/**
 * Beheeroverzicht (ontwerp docs/ontwerp/beheer-voorstel.html): per rij een oogje mét tekst
 * (Zichtbaar/Verborgen), bij werklijsten de schakelaar Afvinken, en een pijl om te bewerken.
 * Wijzigingen gelden meteen, met "Ongedaan maken" in plaats van een bevestigingsvraag.
 * Met Selecteren wijzig je meerdere tegelijk; met Volgorde zet je werklijsten op volgorde.
 * De server controleert de rechten.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, ChevronRight, Eye, EyeOff, Search, Trash2 } from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { cn } from "@/kern/ui/utils";
import { verwijderHandboekActie, zetAfvinkenActie, zetLijstVolgordeActie, zetVerborgenActie, type BeheerSoort } from "./acties";

export type BeheerRij = {
  id: string;
  soort: BeheerSoort;
  naam: string;
  sub?: string;
  /** Label zoals "Algemeen" of de vestigingsnaam. */
  label?: string;
  /** Handboekpagina nog niet (helemaal) gepubliceerd, bijv. "Concept". */
  concept?: string;
  waarschuwing?: string;
  href?: string;
  verborgen: boolean;
  /** Alleen bij werklijsten. */
  afvinken?: boolean;
  /** Mag deze gebruiker de zichtbaarheid wijzigen? (anders alleen lezen) */
  magVerbergen: boolean;
  /** Oude lijst of formulier: alleen onder het filter Archief, zonder knoppen (openen kan nog, om terug te zetten). */
  gearchiveerd?: boolean;
  kinderen?: BeheerRij[];
};
export type BeheerGroep = { titel?: string; rijen: BeheerRij[] };

const FILTERS = ["alle", "zichtbaar", "verborgen", "concept", "aandacht", "archief"] as const;
type Filter = (typeof FILTERS)[number];
type Melding = { tekst: string; terug?: () => Promise<unknown> };
type Wijziging = { r: BeheerRij; was: boolean };

const sleutel = (r: Pick<BeheerRij, "soort" | "id">) => `${r.soort}:${r.id}`;
const FILTER_NAAM: Record<Filter, string> = { alle: "Alle", zichtbaar: "Zichtbaar", verborgen: "Verborgen", concept: "Concepten", aandacht: "Aandacht nodig", archief: "Archief" };

export function BeheerLijst({
  groepen,
  leeg = "Er is nog niets om te beheren.",
  zoeken = false,
  volgorde = false,
  verwijderen = false,
  toon: beginFilter,
}: {
  groepen: BeheerGroep[];
  leeg?: string;
  /** Zoekveld tonen (lange lijsten). */
  zoeken?: boolean;
  /** Werklijsten per groep op volgorde kunnen zetten. */
  volgorde?: boolean;
  /** Handboek (beheerder): geselecteerde pagina's en hoofdstukken verwijderen. */
  verwijderen?: boolean;
  /** Filter waarmee de lijst opent (uit de url, bijv. "aandacht"); onbekend of leeg = Alle. */
  toon?: string;
}) {
  const router = useRouter();
  const [stand, setStand] = useState<Record<string, { verborgen?: boolean; afvinken?: boolean }>>({});
  const [orde, setOrde] = useState<Record<number, string[]>>({});
  const [gekozenFilter, setFilter] = useState<string | undefined>(beginFilter);
  const [zoek, setZoek] = useState("");
  const [modus, setModus] = useState<"gewoon" | "selecteren" | "volgorde">("gewoon");
  const [gekozen, setGekozen] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [melding, setMelding] = useState<Melding | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Nieuwe gegevens van de server: eigen tussenstand vergeten.
  const [vorige, setVorige] = useState(groepen);
  if (vorige !== groepen) {
    setVorige(groepen);
    setStand({});
    setOrde({});
  }

  const verborgen = (r: BeheerRij) => stand[sleutel(r)]?.verborgen ?? r.verborgen;
  const afvinken = (r: BeheerRij) => stand[sleutel(r)]?.afvinken ?? r.afvinken;
  const alleRijen = groepen.flatMap((g) => g.rijen.flatMap((r) => [r, ...(r.kinderen ?? [])]));
  const term = zoek.trim().toLowerCase();
  const inFilter: Record<Filter, (r: BeheerRij) => boolean> = {
    alle: () => true,
    zichtbaar: (r) => !verborgen(r),
    verborgen,
    concept: (r) => !!r.concept,
    aandacht: (r) => !!r.waarschuwing && !verborgen(r),
    archief: () => true,
  };
  const past = (f: Filter, r: BeheerRij) =>
    (f === "archief") === !!r.gearchiveerd && inFilter[f](r) && (!term || r.naam.toLowerCase().includes(term));
  // De laatste drie alleen als er iets in staat.
  const filters = FILTERS.filter((f, i) => i < 3 || alleRijen.some((r) => !!r.gearchiveerd === (f === "archief") && inFilter[f](r)));
  const filter = filters.find((f) => f === gekozenFilter) ?? "alle";
  const metKinderen = alleRijen.filter((r) => r.kinderen?.length);
  const allesOpen = metKinderen.length > 0 && metKinderen.every((r) => open.has(sleutel(r)));
  const selecteren = modus === "selecteren";

  function toon(m: Melding) {
    clearTimeout(timer.current);
    setMelding(m);
    timer.current = setTimeout(() => setMelding(null), 6000);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Optimistisch wijzigen; bij een fout terugdraaien. Geeft terug of het lukte. */
  async function wijzig(veld: "verborgen" | "afvinken", rijen: BeheerRij[], aan: boolean) {
    const voor: Wijziging[] = rijen.map((r) => ({ r, was: !!(veld === "verborgen" ? verborgen(r) : afvinken(r)) }));
    const zet = (waarde?: boolean) =>
      setStand((s) => ({ ...s, ...Object.fromEntries(voor.map(({ r, was }) => [sleutel(r), { ...s[sleutel(r)], [veld]: waarde ?? was }])) }));
    zet(aan);
    const u =
      veld === "verborgen"
        ? await zetVerborgenActie(rijen.map((r) => ({ soort: r.soort, id: r.id })), aan)
        : await zetAfvinkenActie(rijen.map((r) => r.id), aan);
    if (!u.ok) {
      zet();
      toon({ tekst: u.fout });
      return null;
    }
    router.refresh();
    return voor;
  }

  /** Ongedaan maken: elke rij terug naar zijn oude stand. */
  const terugNaar = (veld: "verborgen" | "afvinken", voor: Wijziging[]) => async () => {
    for (const was of [true, false]) {
      const groep = voor.filter((x) => x.was === was).map((x) => x.r);
      if (groep.length) await wijzig(veld, groep, was);
    }
  };

  async function verberg(rijen: BeheerRij[], aan: boolean) {
    const voor = await wijzig("verborgen", rijen, aan);
    if (!voor) return;
    const wat = rijen.length === 1 ? `"${rijen[0]!.naam}" is` : `${rijen.length} onderdelen zijn`;
    toon({ tekst: aan ? `${wat} verborgen voor managers.` : `${wat} weer zichtbaar.`, terug: terugNaar("verborgen", voor) });
  }

  async function zetAfvinken(rijen: BeheerRij[], aan: boolean) {
    const voor = await wijzig("afvinken", rijen, aan);
    if (!voor) return;
    const wat = rijen.length === 1 ? `"${rijen[0]!.naam}"` : `${rijen.length} lijsten`;
    toon({
      tekst: aan ? `Afvinken staat aan voor ${wat}.` : `Afvinken staat uit voor ${wat}. Ingevulde lijsten blijven bewaard.`,
      terug: terugNaar("afvinken", voor),
    });
  }

  async function verplaats(gi: number, rijen: BeheerRij[], index: number, stap: -1 | 1) {
    const ids = rijen.map((r) => r.id);
    const doel = index + stap;
    if (doel < 0 || doel >= ids.length) return;
    [ids[index], ids[doel]] = [ids[doel]!, ids[index]!];
    setOrde((o) => ({ ...o, [gi]: ids }));
    const u = await zetLijstVolgordeActie(ids);
    if (!u.ok) {
      setOrde((o) => ({ ...o, [gi]: rijen.map((r) => r.id) }));
      return toon({ tekst: u.fout });
    }
    router.refresh();
  }

  const kies = (r: BeheerRij) =>
    setGekozen((g) => {
      const n = new Set(g);
      if (n.has(sleutel(r))) n.delete(sleutel(r));
      else n.add(sleutel(r));
      return n;
    });
  const selectie = alleRijen.filter((r) => gekozen.has(sleutel(r)));
  const lijstSelectie = selectie.filter((r) => r.afvinken !== undefined);
  const kanSelecteren = filter !== "archief" && alleRijen.some((r) => r.magVerbergen);
  const naSelectie = (p: Promise<unknown>) => p.then(() => setGekozen(new Set()));

  function rij(r: BeheerRij, ouderVerborgen = false, kind = false, plek?: { gi: number; rijen: BeheerRij[]; i: number }) {
    const v = verborgen(r);
    const a = afvinken(r);
    const heeftKinderen = (r.kinderen?.length ?? 0) > 0;
    const kinderen = (r.kinderen ?? []).filter((k) => past(filter, k));
    // Bij zoeken klappen hoofdstukken met treffers vanzelf open.
    // De knop zegt al "Verborgen"; het label alleen waar die knop er niet is of iets anders zegt.
    const toonVerborgen = !r.gearchiveerd && (v || ouderVerborgen) && (ouderVerborgen || modus !== "gewoon" || !r.magVerbergen);
    const isOpen = open.has(sleutel(r)) || (!!term && kinderen.length > 0);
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
          <span className={cn("flex min-w-0 flex-1 basis-56 flex-col gap-1", (v || ouderVerborgen || r.gearchiveerd) && "opacity-60")}>
            <span className="font-semibold">{r.naam}</span>
            {r.sub && <span className="text-sm text-muted-foreground">{r.sub}</span>}
            {(r.label || r.concept || r.waarschuwing || toonVerborgen) && (
              <span className="flex flex-wrap gap-1.5">
                {r.label && <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">{r.label}</span>}
                {r.concept && <span className="rounded-md border border-messing/60 px-2 py-0.5 text-xs text-messing">{r.concept}</span>}
                {toonVerborgen && (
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
          {modus === "volgorde" && plek && (
            <span className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${r.naam} omhoog`}
                disabled={plek.i === 0}
                onClick={() => verplaats(plek.gi, plek.rijen, plek.i, -1)}
              >
                <ArrowUp aria-hidden className="size-5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${r.naam} omlaag`}
                disabled={plek.i === plek.rijen.length - 1}
                onClick={() => verplaats(plek.gi, plek.rijen, plek.i, 1)}
              >
                <ArrowDown aria-hidden className="size-5" />
              </Button>
            </span>
          )}
          {modus !== "volgorde" && !selecteren && (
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
                  onClick={() => zetAfvinken([r], !a)}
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
    .map((g, gi) => {
      const volgens = orde[gi];
      const rijen = volgens ? volgens.flatMap((id) => g.rijen.filter((r) => r.id === id)) : g.rijen;
      // In de volgordemodus altijd de hele groep, anders klopt de volgorde niet.
      return { ...g, gi, rijen: modus === "volgorde" ? rijen.filter((r) => !r.gearchiveerd) : rijen.filter((r) => past(filter, r) || (r.kinderen ?? []).some((k) => past(filter, k))) };
    })
    .filter((g) => g.rijen.length > 0);
  const wissel = (m: "selecteren" | "volgorde") => {
    setModus((x) => (x === m ? "gewoon" : m));
    setGekozen(new Set());
  };

  return (
    <div className="flex flex-col gap-4">
      {zoeken && modus !== "volgorde" && (
        <label className="relative">
          <span className="sr-only">Zoeken op naam</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder="Zoek op naam…" className="pl-10" />
        </label>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {modus !== "volgorde" && (
          <div role="group" aria-label="Tonen" className="flex flex-wrap gap-1 rounded-2xl bg-card p-1">
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => {
                  setFilter(f);
                  // Concepten zijn pagina's: hoofdstukken meteen openklappen.
                  if (f === "concept") setOpen(new Set(metKinderen.map(sleutel)));
                }}
                className={cn(
                  "flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-[15px] text-muted-foreground",
                  filter === f && "bg-secondary font-semibold text-foreground shadow-[inset_0_-2px_0_var(--messing)]",
                )}
              >
                {FILTER_NAAM[f]}
                <span className="text-sm font-normal text-muted-foreground">{alleRijen.filter((r) => past(f, r)).length}</span>
              </button>
            ))}
          </div>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          {metKinderen.length > 0 && (
            <Button type="button" variant="ghost" onClick={() => setOpen(allesOpen ? new Set() : new Set(metKinderen.map(sleutel)))}>
              {allesOpen ? "Alles dichtklappen" : "Alles openklappen"}
            </Button>
          )}
          {volgorde && !selecteren && filter !== "archief" && (
            <Button type="button" variant="outline" onClick={() => wissel("volgorde")}>
              {modus === "volgorde" ? "Klaar" : "Volgorde"}
            </Button>
          )}
          {kanSelecteren && modus !== "volgorde" && (
            <Button type="button" variant="outline" onClick={() => wissel("selecteren")}>
              {selecteren ? "Klaar" : "Selecteren"}
            </Button>
          )}
        </div>
      </div>
      {modus === "volgorde" && <p className="text-sm text-muted-foreground">Zet de lijsten in de volgorde waarin ze op het overzicht moeten staan. Dit geldt meteen.</p>}

      {zichtbareGroepen.length === 0 && <p className="text-muted-foreground">{filter === "alle" && !term ? leeg : "Niets gevonden."}</p>}
      {zichtbareGroepen.map((g) => (
        <section key={g.titel ?? g.gi} aria-label={g.titel}>
          {g.titel && <h2 className="mb-2 ml-1 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">{g.titel}</h2>}
          <ul className="overflow-hidden rounded-2xl bg-card">{g.rijen.map((r, i) => rij(r, false, false, { gi: g.gi, rijen: g.rijen, i }))}</ul>
        </section>
      ))}

      {selecteren && (
        <div role="region" aria-label="Acties voor selectie" className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background px-4 py-2 shadow-2xl">
            <span className="mr-2 font-semibold">{selectie.length} geselecteerd</span>
            <Button type="button" variant="outline" disabled={!selectie.length} onClick={() => naSelectie(verberg(selectie, true))}>
              <EyeOff aria-hidden className="size-5" />
              Verbergen
            </Button>
            <Button type="button" variant="outline" disabled={!selectie.length} onClick={() => naSelectie(verberg(selectie, false))}>
              <Eye aria-hidden className="size-5" />
              Zichtbaar maken
            </Button>
            {verwijderen && (
              <BevestigKnop
                disabled={!selectie.length}
                vraag={`${selectie.length} ${selectie.length === 1 ? "onderdeel" : "onderdelen"} verwijderen? Een hoofdstuk neemt zijn pagina's mee. Het verdwijnt voor iedereen.`}
                bevestigLabel="Ja, verwijderen"
                onBevestig={async () => {
                  const u = await verwijderHandboekActie(selectie.map((r) => ({ soort: r.soort, id: r.id })));
                  toon({ tekst: u.ok ? `${selectie.length} verwijderd.` : u.fout });
                  if (u.ok) {
                    setGekozen(new Set());
                    router.refresh();
                  }
                }}
              >
                <Trash2 aria-hidden className="size-5" />
                Verwijderen
              </BevestigKnop>
            )}
            {alleRijen.some((r) => r.afvinken !== undefined) && (
              <>
                <Button type="button" variant="outline" disabled={!lijstSelectie.length} onClick={() => naSelectie(zetAfvinken(lijstSelectie, true))}>
                  Afvinken aan
                </Button>
                <Button type="button" variant="outline" disabled={!lijstSelectie.length} onClick={() => naSelectie(zetAfvinken(lijstSelectie, false))}>
                  Afvinken uit
                </Button>
              </>
            )}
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
