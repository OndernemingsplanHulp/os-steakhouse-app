"use client";
/**
 * Lijst in Beheer (docs/ontwerp/beheer-voorstel-2.html): tik op de naam om te openen of een vestiging of
 * hoofdstuk uit te klappen, één schakelaar Zichtbaar en de rest onder de drie puntjes. Wijzigingen gelden
 * meteen, met "Ongedaan maken" in plaats van een bevestigingsvraag. De server controleert de rechten.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ArrowUpDown, Eye, EyeOff, FilePlus, ListChecks, Pencil, SquareCheckBig, Trash2 } from "lucide-react";
import { BevestigKnop, Bevestiging } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { Keuzelijst, Vinkje } from "@/kern/ui/input";
import { BereikLabel, KleurLabel, StatusLabel } from "@/kern/ui/labels";
import { Leeg } from "@/kern/ui/melding";
import { Schakelaar } from "@/kern/ui/schakelaar";
import { SLEEP_RIJ, SorteerKnoppen, useSorteer } from "@/kern/ui/sorteer";
import { cn } from "@/kern/ui/utils";
import { verwijderHandboekActie, zetAfvinkenActie, zetLijstVolgordeActie, zetVerborgenActie, type BeheerSoort } from "./acties";
import { terugUitArchiefHoofdstukActie, terugUitArchiefPaginaActie, zetHandboekVolgordeActie } from "./handboek/acties";
import { HoofdstukFormulier, type HoofdstukWaarden } from "./handboek/hoofdstuk-formulier";
import { KlapRij, RIJ_ACTIEF, ZoekRegel } from "./lijst-delen";
import { RijMenu, type MenuKeuze } from "./rij-menu";
import { ZWEVEND, ZwevendeMelding, type Gemeld } from "./zwevende-melding";

export type BeheerRij = {
  id: string;
  /** "vestiging" is alleen een uitklapbare regel; het id is dan de waarde van ?vestiging= in de url. */
  soort: BeheerSoort | "vestiging";
  naam: string;
  sub?: string;
  /** Label met de vestigingsnaam, of "Algemeen" bij `null`. */
  bereik?: string | null;
  /** Handboekpagina nog niet (helemaal) gepubliceerd. */
  concept?: "concept" | "wijzigingen";
  waarschuwing?: string;
  href?: string;
  verborgen: boolean;
  /** Alleen bij werklijsten. */
  afvinken?: boolean;
  /** Mag deze gebruiker de zichtbaarheid wijzigen? (anders alleen lezen) */
  magVerbergen: boolean;
  /** Alleen onder het filter Verwijderd, zonder schakelaar (openen kan nog). */
  gearchiveerd?: boolean;
  /** Uitklapbaar: wat er in deze vestiging of dit hoofdstuk staat. */
  binnen?: BeheerGroep[];
  /** Alleen bij hoofdstukken die je mag wijzigen. */
  hoofdstuk?: HoofdstukWaarden;
  icoon?: ReactNode;
};
export type BeheerGroep = { titel?: string; rijen: BeheerRij[] };

const FILTERS = ["alle", "verborgen", "concept", "aandacht", "verwijderd"] as const;
type Filter = (typeof FILTERS)[number];
type Wijziging = { r: BeheerRij; was: boolean };

const BALK = "flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-input bg-secondary px-4 py-2 shadow-2xl";
const KOP = "text-xl font-semibold";
const sleutel = (r: Pick<BeheerRij, "soort" | "id">) => `${r.soort}:${r.id}`;
const FILTER_NAAM: Record<Filter, string> = { alle: "Alle", verborgen: "Verborgen", concept: "Concepten", aandacht: "Aandacht nodig", verwijderd: "Verwijderd" };
const kinderenVan = (r: BeheerRij) => (r.binnen ?? []).flatMap((g) => g.rijen);
const metBinnen = (r: BeheerRij): BeheerRij[] => [r, ...kinderenVan(r).flatMap(metBinnen)];
/** Voor de acties: een vestiging is zelf geen onderdeel. */
const items = (rijen: BeheerRij[]) => rijen.flatMap((r) => (r.soort === "vestiging" ? [] : [{ soort: r.soort, id: r.id }]));

