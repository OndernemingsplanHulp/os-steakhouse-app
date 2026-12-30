"use client";
/**
 * Weeklijst-editor (beheer-voorstel-2): de instellingen als één regel, daaronder de lijst als tabel
 * met de aantallen per dagkaart (ma–zo). Tik een regel aan om hem te bewerken: naast de tabel, of
 * onder de regel zelf als daar geen ruimte voor is. Alles wordt pas zichtbaar na Publiceren (nieuwe
 * versie); eerder ingevulde lijsten blijven ongewijzigd.
 */
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { ArrowUpDown, Trash2, X } from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input, Keuzelijst, Tekstvak, Vinkje } from "@/kern/ui/input";
import { Melding } from "@/kern/ui/melding";
import { ToevoegKnop } from "@/kern/ui/toevoeg-knop";
import { cn } from "@/kern/ui/utils";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import {
  AFDELING_NAAM,
  AFDELINGEN,
  DAGEN,
  DAGNAMEN,
  GROEPTYPES,
  heeftNormen,
  lijstSchema,
  MOMENT_NAAM,
  MOMENTEN,
  normMelding,
  perGroep,
  regelType,
  TYPE_NAAM,
  type Groep,
  type Lijst,
  type Regel,
} from "@/modules/registraties/taken";
import { terugUitArchiefLijstActie, publiceerLijstActie } from "@/app/(app)/taken/acties";
import { Publiceerbalk, PubliceerKnop } from "../../publiceerbalk";
import { herschik, VolgordeLijst } from "./volgorde-lijst";

type Props = { lijstId: string; naam: string; gearchiveerd: boolean; versienummer: number; definitie: Lijst };

/** Vanaf deze breedte (px) past het bewerkvak naast de tabel. */
const NAAST = 896;

function dagenTekst(dagen: boolean[]) {
  if (dagen.every(Boolean)) return "Elke dag";
  return DAGEN.filter((_, i) => dagen[i]).join(", ") || "Geen dagen";
}

function DagKnoppen({ dagen, zet, label }: { dagen: boolean[]; zet: (d: boolean[]) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {DAGEN.map((d, i) => (
        <button
          key={d}
          type="button"
          aria-pressed={dagen[i]}
          aria-label={DAGNAMEN[i]}
          onClick={() => zet(dagen.map((x, j) => (j === i ? !x : x)))}
          className={cn(
            "h-12 min-w-0 max-w-12 flex-1 rounded-lg border text-sm",
            dagen[i] ? "border-messing bg-messing/15 font-semibold text-foreground" : "border-border text-muted-foreground",
          )}
        >
          {d}
        </button>
      ))}
    </div>
  );
}

