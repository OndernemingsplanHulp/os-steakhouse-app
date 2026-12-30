"use client";
/**
 * Invoervelden van een registratieformulier (tablet-first: alles ≥ 48 px, weinig typen).
 * Wordt gebruikt bij invullen, corrigeren en als voorbeeld in het beheer.
 */
import { useId, useState, type ReactNode } from "react";
import { Info, Minus, Plus, X } from "lucide-react";
import { Input, Tekstvak } from "@/kern/ui/input";
import { Melding } from "@/kern/ui/melding";
import { Schakelaar } from "@/kern/ui/schakelaar";
import { ToevoegKnop } from "@/kern/ui/toevoeg-knop";
import { cn } from "@/kern/ui/utils";
import {
  bedragTekst,
  coupureNaam,
  euro,
  leesBedrag,
  leesBestuurder,
  type Bestuurder,
  type Definitie,
  type Veld,
  type Waarde,
  type Waarden,
} from "@/modules/registraties/definitie";
import { tellingTotaal } from "@/modules/registraties/rekenen";
import { HIER } from "../navigatie";
import { LijstInvoer } from "./lijst-invoer";

type Aantal = { naam: string; aantal: number };
type Notitie = { soort: string; tekst: string };

export type VeldenProps = {
  definitie: Definitie;
  waarden: Waarden;
  zet: (sleutel: string, w: Waarde | undefined) => void;
  uitkomsten: Record<string, number>;
  meldingen: Record<string, string>;
  namen: string[];
};

/** Alle secties als kaarten; met genoeg ruimte staan "halve" secties naast elkaar. */
export function FormulierVelden(p: VeldenProps) {
  return (
    <div className="@container">
    <div className="grid gap-4 @2xl:grid-cols-2">
      {p.definitie.secties.map((s) => (
        <section
          key={s.sleutel}
          aria-labelledby={`sectie-${s.sleutel}`}
          className={cn("flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6", s.breedte === "vol" && "@2xl:col-span-2")}
        >
          <h2 id={`sectie-${s.sleutel}`} className="text-xl font-semibold">
            {s.titel}
          </h2>
          {s.velden.map((v) => (
            <VeldInvoer key={v.sleutel} veld={v} {...p} />
          ))}
        </section>
      ))}
    </div>
    </div>
  );
}