type Sorteer = Omit<ReturnType<typeof useSorteer>, "lijst">;

/** Lijst waarvan de rijen te slepen zijn (de knoppen daarvoor staan er alleen in de stand Volgorde wijzigen). */
function Rijen({ ids, bewaar, children, ...props }: { ids: string[]; bewaar: (ids: string[]) => void; children: (s: Sorteer) => ReactNode } & Omit<ComponentProps<"ul">, "children">) {
  const { lijst, ...s } = useSorteer(ids, bewaar);
  return (
    <ul ref={lijst} {...props}>
      {children(s)}
    </ul>
  );
}

export function BeheerLijst({
  groepen,
  leeg = "Er is nog niets om te beheren.",
  volgorde = false,
  handboek = false,
  toon: beginFilter,
  vestiging,
}: {
  groepen: BeheerGroep[];
  leeg?: string;
  /** De volgorde binnen een groep (en binnen een hoofdstuk) kunnen wijzigen. */
  volgorde?: boolean;
  /** Handboek als beheerder: hoofdstukken en pagina's verwijderen en terugzetten. */
  handboek?: boolean;
  /** Filter waarmee de lijst opent (uit de url, bijv. "aandacht"); onbekend of leeg = Alle. */
  toon?: string;
  /** Vestiging die open begint (uit de url). */
  vestiging?: string;
}) {
  const router = useRouter();
  const [stand, setStand] = useState<Record<string, { verborgen?: boolean; afvinken?: boolean }>>({});
  const [orde, setOrde] = useState<Record<string, string[]>>({});
  /** Aantal volgordes dat nog bewaard wordt; zolang gaat de eigen volgorde voor. */
  const [wacht, setWacht] = useState(0);
  const [gekozenFilter, setFilter] = useState<string | undefined>(beginFilter);
  const [zoek, setZoek] = useState("");
  const [modus, setModus] = useState<"gewoon" | "selecteren" | "volgorde">("gewoon");
  const [gekozen, setGekozen] = useState<Set<string>>(new Set());
  /** Eén vestiging of hoofdstuk tegelijk open, zoals in de linkerkolommen. */
  const [open, setOpen] = useState(vestiging ? `vestiging:${vestiging}` : null);
  /** Rij waarvan het formulier of een vraag open staat. */
  const [paneel, setPaneel] = useState<{ id: string; soort: "wijzig" | "verwijder" | "terug" } | null>(null);
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<Gemeld | null>(null);

  // Nieuwe gegevens van de server: eigen tussenstand vergeten.
  const [vorige, setVorige] = useState(groepen);
  if (vorige !== groepen) {
    setVorige(groepen);
    setStand({});
    if (!wacht) setOrde({});
  }

  const verborgen = (r: BeheerRij) => stand[sleutel(r)]?.verborgen ?? r.verborgen;
  const afvinken = (r: BeheerRij) => stand[sleutel(r)]?.afvinken ?? r.afvinken;
  const alleRijen = groepen.flatMap((g) => g.rijen.flatMap(metBinnen));
  const ouders = new Map(alleRijen.flatMap((h) => kinderenVan(h).map((k) => [k.id, h] as const)));
  /** Verborgen, zelf of via het hoofdstuk. */
  const weg = (r: BeheerRij) => verborgen(r) || (ouders.has(r.id) && verborgen(ouders.get(r.id)!));
  const term = zoek.trim().toLowerCase();
  const heeftTerm = (r?: BeheerRij) => !!r?.naam.toLowerCase().includes(term);
  const inFilter: Record<Filter, (r: BeheerRij) => boolean> = {
    alle: () => true,
    verborgen: weg,
    concept: (r) => !!r.concept,
    aandacht: (r) => !!r.waarschuwing && !verborgen(r),
    verwijderd: () => true,
  };
  const past = (f: Filter, r: BeheerRij) =>
    r.soort !== "vestiging" && (f === "verwijderd") === !!r.gearchiveerd && inFilter[f](r) && (heeftTerm(r) || heeftTerm(ouders.get(r.id)));
  // De laatste drie alleen als er iets in staat.
  const filters = FILTERS.filter((f, i) => i < 2 || alleRijen.some((r) => !!r.gearchiveerd === (f === "verwijderd") && inFilter[f](r)));
  const filter = filters.find((f) => f === gekozenFilter) ?? "alle";
  const filterAan = filter !== "alle" || !!term;
  /** Hoofdstukken tellen alleen mee bij Verwijderd. */
  const aantal = (f: Filter) => alleRijen.filter((r) => (!r.binnen || f === "verwijderd") && past(f, r)).length;
  const selecteren = modus === "selecteren";

  /** Optimistisch wijzigen; bij een fout terugdraaien. Geeft terug of het lukte. */
  async function wijzig(veld: "verborgen" | "afvinken", rijen: BeheerRij[], aan: boolean) {
    const voor: Wijziging[] = rijen.map((r) => ({ r, was: !!(veld === "verborgen" ? verborgen(r) : afvinken(r)) }));
    const zet = (waarde?: boolean) =>
      setStand((s) => ({ ...s, ...Object.fromEntries(voor.map(({ r, was }) => [sleutel(r), { ...s[sleutel(r)], [veld]: waarde ?? was }])) }));
    zet(aan);
    const u =
      veld === "verborgen"
        ? await zetVerborgenActie(items(rijen), aan)
        : await zetAfvinkenActie(rijen.map((r) => r.id), aan);
    if (!u.ok) {
      zet();
      setMelding({ tekst: u.fout, fout: true });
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
    setMelding({ tekst: aan ? `${wat} verborgen voor managers.` : `${wat} weer zichtbaar.`, terug: terugNaar("verborgen", voor) });
  }

  async function zetAfvinken(rijen: BeheerRij[], aan: boolean) {
    const voor = await wijzig("afvinken", rijen, aan);
    if (!voor) return;
    const wat = rijen.length === 1 ? `"${rijen[0]!.naam}"` : `${rijen.length} takenlijsten`;
    setMelding({
      tekst: aan ? `Afvinken staat aan voor ${wat}.` : `Afvinken staat uit voor ${wat}. Ingevulde takenlijsten blijven bewaard.`,
      terug: terugNaar("afvinken", voor),
    });
  }

  async function zetVolgorde(lijst: string, soort: BeheerRij["soort"], was: string[], ids: string[], terug = false) {
    setOrde((o) => ({ ...o, [lijst]: ids }));
    setWacht((n) => n + 1);
    const u = soort === "hoofdstuk" || soort === "pagina" ? await zetHandboekVolgordeActie(soort, ids) : await zetLijstVolgordeActie(ids);
    setWacht((n) => n - 1);
    if (!u.ok) setOrde((o) => ({ ...o, [lijst]: was }));
    setMelding(u.ok ? (terug ? null : { tekst: "Volgorde bewaard.", terug: () => zetVolgorde(lijst, soort, ids, was, true) }) : { tekst: u.fout, fout: true });
    router.refresh();
  }

  async function doe(actie: () => Promise<{ ok: true } | { ok: false; fout: string }>, tekst: string) {
    setBezig(true);
    const u = await actie();
    setBezig(false);
    setMelding(u.ok ? { tekst } : { tekst: u.fout, fout: true });
    if (!u.ok) return;
    setGekozen(new Set());
    setPaneel(null);
    router.refresh();
  }
  const verwijder = (rijen: BeheerRij[], tekst: string) => doe(() => verwijderHandboekActie(items(rijen)), tekst);
  const zetTerug = (r: BeheerRij) =>
    doe(
      () => (r.soort === "hoofdstuk" ? terugUitArchiefHoofdstukActie : terugUitArchiefPaginaActie)(r.id),
      `"${r.naam}" is teruggezet.${r.binnen ? " De pagina's erin zet je apart terug." : ""}`,
    );

  const wissel = (m: typeof modus) => {
    setModus(m);
    setGekozen(new Set());
    setPaneel(null);
  };
  const klap = (r: BeheerRij) => {
    const dicht = open === sleutel(r);
    setOpen(dicht ? null : sleutel(r));
    if (r.soort !== "vestiging") return;
    // In de url, zodat dezelfde vestiging open staat als je terugkomt.
    const url = new URL(window.location.href);
    if (dicht) url.searchParams.delete("vestiging");
    else url.searchParams.set("vestiging", r.id);
    window.history.replaceState(null, "", url);
  };

  function keuzes(r: BeheerRij): MenuKeuze[] {
    if (r.gearchiveerd || r.soort === "vestiging") return [];
    const a = afvinken(r);
    return [
      ...(r.hoofdstuk
        ? [
            { tekst: "Wijzigen", icoon: Pencil, doe: () => setPaneel({ id: r.id, soort: "wijzig" }) },
            { tekst: "Nieuwe pagina hierin", icoon: FilePlus, doe: () => router.push(`/beheer/handboek?nieuw=1&hoofdstuk=${r.id}`) },
          ]
        : []),
      ...(a !== undefined ? [{ tekst: a ? "Afvinken uitzetten" : "Afvinken aanzetten", icoon: ListChecks, doe: () => void zetAfvinken([r], !a) }] : []),
      ...(volgorde ? [{ tekst: "Volgorde wijzigen", icoon: ArrowUpDown, doe: () => wissel("volgorde") }] : []),
      ...(r.magVerbergen ? [{ tekst: "Meerdere selecteren", icoon: SquareCheckBig, doe: () => wissel("selecteren") }] : []),
      ...(r.hoofdstuk ? [{ tekst: "Verwijderen", icoon: Trash2, doe: () => setPaneel({ id: r.id, soort: "verwijder" }) }] : []),
    ];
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
  const naSelectie = (p: Promise<unknown>) => p.then(() => setGekozen(new Set()));

  /** Wat er van een groep te zien is; in de stand Volgorde wijzigen altijd alles, anders klopt de volgorde niet. */
  function zichtbaar(groepen: BeheerGroep[], ouder = "") {
    return groepen
      .map((g, i) => {
        const lijst = `${ouder}/${i}`;
        const rijen = orde[lijst]?.flatMap((id) => g.rijen.filter((r) => r.id === id)) ?? g.rijen;
        return {
          ...g,
          lijst,
          rijen: rijen.filter((r) => (modus === "volgorde" ? !r.gearchiveerd : (r.soort === "vestiging" && !filterAan) || metBinnen(r).some((k) => past(filter, k)))),
        };
      })
      .filter((g) => g.rijen.length > 0);
  }
  type Groep = ReturnType<typeof zichtbaar>[number];

  const kop = (g: Groep, binnen = false) => (
    <div className={cn("flex items-end justify-between gap-3 pr-16 empty:hidden", binnen ? "border-t border-border pt-4 pb-1 pl-12" : "mb-3")}>
      {g.titel && <h2 className={binnen ? "text-sm font-semibold text-muted-foreground" : KOP}>{g.titel}</h2>}
      {/* Kop boven de schakelaars. */}
      {modus === "gewoon" && filter !== "verwijderd" && g.rijen.some((r) => r.magVerbergen) && (
        <span aria-hidden className="ml-auto text-sm text-muted-foreground">
          Zichtbaar
        </span>
      )}
    </div>
  );

  const lijst = (g: Groep, label: string | undefined, kind = false) => (
    <Rijen
      aria-label={label}
      className={cn("flex flex-col", kind ? "bg-background/40" : "overflow-hidden rounded-2xl bg-card")}
      ids={g.rijen.map((r) => r.id)}
      bewaar={(ids) => void zetVolgorde(g.lijst, g.rijen[0]!.soort, g.rijen.map((r) => r.id), ids)}
    >
      {(s) => g.rijen.map((r) => rij(r, s, kind))}
    </Rijen>
  );

  function rij(r: BeheerRij, s: Sorteer, kind: boolean) {
    const v = verborgen(r);
    const binnen = r.binnen && zichtbaar(r.binnen, sleutel(r));
    // Bij zoeken en filteren klapt alles met treffers vanzelf open.
    const isOpen = open === sleutel(r) || (modus !== "volgorde" && filterAan && !!binnen?.length);
    const viaHoofdstuk = weg(r) && !v;
    const sub = [r.sub, afvinken(r) && "Afvinken aan"].filter(Boolean).join(" · ");
    const vlak = cn("min-h-16", kind && "pr-2 pl-12", (weg(r) || r.gearchiveerd) && "text-muted-foreground");
    const los = cn("flex min-w-0 flex-1 items-center rounded-xl py-2", !kind && "px-4", vlak);
    const tekst = (
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-semibold break-words hyphens-auto">{r.naam}</span>
        {sub && <span className="text-sm text-muted-foreground">{sub}</span>}
        <span className="flex flex-wrap gap-2 empty:hidden">
          {r.bereik !== undefined && <BereikLabel vestigingNaam={r.bereik} />}
          {r.concept && <StatusLabel status={r.concept} />}
          {r.waarschuwing && <KleurLabel kleur="waarschuwing">{r.waarschuwing}</KleurLabel>}
          {weg(r) && !r.gearchiveerd && <StatusLabel status={viaHoofdstuk ? "via-hoofdstuk" : "verborgen"} />}
        </span>
      </span>
    );
    return (
      <li key={sleutel(r)} {...s.rij(r.id)} className={cn("border-t border-border first:border-t-0", SLEEP_RIJ)}>
        <div className="flex items-center gap-1 pr-2">
          {selecteren && r.magVerbergen && (
            <label className={cn("ml-2 grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl", RIJ_ACTIEF)}>
              <Vinkje aria-label={`${r.naam} selecteren`} checked={gekozen.has(sleutel(r))} onChange={() => kies(r)} />
            </label>
          )}
          {r.binnen ? (
            <KlapRij open={isOpen} klap={() => klap(r)} icoon={r.icoon} className={vlak}>
              {tekst}
            </KlapRij>
          ) : r.href && modus === "gewoon" ? (
            <Link href={r.href} className={cn(los, RIJ_ACTIEF)}>
              {tekst}
            </Link>
          ) : (
            <div className={los}>{tekst}</div>
          )}
          {modus === "gewoon" && (
            <>
              {r.magVerbergen && filter !== "verwijderd" && <Schakelaar aan={!weg(r)} zet={(aan) => void verberg([r], !aan)} label={`${r.naam} zichtbaar`} disabled={viaHoofdstuk} />}
              {handboek && r.gearchiveerd && (
                ouders.get(r.id)?.gearchiveerd ? (
                  <span className="max-w-32 text-right text-sm text-muted-foreground">Zet eerst het hoofdstuk terug</span>
                ) : (
                  <Button type="button" variant="outline" aria-label={`${r.naam} terugzetten`} onClick={() => setPaneel({ id: r.id, soort: "terug" })}>
                    Terugzetten
                  </Button>
                )
              )}
              {filter !== "verwijderd" && <RijMenu naam={r.naam} keuzes={keuzes(r)} />}
            </>
          )}
          {modus === "volgorde" && r.soort !== "vestiging" && <SorteerKnoppen s={s} id={r.id} naam={r.naam} />}
        </div>
        {paneel?.id === r.id && (
          <div className="border-t border-border p-4 sm:p-6">
            {paneel.soort === "wijzig" ? (
              <HoofdstukFormulier id={r.id} begin={r.hoofdstuk} onKlaar={() => setPaneel(null)} />
            ) : paneel.soort === "terug" ? (
              <Bevestiging vraag={`"${r.naam}" terugzetten?`} bevestigLabel="Ja, terugzetten" bezig={bezig} onBevestig={() => void zetTerug(r)} onAnnuleer={() => setPaneel(null)} />
            ) : (
              <Bevestiging
                vraag={`Hoofdstuk "${r.naam}" verwijderen${kinderenVan(r).some((k) => !k.gearchiveerd) ? `, met ${r.sub}` : ""}? Het verdwijnt voor iedereen.`}
                bevestigLabel="Ja, verwijderen"
                soort="destructive"
                bezig={bezig}
                onBevestig={() => void verwijder([r], `"${r.naam}" is verwijderd.`)}
                onAnnuleer={() => setPaneel(null)}
              />
            )}
          </div>
        )}
        {binnen && isOpen && (
          <div className="border-t border-border">
            {binnen.map((g) => (
              <div key={g.lijst}>
                {r.soort === "vestiging" && kop(g, true)}
                {lijst(g, r.soort === "hoofdstuk" ? `Pagina's van ${r.naam}` : [r.naam, g.titel].filter(Boolean).join(", "), true)}
              </div>
            ))}
            {binnen.length === 0 && <p className="bg-background/40 py-4 pr-4 pl-12 text-muted-foreground">{r.soort === "hoofdstuk" ? "Geen pagina's." : leeg}</p>}
          </div>
        )}
      </li>
    );
  }

  const zichtbareGroepen = zichtbaar(groepen);

  return (
    <div className="flex flex-col gap-4">
      {modus !== "volgorde" && (
        <ZoekRegel zoek={zoek} zetZoek={setZoek}>
          <Keuzelijst aria-label="Tonen" value={filter} onChange={(e) => setFilter(e.target.value)} className="sm:w-56">
            {filters.map((f) => (
              <option key={f} value={f}>
                {FILTER_NAAM[f]} ({aantal(f)})
              </option>
            ))}
          </Keuzelijst>
        </ZoekRegel>
      )}

      {zichtbareGroepen.length === 0 && <Leeg>{filterAan ? "Niets gevonden." : leeg}</Leeg>}
      {zichtbareGroepen.map((g) => (
        <section key={g.lijst} aria-label={g.titel} className={g.titel && "mt-2 first:mt-0"}>
          {kop(g)}
          {lijst(g, undefined)}
        </section>
      ))}

      {/* Melding en actiebalk blijven onder in beeld, binnen de breedte van de lijst. */}
      <div className={ZWEVEND}>
        {modus === "volgorde" && (
          <div role="region" aria-label="Volgorde wijzigen" className={BALK}>
            <span className="mr-2 min-w-0 flex-1 text-sm">Sleep de rijen of gebruik de pijltjes. Dit geldt meteen.</span>
            <Button type="button" autoFocus onClick={() => wissel("gewoon")}>
              Klaar
            </Button>
          </div>
        )}
        {selecteren && (
          <div role="region" aria-label="Acties voor selectie" className={BALK}>
            <span className="mr-2 font-semibold">{selectie.length} geselecteerd</span>
            <Button type="button" variant="outline" disabled={!selectie.length} onClick={() => naSelectie(verberg(selectie, true))}>
              <EyeOff aria-hidden className="size-5" />
              Verbergen
            </Button>
            <Button type="button" variant="outline" disabled={!selectie.length} onClick={() => naSelectie(verberg(selectie, false))}>
              <Eye aria-hidden className="size-5" />
              Zichtbaar maken
            </Button>
            {handboek && (
              <BevestigKnop
                variant="destructive"
                disabled={!selectie.length || bezig}
                vraag={`${selectie.length} ${selectie.length === 1 ? "onderdeel" : "onderdelen"} verwijderen? Een hoofdstuk neemt zijn pagina's mee. Het verdwijnt voor iedereen.`}
                bevestigLabel="Ja, verwijderen"
                onBevestig={() => void verwijder(selectie, `${selectie.length} verwijderd.`)}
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
            <Button type="button" autoFocus onClick={() => wissel("gewoon")}>
              Klaar
            </Button>
          </div>
        )}
        <ZwevendeMelding melding={melding} sluit={() => setMelding(null)} />
      </div>
    </div>
  );
}