export function WeeklijstEditor(p: Props) {
  const router = useRouter();
  const klaar = useGehydrateerd();
  const [naam, setNaam] = useState(p.naam);
  const [l, setL] = useState<Lijst>(p.definitie);
  const [gekozen, setGekozen] = useState<string | null>(null);
  const [gewijzigd, setGewijzigd] = useState(false);
  const [instellingen, setInstellingen] = useState(false);
  const [volgorde, setVolgorde] = useState(false);
  // Alleen eigen publicaties schuiven de basis op; die van een ander geeft een melding.
  const [basisVersie, setBasisVersie] = useState(p.versienummer);
  /** `veld`: id van het invulveld dat aandacht nodig heeft. */
  const [fout, setFout] = useState<{ tekst: string; veld?: string } | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const isDagkaart = l.type === "dagkaart";
  const normen = heeftNormen(l.type);
  const metNorm = (r: { groep?: string }) => heeftNormen(regelType(l, r));

  const vlak = useRef<HTMLDivElement>(null);
  const [breed, setBreed] = useState(false);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setBreed(e!.contentRect.width >= NAAST));
    o.observe(vlak.current!);
    return () => o.disconnect();
  }, []);
  // Het geopende vak onder een regel in beeld houden (een ander vak kan erboven zijn dichtgegaan).
  const inTabel = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    inTabel.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [gekozen, breed]);
  useEffect(() => {
    if (fout?.veld) document.getElementById(fout.veld)?.focus();
  }, [fout]);

  useVerlaatWaarschuwing(gewijzigd);

  const wijzig = (nieuw: Partial<Lijst>) => {
    setL((oud) => ({ ...oud, ...nieuw }));
    setGewijzigd(true);
    setMelding(null);
    setFout(null);
  };
  const wijzigRegel = (id: string, nieuw: Partial<Regel>) =>
    wijzig({ regels: l.regels.map((r) => (r.id === id ? { ...r, ...nieuw } : r)) });

  const regel = l.regels.find((r) => r.id === gekozen) ?? null;
  const groepen = l.groepen ?? [];
  const wijzigGroep = (id: string, nieuw: Partial<Groep>) => wijzig({ groepen: groepen.map((g) => (g.id === id ? { ...g, ...nieuw } : g)) });
  const nieuweGroep = () => {
    const n = Math.max(0, ...groepen.map((g) => Number(/^G(\d+)$/.exec(g.id)?.[1] ?? 0))) + 1;
    wijzig({ groepen: [...groepen, { id: `G${n}`, naam: "Nieuwe groep", notitie: "" }] });
  };
  const nieuweRegel = () => {
    const nummers = l.regels.map((r) => Number(/^R(\d+)$/.exec(r.id)?.[1] ?? 0));
    const id = `R${String(Math.max(0, ...nummers) + 1).padStart(3, "0")}`;
    wijzig({ regels: [...l.regels, { id, tekst: "Nieuwe regel", normen: ["", "", "", "", "", "", ""], dagen: [...l.dagen], bron: [], groep: regel?.groep ?? groepen.at(-1)?.id }] });
    setGekozen(id);
  };

  const kolom = (isDagkaart ? groepen.find((g) => g.id === regel?.groep)?.kolom : l.kolom) || "Aantal";
  const sluit = () => {
    document.getElementById(`regel-${gekozen}`)?.focus();
    setGekozen(null);
  };
  const paneel = regel && (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-semibold">{metNorm(regel) ? "Product" : "Regel"} wijzigen</h3>
        <Button type="button" variant="ghost" size="icon" aria-label="Sluiten" onClick={sluit}>
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      <div>
        <label htmlFor="regel-tekst" className="mb-2 block">{metNorm(regel) ? "Product" : "Tekst"}</label>
        <Tekstvak
          id="regel-tekst"
          aria-invalid={!regel.tekst.trim() || undefined}
          value={regel.tekst}
          maxLength={500}
          onChange={(e) => wijzigRegel(regel.id, { tekst: e.target.value })}
        />
      </div>
      {groepen.length > 0 && (
        <div>
          <label htmlFor="regel-groep" className="mb-2 block">Groep</label>
          <Keuzelijst id="regel-groep" value={regel.groep ?? ""} onChange={(e) => wijzigRegel(regel.id, { groep: e.target.value || undefined })}>
            <option value="">Zonder groep</option>
            {groepen.map((g) => <option key={g.id} value={g.id}>{g.naam}</option>)}
          </Keuzelijst>
        </div>
      )}
      <div>
        <p className="mb-2">{metNorm(regel) ? `${kolom} per dagkaart` : "Op de lijst op"}</p>
        {metNorm(regel) ? (
          <div className="grid gap-2 @xl:grid-cols-2 @xl:gap-x-6">
            {DAGEN.map((d, i) => (
              <div key={d} className="grid grid-cols-[2.5rem_1fr_3rem] items-center gap-2">
                <span className="text-muted-foreground">{d}</span>
                <Input
                  aria-label={`${kolom} ${DAGNAMEN[i]}`}
                  value={regel.normen[i]}
                  maxLength={200}
                  disabled={!regel.dagen[i]}
                  placeholder={regel.dagen[i] ? "leeg" : "niet op deze dag"}
                  onChange={(e) => wijzigRegel(regel.id, { normen: regel.normen.map((x, j) => (j === i ? e.target.value : x)) })}
                />
                <button
                  type="button"
                  aria-pressed={regel.dagen[i]}
                  aria-label={`${regel.tekst} op ${DAGNAMEN[i]}`}
                  onClick={() => wijzigRegel(regel.id, { dagen: regel.dagen.map((x, j) => (j === i ? !x : x)) })}
                  className={cn("h-12 rounded-lg border border-border text-sm", regel.dagen[i] ? "text-succes" : "text-muted-foreground")}
                >
                  {regel.dagen[i] ? "aan" : "uit"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <DagKnoppen label="Dagen van deze regel" dagen={regel.dagen} zet={(dagen) => wijzigRegel(regel.id, { dagen })} />
        )}
      </div>
      {metNorm(regel) && (
        <Button
          type="button"
          variant="outline"
          disabled={!regel.normen.find((x, i) => x && regel.dagen[i])}
          onClick={() => {
            const eerste = regel.normen.find((x, i) => x && regel.dagen[i]) ?? "";
            wijzigRegel(regel.id, { normen: regel.normen.map((x, i) => (regel.dagen[i] ? eerste : x)) });
          }}
          className="h-auto min-h-12 py-2 whitespace-normal"
        >
          Eerste ingevulde waarde op alle actieve dagen
        </Button>
      )}
      <div className="flex justify-end">
        <BevestigKnop
          vraag="Regel verwijderen?"
          bevestigLabel="Ja, verwijderen"
          variant="destructive"
          disabled={l.regels.length === 1}
          onBevestig={() => {
            wijzig({ regels: l.regels.filter((r) => r.id !== regel.id) });
            setGekozen(null);
          }}
        >
          <Trash2 aria-hidden className="size-5" /> Verwijderen
        </BevestigKnop>
      </div>
    </div>
  );

  // Dagen waarop managers een melding zien (dagkaart leeg of aantallen ontbreken).
  const meldingen = DAGEN.map((_, d) => (l.dagen[d] ? normMelding(l, d) : null));
  const leegOp = meldingen.flatMap((m, d) => (m?.soort === "leeg" ? [d] : []));
  const ontbreektOp = meldingen.flatMap((m, d) => (m?.soort === "ontbreekt" && m.aantal > 0 ? [d] : []));

  // Dagkaart: per groep de dagen zonder enige norm.
  const groepLeeg = (g: Groep, d: number) => {
    const m = meldingen[d];
    return m?.soort === "ontbreekt" && !!m.leegIn?.includes(g.naam);
  };
  const legeGroepen = groepen.filter((g) => DAGEN.some((_, d) => groepLeeg(g, d)));

  /** Wat niet compleet is zelf openen; de server controleert daarna alles nog eens. */
  const controleer = () => {
    const mis = lijstSchema.safeParse(l).error?.issues[0];
    const [soort, i] = mis?.path ?? [];
    if (!naam.trim() || soort === "groepen") {
      setInstellingen(true);
      setFout(naam.trim() ? { tekst: mis!.message, veld: `groep-${groepen[Number(i)]?.id}` } : { tekst: "Geef de takenlijst een naam.", veld: "naam" });
      return false;
    }
    if (mis && soort === "regels") setGekozen(l.regels[Number(i)]?.id ?? null);
    setFout(mis ? { tekst: mis.message, veld: "regel-tekst" } : null);
    return !mis;
  };
  const publiceer = () =>
    start(async () => {
      if (!controleer()) return;
      const r = await publiceerLijstActie(p.lijstId, { naam, definitieJson: JSON.stringify(l), basisVersie });
      if (!r.ok) return setFout({ tekst: r.fout });
      setBasisVersie(r.data.versienummer);
      setGewijzigd(false);
      setMelding(`Versie ${r.data.versienummer} gepubliceerd.`);
      router.refresh();
    });

  return (
    <div ref={vlak} className="flex flex-col gap-4">
      {/* Instellingen van de lijst */}
      <section aria-label="Instellingen" className="@container rounded-2xl bg-card p-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p>
            {[AFDELING_NAAM[l.afdeling], MOMENT_NAAM[l.moment], dagenTekst(l.dagen), l.voorMorgen && !isDagkaart && "Voor morgen", groepen.length > 0 && `${groepen.length} ${groepen.length === 1 ? "groep" : "groepen"}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {!volgorde && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" aria-expanded={instellingen} aria-controls="instellingen" onClick={() => setInstellingen(!instellingen)}>
                {instellingen ? "Instellingen sluiten" : "Instellingen wijzigen"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setVolgorde(true)}>
                <ArrowUpDown aria-hidden /> Volgorde wijzigen
              </Button>
            </div>
          )}
        </div>
        <div id="instellingen" hidden={!instellingen || volgorde}>
          <div className="grid gap-4 pt-4 pb-2 @2xl:grid-cols-2">
            <div>
              <label htmlFor="naam" className="mb-2 block">Naam</label>
              <Input id="naam" value={naam} maxLength={80} onChange={(e) => { setNaam(e.target.value); wijzig({}); }} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="afdeling" className="mb-2 block">Afdeling</label>
                <Keuzelijst id="afdeling" value={l.afdeling} onChange={(e) => wijzig({ afdeling: e.target.value as Lijst["afdeling"] })}>
                  {AFDELINGEN.map((a) => <option key={a} value={a}>{AFDELING_NAAM[a]}</option>)}
                </Keuzelijst>
              </div>
              <div>
                <label htmlFor="moment" className="mb-2 block">Moment</label>
                <Keuzelijst id="moment" value={l.moment} onChange={(e) => wijzig({ moment: e.target.value as Lijst["moment"] })}>
                  {MOMENTEN.map((m) => <option key={m} value={m}>{MOMENT_NAAM[m]}</option>)}
                </Keuzelijst>
              </div>
            </div>
            <div>
              <p className="mb-2">Takenlijst staat op het overzicht op</p>
              <DagKnoppen label="Dagen van de takenlijst" dagen={l.dagen} zet={(dagen) => wijzig({ dagen })} />
            </div>
            {!isDagkaart && (
              <div className="flex flex-col gap-3">
                {normen && (
                  <div>
                    <label htmlFor="kolom" className="mb-2 block">Kop boven de aantallen</label>
                    <Input id="kolom" value={l.kolom} maxLength={40} placeholder="Bijv. Nodig, Uithalen" onChange={(e) => wijzig({ kolom: e.target.value })} />
                  </div>
                )}
                <label className="flex min-h-12 items-center gap-3">
                  <Vinkje checked={l.voorMorgen} onChange={(e) => wijzig({ voorMorgen: e.target.checked })} />
                  Voor morgen (uithalen, bestellen) — met de dagkaart van vandaag
                </label>
              </div>
            )}
            <div className="@2xl:col-span-2">
              <label htmlFor="instructie" className="mb-2 block">Instructie (optioneel)</label>
              <Tekstvak id="instructie" value={l.instructie} maxLength={4000} onChange={(e) => wijzig({ instructie: e.target.value })} />
            </div>
            <div className="flex flex-col gap-2 @2xl:col-span-2">
              <p>Groepen (optioneel, bijv. per leverancier)</p>
              {groepen.map((g) => (
                <div key={g.id} className="flex flex-col gap-2 rounded-xl border border-border p-3">
                  <div className="grid gap-2 @2xl:grid-cols-2">
                    <Input id={`groep-${g.id}`} aria-label="Naam van de groep" aria-invalid={!g.naam.trim() || undefined} value={g.naam} maxLength={80} onChange={(e) => wijzigGroep(g.id, { naam: e.target.value })} />
                    <Input
                      aria-label={`Tekst onder ${g.naam}`}
                      placeholder="Tekst eronder, bijv. Mail naar: …"
                      value={g.notitie}
                      maxLength={500}
                      onChange={(e) => wijzigGroep(g.id, { notitie: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    {isDagkaart && (
                      <Keuzelijst aria-label={`Soort van ${g.naam}`} value={g.type ?? "checklist"} onChange={(e) => wijzigGroep(g.id, { type: e.target.value as Groep["type"] })} className="w-auto">
                        {GROEPTYPES.map((x) => <option key={x} value={x}>{TYPE_NAAM[x]}</option>)}
                      </Keuzelijst>
                    )}
                    {isDagkaart && metNorm({ groep: g.id }) && (
                      <Input aria-label={`Kop boven de aantallen van ${g.naam}`} placeholder="Kop, bijv. Nodig" value={g.kolom ?? ""} maxLength={40} onChange={(e) => wijzigGroep(g.id, { kolom: e.target.value })} className="w-40" />
                    )}
                    <Keuzelijst aria-label={`Blad van ${g.naam}`} value={g.blad ?? 1} onChange={(e) => wijzigGroep(g.id, { blad: Number(e.target.value) })} className="w-auto">
                      {[1, 2, 3, 4].map((b) => <option key={b} value={b}>Blad {b}</option>)}
                    </Keuzelijst>
                    <Keuzelijst aria-label={`Kant van ${g.naam}`} value={g.kant ?? "links"} onChange={(e) => wijzigGroep(g.id, { kant: e.target.value as Groep["kant"] })} className="w-auto">
                      <option value="links">Links</option>
                      <option value="rechts">Rechts</option>
                    </Keuzelijst>
                    <label className="flex min-h-12 items-center gap-2 text-sm">
                      <Vinkje checked={!!g.nummers} onChange={(e) => wijzigGroep(g.id, { nummers: e.target.checked })} />
                      Nummers
                    </label>
                    {isDagkaart && (
                      <label className="flex min-h-12 items-center gap-2 text-sm">
                        <Vinkje checked={!!g.voorMorgen} onChange={(e) => wijzigGroep(g.id, { voorMorgen: e.target.checked })} />
                        Voor morgen
                      </label>
                    )}
                    <span className="ml-auto">
                      <BevestigKnop
                        vraag="Groep verwijderen? De regels blijven staan."
                        bevestigLabel="Ja, verwijderen"
                        variant="destructive"
                        size="icon"
                        label={`Groep ${g.naam} verwijderen`}
                        onBevestig={() =>
                          wijzig({ groepen: groepen.filter((x) => x.id !== g.id), regels: l.regels.map((r) => (r.groep === g.id ? { ...r, groep: undefined } : r)) })
                        }
                      >
                        <Trash2 aria-hidden className="size-5" />
                      </BevestigKnop>
                    </span>
                  </div>
                </div>
              ))}
              <ToevoegKnop className="self-start" disabled={groepen.length >= 12} onClick={nieuweGroep}>
                Groep toevoegen
              </ToevoegKnop>
            </div>
          </div>
        </div>
      </section>

      {volgorde ? (
        <VolgordeLijst
          blokken={[
            {
              id: "groepen",
              titel: "Groepen",
              delen: groepen,
              bewaar: (ids) => wijzig({ groepen: herschik(groepen, (g) => g.id, ids) }),
            },
            // Een regel blijft binnen zijn groep.
            ...perGroep(l, l.regels).map((g) => ({
              id: `groep-${g.id}`,
              titel: g.naam || (groepen.length ? "Zonder groep" : "Regels"),
              delen: g.regels.map((r) => ({ id: r.id, naam: r.tekst })),
              bewaar: (ids: string[]) => wijzig({ regels: herschik(l.regels, (r) => r.id, ids) }),
            })),
          ]}
        />
      ) : (
        <>
          {normen && leegOp.length > 0 && (
            <Melding soort="waarschuwing">
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1">
                  <b>Dagkaart leeg op {leegOp.map((d) => DAGEN[d]).join(", ")}.</b> Vul de aantallen aan, of bevestig dat leeg juist is.
                </p>
                <Button type="button" variant="outline" onClick={() => wijzig({ leegJuist: l.leegJuist.map((x, d) => x || leegOp.includes(d)) })}>
                  Leeg is juist
                </Button>
              </div>
            </Melding>
          )}
          {legeGroepen.length > 0 && (
            <Melding soort="waarschuwing">
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1">
                  <b>Geen aantallen bij {legeGroepen.map((g) => `${g.naam} (${DAGEN.filter((_, d) => groepLeeg(g, d)).join(", ")})`).join("; ")}.</b> Vul de aantallen aan, of bevestig dat leeg juist is.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => wijzig({ groepen: groepen.map((g) => ({ ...g, leegJuist: DAGEN.map((_, d) => !!g.leegJuist?.[d] || groepLeeg(g, d)) })) })}
                >
                  Leeg is juist
                </Button>
              </div>
            </Melding>
          )}
          {normen && ontbreektOp.length > 0 && (
            <Melding soort="waarschuwing">
              Aantallen ontbreken op {ontbreektOp.map((d) => DAGEN[d]).join(", ")}. Een leeg aantal is nooit nul; vul het aan.
            </Melding>
          )}

          <div className={cn("grid grid-cols-[minmax(0,1fr)] items-start gap-4", breed && paneel && "grid-cols-[minmax(0,1fr)_320px]")}>
            {/* De weeklijst */}
            <section aria-labelledby="regels" className="flex flex-col gap-2">
              <h2 id="regels" className="sr-only">Regels</h2>
              <div className="@container overflow-x-auto rounded-2xl bg-card p-2">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="p-2 font-medium">{normen ? "Product" : "Regel"}</th>
                      {DAGEN.map((d, i) => (
                        <th key={d} className={cn("p-2 font-medium", !l.dagen[i] && "opacity-40")}>{d}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {perGroep(l, l.regels).map((g) => (
                      <Fragment key={g.id}>
                        {g.naam && (
                          <tr className="border-t border-border">
                            <th colSpan={8} scope="rowgroup" className="p-2 pt-4 text-left text-sm font-semibold text-messing">{g.naam}</th>
                          </tr>
                        )}
                        {g.regels.map((r) => (
                          <Fragment key={r.id}>
                            <tr
                              onClick={() => setGekozen(r.id === gekozen ? null : r.id)}
                              className={cn("cursor-pointer border-t border-border hover:bg-secondary", r.id === gekozen ? "bg-secondary" : "bg-card")}
                            >
                              {/* Naam blijft staan als de dagen zijwaarts schuiven. */}
                              <td className="sticky left-0 min-w-32 bg-inherit p-2">
                                <button type="button" id={`regel-${r.id}`} className="min-h-12 text-left text-sm font-medium" aria-expanded={r.id === gekozen}>
                                  {r.tekst}
                                </button>
                              </td>
                              {DAGEN.map((d, i) => (
                                <td key={d} className={cn("p-2", metNorm(r) && "min-w-14", !l.dagen[i] && "opacity-40")}>
                                  {!r.dagen[i] ? (
                                    <span className="text-muted-foreground/50" title="Niet op deze dag">–</span>
                                  ) : metNorm(r) ? (
                                    r.normen[i] || <span className="text-waarschuwing">leeg</span>
                                  ) : (
                                    <span className="text-succes" title="Op deze dag">●</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                            {!breed && r.id === gekozen && (
                              <tr ref={inTabel} className="scroll-mt-[calc(var(--balk)+5rem)] scroll-mb-24">
                                <td colSpan={8} className="p-0">
                                  {/* Zo breed als het zichtbare deel, ook als de tabel zijwaarts schuift. */}
                                  <div role="group" aria-label="Regel wijzigen" className="@container sticky left-2 w-[100cqw] rounded-b-xl border border-t-0 border-input p-4">
                                    {paneel}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <ToevoegKnop className="self-start" onClick={nieuweRegel}>
                Regel toevoegen
              </ToevoegKnop>
              <p className="text-sm text-muted-foreground">
                {normen ? "Kolom = dagkaart (de dag waarop je de takenlijst invult). " : ""}Tik een regel aan om hem te wijzigen.
              </p>
            </section>

            {breed && paneel && (
              <aside aria-label="Regel wijzigen" className="@container sticky top-[calc(var(--balk)+1rem)] max-h-[calc(100dvh-var(--balk)-7.5rem)] overflow-y-auto rounded-2xl bg-card p-6">
                {paneel}
              </aside>
            )}
          </div>
        </>
      )}

      <Publiceerbalk fout={fout?.tekst} melding={melding} gewijzigd={gewijzigd} uitleg={volgorde && "Sleep aan de greep of gebruik de pijltjes."}>
        {volgorde && (
          <Button type="button" autoFocus onClick={() => setVolgorde(false)}>
            Klaar
          </Button>
        )}
        {!volgorde && p.gearchiveerd && (
          <BevestigKnop
            vraag="Takenlijst terugzetten?"
            bevestigLabel="Ja, terugzetten"
            variant="ghost"
            disabled={bezig}
            onBevestig={() =>
              start(async () => {
                const r = await terugUitArchiefLijstActie(p.lijstId);
                if (!r.ok) return setFout({ tekst: r.fout });
                router.refresh();
              })
            }
          >
            {bezig ? "Bezig…" : "Terugzetten"}
          </BevestigKnop>
        )}
        {!volgorde && gewijzigd && <PubliceerKnop controleer={controleer} publiceer={publiceer} bezig={bezig} uit={!klaar} />}
      </Publiceerbalk>
    </div>
  );
}
