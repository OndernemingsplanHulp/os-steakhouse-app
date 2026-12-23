"use client";
/**
 * Weeklijst-editor (ontwerp v3, scherm 8): de lijst als leesbare tabel met de normen per dagkaart
 * (ma–zo). Tik een regel aan om hem te bewerken in het paneel ernaast: tekst, per dag de norm en of
 * de regel die dag geldt. Bovenaan de melding voor lege dagkaarten met "Leeg is juist". Alles wordt
 * pas zichtbaar na Publiceren (nieuwe versie); eerder ingevulde lijsten blijven ongewijzigd.
 */
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input } from "@/kern/ui/input";
import { cn } from "@/kern/ui/utils";
import {
  AFDELING_NAAM,
  AFDELINGEN,
  DAGEN,
  DAGNAMEN,
  GROEPTYPES,
  heeftNormen,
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

type Props = { lijstId: string; naam: string; gearchiveerd: boolean; versienummer: number; definitie: Lijst };

const veld = "h-12 w-full rounded-lg border border-input bg-background px-3 text-base";

function DagKnoppen({ dagen, zet, label }: { dagen: boolean[]; zet: (d: boolean[]) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1.5">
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
  const [fout, setFout] = useState<string | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const isDagkaart = l.type === "dagkaart";
  const normen = heeftNormen(l.type);
  const metNorm = (r: { groep?: string }) => heeftNormen(regelType(l, r));

  useEffect(() => {
    if (!gewijzigd) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [gewijzigd]);

  const wijzig = (nieuw: Partial<Lijst>) => {
    setL((oud) => ({ ...oud, ...nieuw }));
    setGewijzigd(true);
    setMelding(null);
  };
  const wijzigRegel = (id: string, nieuw: Partial<Regel>) =>
    wijzig({ regels: l.regels.map((r) => (r.id === id ? { ...r, ...nieuw } : r)) });

  const regel = l.regels.find((r) => r.id === gekozen) ?? null;
  // Verplaatsen gebeurt binnen de groep van de regel.
  const buren = regel ? l.regels.filter((r) => (r.groep ?? "") === (regel.groep ?? "")) : [];
  const index = regel ? buren.indexOf(regel) : -1;
  const verplaats = (stap: number) => {
    const doel = buren[index + stap];
    if (!regel || !doel) return;
    wijzig({ regels: l.regels.map((r) => (r === regel ? doel : r === doel ? regel : r)) });
  };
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

  // Dagen waarop managers een melding zien (dagkaart leeg of normen ontbreken).
  const meldingen = DAGEN.map((_, d) => (l.dagen[d] ? normMelding(l, d) : null));
  const leegOp = meldingen.flatMap((m, d) => (m?.soort === "leeg" ? [d] : []));
  const ontbreektOp = meldingen.flatMap((m, d) => (m?.soort === "ontbreekt" && m.aantal > 0 ? [d] : []));

  // Dagkaart: per groep de dagen zonder enige norm.
  const groepLeeg = (g: Groep, d: number) => {
    const m = meldingen[d];
    return m?.soort === "ontbreekt" && !!m.leegIn?.includes(g.naam);
  };
  const legeGroepen = groepen.filter((g) => DAGEN.some((_, d) => groepLeeg(g, d)));

  const publiceer = () =>
    start(async () => {
      setFout(null);
      const r = await publiceerLijstActie(p.lijstId, { naam, definitieJson: JSON.stringify(l), basisVersie: p.versienummer });
      if (!r.ok) return setFout(r.fout);
      setGewijzigd(false);
      setMelding(`Versie ${r.data.versienummer} gepubliceerd.`);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      {/* Instellingen van de lijst */}
      <section aria-labelledby="instellingen" className="grid gap-4 rounded-2xl bg-card p-5 md:grid-cols-2">
        <h2 id="instellingen" className="sr-only">
          Instellingen
        </h2>
        <div>
          <label htmlFor="naam" className="mb-1.5 block">Naam</label>
          <Input id="naam" value={naam} maxLength={80} onChange={(e) => { setNaam(e.target.value); setGewijzigd(true); }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="afdeling" className="mb-1.5 block">Afdeling</label>
            <select id="afdeling" value={l.afdeling} onChange={(e) => wijzig({ afdeling: e.target.value as Lijst["afdeling"] })} className={veld}>
              {AFDELINGEN.map((a) => <option key={a} value={a}>{AFDELING_NAAM[a]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="moment" className="mb-1.5 block">Moment</label>
            <select id="moment" value={l.moment} onChange={(e) => wijzig({ moment: e.target.value as Lijst["moment"] })} className={veld}>
              {MOMENTEN.map((m) => <option key={m} value={m}>{MOMENT_NAAM[m]}</option>)}
            </select>
          </div>
        </div>
        <div>
          <p className="mb-1.5">Lijst staat op het overzicht op</p>
          <DagKnoppen label="Dagen van de lijst" dagen={l.dagen} zet={(dagen) => wijzig({ dagen })} />
        </div>
        <div className="flex flex-col gap-3">
          {normen && !isDagkaart && (
            <div>
              <label htmlFor="kolom" className="mb-1.5 block">Kop van de normkolom</label>
              <Input id="kolom" value={l.kolom} maxLength={40} placeholder="Bijv. Nodig, Uithalen" onChange={(e) => wijzig({ kolom: e.target.value })} />
            </div>
          )}
          <label className={cn("flex min-h-12 items-center gap-3", isDagkaart && "hidden")}>
            <input type="checkbox" className="size-5 accent-[var(--messing)]" checked={l.voorMorgen} onChange={(e) => wijzig({ voorMorgen: e.target.checked })} />
            Voor morgen (uithalen, bestellen) — met de dagkaart van vandaag
          </label>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="instructie" className="mb-1.5 block">Instructie (optioneel)</label>
          <textarea id="instructie" value={l.instructie} maxLength={4000} onChange={(e) => wijzig({ instructie: e.target.value })} className="min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-base" />
        </div>
        <div className="flex flex-col gap-2 md:col-span-2">
          <p>Groepen (optioneel, bijv. per leverancier)</p>
          {groepen.map((g) => (
            <div key={g.id} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-border p-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input aria-label="Naam van de groep" value={g.naam} maxLength={80} onChange={(e) => wijzigGroep(g.id, { naam: e.target.value })} />
              <Input
                aria-label={`Tekst onder ${g.naam}`}
                placeholder="Tekst eronder, bijv. Mail naar: …"
                value={g.notitie}
                maxLength={500}
                onChange={(e) => wijzigGroep(g.id, { notitie: e.target.value })}
                className="max-sm:order-last max-sm:col-span-2"
              />
              <BevestigKnop
                vraag="Groep weghalen? De regels blijven staan."
                bevestigLabel="Ja, weghalen"
                variant="ghost"
                onBevestig={() =>
                  wijzig({ groepen: groepen.filter((x) => x.id !== g.id), regels: l.regels.map((r) => (r.groep === g.id ? { ...r, groep: undefined } : r)) })
                }
              >
                <Trash2 aria-label={`Groep ${g.naam} weghalen`} className="size-5" />
              </BevestigKnop>
              <div className="order-last col-span-full flex flex-wrap items-center gap-2">
                {isDagkaart && (
                  <select aria-label={`Soort van ${g.naam}`} value={g.type ?? "checklist"} onChange={(e) => wijzigGroep(g.id, { type: e.target.value as Groep["type"] })} className={cn(veld, "w-auto")}>
                    {GROEPTYPES.map((x) => <option key={x} value={x}>{TYPE_NAAM[x]}</option>)}
                  </select>
                )}
                {isDagkaart && metNorm({ groep: g.id }) && (
                  <Input aria-label={`Kop van de normkolom van ${g.naam}`} placeholder="Kop, bijv. Nodig" value={g.kolom ?? ""} maxLength={40} onChange={(e) => wijzigGroep(g.id, { kolom: e.target.value })} className="w-40" />
                )}
                <select aria-label={`Blad van ${g.naam}`} value={g.blad ?? 1} onChange={(e) => wijzigGroep(g.id, { blad: Number(e.target.value) })} className={cn(veld, "w-auto")}>
                  {[1, 2, 3, 4].map((b) => <option key={b} value={b}>Blad {b}</option>)}
                </select>
                <select aria-label={`Kant van ${g.naam}`} value={g.kant ?? "links"} onChange={(e) => wijzigGroep(g.id, { kant: e.target.value as Groep["kant"] })} className={cn(veld, "w-auto")}>
                  <option value="links">Links</option>
                  <option value="rechts">Rechts</option>
                </select>
                <label className="flex min-h-12 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-5 accent-[var(--messing)]" checked={!!g.nummers} onChange={(e) => wijzigGroep(g.id, { nummers: e.target.checked })} />
                  Nummers
                </label>
                {isDagkaart && (
                  <label className="flex min-h-12 items-center gap-2 text-sm">
                    <input type="checkbox" className="size-5 accent-[var(--messing)]" checked={!!g.voorMorgen} onChange={(e) => wijzigGroep(g.id, { voorMorgen: e.target.checked })} />
                    Voor morgen
                  </label>
                )}
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" className="self-start border-dashed text-muted-foreground" disabled={groepen.length >= 12} onClick={nieuweGroep}>
            + Groep toevoegen
          </Button>
        </div>
      </section>

      {normen && leegOp.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-waarschuwing/40 bg-waarschuwing/10 px-4 py-3 text-waarschuwing">
          <p className="min-w-0 flex-1">
            <b>Dagkaart leeg op {leegOp.map((d) => DAGEN[d]).join(", ")}.</b> Vul de normen aan, of bevestig dat leeg juist is.
          </p>
          <Button type="button" variant="outline" onClick={() => wijzig({ leegJuist: l.leegJuist.map((x, d) => x || leegOp.includes(d)) })}>
            Leeg is juist
          </Button>
        </div>
      )}
      {legeGroepen.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-waarschuwing/40 bg-waarschuwing/10 px-4 py-3 text-waarschuwing">
          <p className="min-w-0 flex-1">
            <b>Geen normen bij {legeGroepen.map((g) => `${g.naam} (${DAGEN.filter((_, d) => groepLeeg(g, d)).join(", ")})`).join("; ")}.</b> Vul de normen aan, of bevestig dat leeg juist is.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => wijzig({ groepen: groepen.map((g) => ({ ...g, leegJuist: DAGEN.map((_, d) => !!g.leegJuist?.[d] || groepLeeg(g, d)) })) })}
          >
            Leeg is juist
          </Button>
        </div>
      )}
      {normen && ontbreektOp.length > 0 && (
        <p className="rounded-xl border border-waarschuwing/40 bg-waarschuwing/10 px-4 py-3 text-waarschuwing">
          Normen ontbreken op {ontbreektOp.map((d) => DAGEN[d]).join(", ")}. Een lege norm is nooit nul; vul hem aan.
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* De weeklijst */}
        <section aria-labelledby="regels" className="flex flex-col gap-2">
          <h2 id="regels" className="sr-only">Regels</h2>
          <div className="overflow-x-auto rounded-2xl bg-card p-2">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs tracking-wider text-muted-foreground uppercase">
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
                      <tr
                        key={r.id}
                        onClick={() => setGekozen(r.id)}
                        className={cn("cursor-pointer border-t border-border hover:bg-secondary", r.id === gekozen ? "bg-secondary" : "bg-card")}
                      >
                        {/* Naam blijft staan als de dagen zijwaarts schuiven. */}
                        <td className="sticky left-0 min-w-32 bg-inherit p-2">
                          <button type="button" className="min-h-10 text-left text-[15px] font-medium" aria-pressed={r.id === gekozen} onClick={() => setGekozen(r.id)}>
                            {r.tekst}
                          </button>
                        </td>
                        {DAGEN.map((d, i) => (
                          <td key={d} className={cn("p-2", metNorm(r) && "min-w-20", !l.dagen[i] && "opacity-40")}>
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
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <Button type="button" variant="outline" className="border-dashed text-muted-foreground" onClick={nieuweRegel}>
            + Regel toevoegen
          </Button>
          <p className="text-sm text-muted-foreground">
            {normen ? "Kolom = dagkaart (de dag waarop je de lijst invult). " : ""}Tik een regel aan om hem te bewerken.
          </p>
        </section>

        {/* Regel bewerken: naast de tabel, of op een staande tablet onderin beeld (boven de publiceerbalk). */}
        <aside aria-label="Regel bewerken" className="rounded-2xl bg-card p-5 max-lg:sticky max-lg:bottom-20 max-lg:z-10 max-lg:max-h-[45dvh] max-lg:overflow-y-auto max-lg:border max-lg:border-border max-lg:shadow-2xl lg:sticky lg:top-20 lg:max-h-[calc(100dvh-10.5rem)] lg:overflow-y-auto">
          {!regel ? (
            <p className="text-muted-foreground">Kies een regel in de tabel om hem te bewerken.</p>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <label htmlFor="regel-tekst" className="mb-1.5 block">{metNorm(regel) ? "Product" : "Tekst"}</label>
                <textarea
                  id="regel-tekst"
                  value={regel.tekst}
                  maxLength={500}
                  onChange={(e) => wijzigRegel(regel.id, { tekst: e.target.value })}
                  className="min-h-16 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-base"
                />
              </div>
              {groepen.length > 0 && (
                <div>
                  <label htmlFor="regel-groep" className="mb-1.5 block">Groep</label>
                  <select id="regel-groep" value={regel.groep ?? ""} onChange={(e) => wijzigRegel(regel.id, { groep: e.target.value || undefined })} className={veld}>
                    <option value="">Zonder groep</option>
                    {groepen.map((g) => <option key={g.id} value={g.id}>{g.naam}</option>)}
                  </select>
                </div>
              )}
              <div>
                <p className="mb-1.5">{metNorm(regel) ? `${l.kolom || "Norm"} per dagkaart` : "Op de lijst op"}</p>
                {metNorm(regel) ? (
                  <div className="grid gap-2 sm:max-lg:grid-cols-2 sm:max-lg:gap-x-6">
                    {DAGEN.map((d, i) => (
                      <div key={d} className="grid grid-cols-[2.5rem_1fr_3rem] items-center gap-2">
                        <span className="text-muted-foreground">{d}</span>
                        <input
                          aria-label={`${l.kolom || "Norm"} ${DAGNAMEN[i]}`}
                          value={regel.normen[i]}
                          maxLength={200}
                          disabled={!regel.dagen[i]}
                          placeholder={regel.dagen[i] ? "leeg" : "niet op deze dag"}
                          onChange={(e) => wijzigRegel(regel.id, { normen: regel.normen.map((x, j) => (j === i ? e.target.value : x)) })}
                          className={cn(veld, "disabled:opacity-40")}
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
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="icon" aria-label="Regel omhoog" disabled={index === 0} onClick={() => verplaats(-1)}>
                  <ArrowUp aria-hidden className="size-5" />
                </Button>
                <Button type="button" variant="outline" size="icon" aria-label="Regel omlaag" disabled={index === buren.length - 1} onClick={() => verplaats(1)}>
                  <ArrowDown aria-hidden className="size-5" />
                </Button>
                <span className="flex-1" />
                <BevestigKnop
                  vraag="Regel verwijderen?"
                  bevestigLabel="Ja, verwijderen"
                  variant="ghost"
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
          )}
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-12 sm:px-12">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground" aria-live="polite">
          {fout ? <span role="alert" className="text-destructive">{fout}</span> : melding ?? (gewijzigd ? "Niet gepubliceerde wijzigingen" : "Geen wijzigingen")}
        </p>
        {p.gearchiveerd && (
          <BevestigKnop
            vraag="Lijst terugzetten?"
            bevestigLabel="Ja, terugzetten"
            variant="ghost"
            disabled={bezig}
            onBevestig={() =>
              start(async () => {
                const r = await terugUitArchiefLijstActie(p.lijstId);
                if (!r.ok) return setFout(r.fout);
                router.refresh();
              })
            }
          >
            Terugzetten
          </BevestigKnop>
        )}
        <Button type="button" disabled={!klaar || bezig || !gewijzigd} onClick={publiceer}>
          Publiceren
        </Button>
      </div>
    </div>
  );
}