function VeldInvoer({ veld: v, waarden, zet, uitkomsten, meldingen, namen }: VeldenProps & { veld: Veld }) {
  const id = useId();
  const w = waarden[v.sleutel];
  const set = (x: Waarde | undefined) => zet(v.sleutel, x);
  const verplicht = "verplicht" in v && v.verplicht;
  const kop = (
    <Kop htmlFor={id} label={v.label} hint={v.hint} verplicht={verplicht} />
  );

  switch (v.type) {
    case "tekst":
      return (
        <div>
          {kop}
          <Input id={id} value={(w as string) ?? ""} onChange={(e) => set(e.target.value)} maxLength={300} autoComplete="off" />
        </div>
      );
    case "langeTekst":
      return (
        <div>
          {kop}
          <Tekstvak id={id} value={(w as string) ?? ""} onChange={(e) => set(e.target.value)} maxLength={10000} />
        </div>
      );
    case "getal":
      return (
        <div>
          {kop}
          <Input
            id={id}
            className="max-w-48 text-right"
            inputMode="decimal"
            value={w === null || w === undefined ? "" : String(w).replace(".", ",")}
            onChange={(e) => {
              const t = e.target.value.replace(",", ".");
              set(t === "" ? null : Number.isFinite(Number(t)) ? Number(t) : (w as number | null));
            }}
          />
        </div>
      );
    case "bedrag":
      return (
        <Regel kop={kop}>
          <BedragInvoer id={id} waarde={w as number | null | undefined} zet={set} label={v.label} />
        </Regel>
      );
    case "jaNee":
      return (
        <label className="-ml-2 flex min-h-12 cursor-pointer items-center gap-1">
          <Schakelaar aan={w === true} zet={set} label={v.label} />
          {v.label}
        </label>
      );
    case "namen": {
      const lijst = (w as string[]) ?? [];
      return (
        <div>
          {kop}
          <LijstInvoer
            id={id}
            label={verplicht ? `${v.label} (verplicht)` : v.label}
            wat="Naam"
            items={lijst}
            max={100}
            voegToe={(n) => set([...lijst, n])}
            verwijder={(i) => set(lijst.filter((_, j) => j !== i))}
            suggesties={namen}
          />
        </div>
      );
    }
    case "voertuigen": {
      const per = (w as Record<string, Bestuurder[]>) ?? {};
      return (
        <div>
          <p className="mb-2 text-sm text-muted-foreground">{v.label}</p>
          {v.voertuigen.length === 0 ? (
            <p className="text-muted-foreground">
              Er zijn nog geen voertuigen ingesteld. Een manager of beheerder kan ze toevoegen via Beheer.
            </p>
          ) : (
            <ul className="flex flex-col">
              {v.voertuigen.map((auto) => (
                <li key={auto} className="border-t border-border py-3 first:border-t-0">
                  <p className="mb-2 font-semibold wrap-anywhere">{auto}</p>
                  <BestuurdersInvoer
                    id={`${id}-${auto}`}
                    auto={auto}
                    waarde={per[auto] ?? []}
                    zet={(b) => {
                      const nieuw = { ...per, [auto]: b };
                      if (b.length === 0) delete nieuw[auto];
                      set(nieuw);
                    }}
                    namen={namen}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    case "aantallen":
      return <AantallenInvoer veld={v} waarde={(w as Aantal[]) ?? []} zet={set} />;
    case "notities":
      return <NotitiesInvoer veld={v} waarde={(w as Notitie[]) ?? []} zet={set} />;
    case "kastelling": {
      const t = (w as Record<string, number>) ?? {};
      return (
        <table className="w-full border-collapse tabular-nums">
          <caption className="sr-only">{v.label}</caption>
          <thead>
            <tr className="text-left text-sm text-muted-foreground">
              <th className="pb-2 font-medium">{v.label}</th>
              <th className="pb-2 text-right font-medium">Aantal</th>
              <th className="pb-2 text-right font-medium">Bedrag</th>
            </tr>
          </thead>
          <tbody>
            {v.coupures.map((c) => {
              const n = t[String(c)] ?? 0;
              const naam = coupureNaam(c);
              return (
                <tr key={c} className="border-t border-border">
                  <th scope="row" className="py-1 text-left font-semibold">
                    {naam}
                  </th>
                  <td className="py-1 text-right">
                    <Input
                      aria-label={`Aantal ${naam}`}
                      inputMode="numeric"
                      className="ml-auto w-24 text-right"
                      value={n ? String(n) : ""}
                      onChange={(e) => {
                        const x = e.target.value.replace(/\D/g, "").slice(0, 6);
                        const nieuw = { ...t };
                        if (x === "" || Number(x) === 0) delete nieuw[String(c)];
                        else nieuw[String(c)] = Number(x);
                        set(nieuw);
                      }}
                    />
                  </td>
                  <td className="py-1 pl-3 text-right text-muted-foreground">{euro(c * n)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-input">
              <th scope="row" colSpan={2} className="pt-3 text-left">
                Totaal
              </th>
              <td className="pt-3 text-right font-bold">{euro(tellingTotaal(t))}</td>
            </tr>
          </tfoot>
        </table>
      );
    }
    case "berekend": {
      const bedrag = uitkomsten[v.uitkomst];
      const melding = meldingen[v.uitkomst];
      return (
        <div>
          <Regel
            kop={
              <span className="flex flex-col">
                <span className="text-base">
                  {v.label}{" "}
                  <span className="ml-1 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">berekend</span>
                </span>
                {v.hint && <span className="text-sm text-muted-foreground">{v.hint}</span>}
              </span>
            }
          >
            <output
              className={cn("block pr-3 text-right text-lg font-semibold tabular-nums", /fooi/i.test(v.label) && "text-messing")}
              aria-label={v.label}
            >
              {bedrag === undefined ? "—" : euro(bedrag)}
            </output>
          </Regel>
          {melding && (
            <Melding soort="waarschuwing" className="mt-2 text-sm">
              {melding}
            </Melding>
          )}
        </div>
      );
    }
    case "instructie":
      return (
        <div className="flex gap-3 rounded-xl border border-messing/40 bg-messing/10 px-4 py-3 text-sm leading-relaxed">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-messing" />
          <span>
            {v.label && <strong className="block">{v.label}</strong>}
            {v.tekst}
          </span>
        </div>
      );
  }
}

function Kop({ htmlFor, label, hint, verplicht }: { htmlFor: string; label: string; hint?: string; verplicht?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block">
      <span className="text-base">
        {label}
        {verplicht && <span aria-hidden className="text-messing"> *</span>}
        {verplicht && <span className="sr-only"> (verplicht)</span>}
      </span>
      {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** Label links, invoer rechts (zoals op het papieren kasformulier); op smalle schermen onder elkaar. */
function Regel({ kop, children }: { kop: ReactNode; children: ReactNode }) {
  return (
    <div className="grid items-center gap-2 border-t border-border pt-3 sm:grid-cols-[1fr_13rem] [&_label]:mb-0">
      <div>{kop}</div>
      <div>{children}</div>
    </div>
  );
}

function BedragInvoer({
  id,
  waarde,
  zet,
  label,
}: {
  id: string;
  waarde: number | null | undefined;
  zet: (w: number | null) => void;
  label: string;
}) {
  const [tekst, setTekst] = useState(bedragTekst(waarde));
  // De waarde kan ook van buiten veranderen (ingevuld op een ander apparaat).
  const [vorige, setVorige] = useState(waarde);
  if (vorige !== waarde) {
    setVorige(waarde);
    if (leesBedrag(tekst) !== (waarde ?? null)) setTekst(bedragTekst(waarde));
  }
  const ongeldig = tekst.trim() !== "" && leesBedrag(tekst) === null;
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
        €
      </span>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        aria-invalid={ongeldig || undefined}
        aria-describedby={ongeldig ? `${id}-fout` : undefined}
        className="pl-8 text-right tabular-nums"
        value={tekst}
        onChange={(e) => {
          setTekst(e.target.value);
          const c = leesBedrag(e.target.value);
          if (e.target.value.trim() === "") zet(null);
          else if (c !== null) zet(c);
        }}
        onBlur={() => {
          const c = leesBedrag(tekst);
          if (c !== null) setTekst(bedragTekst(c));
        }}
      />
      {ongeldig && (
        <span id={`${id}-fout`} className="mt-1 block text-sm text-destructive">
          Geen geldig bedrag voor {label}.
        </span>
      )}
    </div>
  );
}

/** Bestuurders van één voertuig; pas bij twee of meer verschijnen er tijden (niet verplicht). */
function BestuurdersInvoer({
  id,
  auto,
  waarde,
  zet,
  namen,
}: {
  id: string;
  auto: string;
  waarde: Bestuurder[];
  zet: (b: Bestuurder[]) => void;
  namen: string[];
}) {
  const metTijden = waarde.length > 1;
  const zetTijd = (i: number, welke: "van" | "tot", tijd: string) =>
    zet(waarde.map((b, j) => (j === i ? { ...leesBestuurder(b), [welke]: tijd || undefined } : b)));
  return (
    <LijstInvoer
      id={id}
      label={`Bestuurder ${auto}`}
      wat={`Bestuurder ${auto}`}
      items={waarde.map((b) => leesBestuurder(b).naam)}
      max={30}
      voegToe={(n) => zet([...waarde, n])}
      verwijder={(i) => {
        const rest = waarde.filter((_, j) => j !== i);
        zet(rest.length > 1 ? rest : rest.map((b) => leesBestuurder(b).naam));
      }}
      suggesties={namen}
      uitleg={metTijden ? "Meer dan één bestuurder: vul in wie wanneer reed (mag leeg blijven)." : undefined}
      extra={
        metTijden
          ? (i) => {
              const b = leesBestuurder(waarde[i]!);
              return (
                <div className="flex gap-3">
                  {(["van", "tot"] as const).map((welke) => (
                    <label key={welke} className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted-foreground">
                      {welke === "van" ? "Van" : "Tot"}
                      <Input
                        type="time"
                        aria-label={`${welke === "van" ? "Van" : "Tot"}, ${b.naam}`}
                        value={b[welke] ?? ""}
                        onChange={(e) => zetTijd(i, welke, e.target.value)}
                        className="px-2 text-foreground @lg:w-28"
                      />
                    </label>
                  ))}
                </div>
              );
            }
          : undefined
      }
    />
  );
}

function Stapper({ label, waarde, zet }: { label: string; waarde: number; zet: (n: number) => void }) {
  const knop =
    "grid size-12 place-items-center rounded-lg border border-input bg-background hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-40";
  return (
    <span className="flex shrink-0 items-center gap-1" role="group" aria-label={label}>
      <button type="button" className={knop} aria-label={`Minder ${label}`} disabled={waarde <= 0} onClick={() => zet(Math.max(0, waarde - 1))}>
        <Minus aria-hidden className="size-5" />
      </button>
      <output aria-live="polite" className={cn("w-11 text-center text-lg tabular-nums", waarde === 0 && "text-muted-foreground")}>
        {waarde}
      </output>
      <button type="button" className={knop} aria-label={`Meer ${label}`} onClick={() => zet(Math.min(100000, waarde + 1))}>
        <Plus aria-hidden className="size-5" />
      </button>
    </span>
  );
}

function AantallenInvoer({
  veld,
  waarde,
  zet,
}: {
  veld: Extract<Veld, { type: "aantallen" }>;
  waarde: Aantal[];
  zet: (w: Aantal[]) => void;
}) {
  const aantal = (naam: string) => waarde.find((r) => r.naam === naam)?.aantal ?? 0;
  const zetAantal = (naam: string, n: number) => {
    const rest = waarde.filter((r) => r.naam !== naam);
    zet(n > 0 ? [...rest, { naam, aantal: n }] : rest);
  };
  // Andere producten: alles wat niet in de vaste lijst staat (index-gebaseerd, naam mag nog leeg zijn).
  const anders = waarde.map((r, i) => ({ ...r, i })).filter((r) => !veld.items.includes(r.naam));
  return (
    <div>
      <p className="mb-1 text-sm text-muted-foreground">
        {veld.label}
        {veld.hint && ` · ${veld.hint}`}
      </p>
      <ul>
        {veld.items.map((item) => (
          <li key={item} className="flex min-h-14 items-center gap-3 border-t border-border first:border-t-0">
            <span className="flex-1">{item}</span>
            <Stapper label={item} waarde={aantal(item)} zet={(n) => zetAantal(item, n)} />
          </li>
        ))}
        {anders.map((r) => (
          <li key={r.i} className="flex min-h-14 items-center gap-3 border-t border-border">
            <Input
              aria-label="Ander product"
              placeholder="Ander product"
              className="flex-1"
              value={r.naam}
              maxLength={80}
              onChange={(e) => zet(waarde.map((x, i) => (i === r.i ? { ...x, naam: e.target.value } : x)))}
            />
            <Stapper
              label={r.naam || "ander product"}
              waarde={r.aantal}
              zet={(n) => zet(n > 0 ? waarde.map((x, i) => (i === r.i ? { ...x, aantal: n } : x)) : waarde.filter((_, i) => i !== r.i))}
            />
          </li>
        ))}
      </ul>
      {veld.anderToestaan && (
        <ToevoegKnop className="mt-2" onClick={() => zet([...waarde, { naam: "", aantal: 1 }])}>
          Ander product toevoegen
        </ToevoegKnop>
      )}
    </div>
  );
}

function NotitiesInvoer({
  veld,
  waarde,
  zet,
}: {
  veld: Extract<Veld, { type: "notities" }>;
  waarde: Notitie[];
  zet: (w: Notitie[]) => void;
}) {
  const wijzig = (i: number, n: Partial<Notitie>) => zet(waarde.map((x, j) => (j === i ? { ...x, ...n } : x)));
  return (
    <div className="flex flex-col gap-2">
      {waarde.length === 0 && <p className="text-sm text-muted-foreground">Nog niets genoteerd.</p>}
      {waarde.map((n, i) => (
        <div key={i} className="flex flex-col gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0 sm:flex-row sm:items-start">
          <div role="radiogroup" aria-label={`Soort ${i + 1}`} className="inline-flex shrink-0 self-start rounded-xl border border-input p-1">
            {veld.soorten.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={n.soort === s}
                onClick={() => wijzig(i, { soort: s })}
                className={cn(
                  "min-h-12 rounded-lg px-3 text-sm",
                  n.soort === s ? HIER : "text-muted-foreground",
                )}
              >
                {s}
              </button>
            ))}
          </div>
          <Tekstvak
            aria-label={`${n.soort} ${i + 1}`}
            className="flex-1"
            placeholder="Wat is er gebeurd?"
            value={n.tekst}
            maxLength={5000}
            onChange={(e) => wijzig(i, { tekst: e.target.value })}
          />
          <button
            type="button"
            aria-label={`${n.soort} ${i + 1} verwijderen`}
            onClick={() => zet(waarde.filter((_, j) => j !== i))}
            className="grid size-12 shrink-0 place-items-center self-end rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground sm:self-start"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      ))}
      <ToevoegKnop className="self-start" onClick={() => zet([...waarde, { soort: veld.soorten[0]!, tekst: "" }])}>
        {veld.soorten.join(" of ")} toevoegen
      </ToevoegKnop>
    </div>
  );
}

/** Haalt lege regels weg vóór opslaan (lege andere producten, lege notities). */
export function opschonen(d: Definitie, w: Waarden): Waarden {
  const uit: Waarden = { ...w };
  for (const v of d.secties.flatMap((s) => s.velden)) {
    const x = uit[v.sleutel];
    if (v.type === "aantallen" && Array.isArray(x)) {
      uit[v.sleutel] = (x as Aantal[])
        .map((r) => ({ naam: r.naam.trim(), aantal: r.aantal }))
        .filter((r) => r.naam && r.aantal > 0);
    }
    if (v.type === "notities" && Array.isArray(x)) {
      uit[v.sleutel] = (x as Notitie[]).filter((n) => n.tekst.trim());
    }
    if ((v.type === "tekst" || v.type === "langeTekst") && typeof x === "string" && !x.trim()) delete uit[v.sleutel];
  }
  return uit;
}
