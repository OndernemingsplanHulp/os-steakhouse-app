"use client";
/**
 * Formulier aanpassen (beheerder; manager voor de eigen vestiging): secties en velden toevoegen,
 * hernoemen, verplaatsen en verwijderen; lijsten (voertuigen, producten) bijwerken. Velden die bij
 * een vaste berekening horen zijn vergrendeld (alleen de naam en toelichting zijn aan te passen).
 * Publiceren maakt een nieuwe versie; eerder ingevulde registraties veranderen niet.
 */
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Eye, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input } from "@/kern/ui/input";
import { cn } from "@/kern/ui/utils";
import {
  bedragTekst,
  coupureNaam,
  definitieSchema,
  leesBedrag,
  nieuweSleutel,
  TOE_TE_VOEGEN,
  type Definitie,
  type Sectie,
  type Veld,
  type Veldtype,
  type Waarde,
  type Waarden,
} from "@/modules/registraties/definitie";
import { bereken, REKENMODELLEN, vergrendeldeSleutels } from "@/modules/registraties/rekenen";
import { archiveerFormulierActie, publiceerFormulierActie } from "../../acties";
import { FormulierVelden, opschonen } from "../../velden";

type Props = {
  formulierId: string;
  naam: string;
  rekenmodel: string | null;
  gearchiveerd: boolean;
  versienummer: number;
  definitie: Definitie;
};

const TYPENAAM: Record<Veldtype, string> = {
  ...(Object.fromEntries(TOE_TE_VOEGEN.map((t) => [t.type, t.naam])) as Record<Veldtype, string>),
  kastelling: "Kastelling (vaste berekening)",
  berekend: "Berekend bedrag (vaste berekening)",
};

function nieuwVeld(type: Veldtype): Veld {
  const sleutel = nieuweSleutel();
  switch (type) {
    case "voertuigen":
      return { sleutel, type, label: "Wie heeft welk voertuig gebruikt", voertuigen: [] };
    case "aantallen":
      return { sleutel, type, label: "Aantal per product", items: [], anderToestaan: true };
    case "notities":
      return { sleutel, type, label: "Klachten en notities", soorten: ["Klacht", "Notitie"] };
    case "instructie":
      return { sleutel, type, label: "", tekst: "Nieuwe instructie" };
    case "jaNee":
      return { sleutel, type, label: "Nieuw veld" };
    case "tekst":
    case "langeTekst":
    case "getal":
    case "bedrag":
    case "namen":
      return { sleutel, type, label: "Nieuw veld", verplicht: false } as Veld;
    default:
      throw new Error("Dit veldtype kan niet worden toegevoegd.");
  }
}

const knopKlein =
  "grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-30 disabled:hover:bg-transparent";
const veldInvoer =
  "h-12 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function wissel<T>(lijst: T[], i: number, j: number): T[] {
  if (j < 0 || j >= lijst.length) return lijst;
  const k = [...lijst];
  [k[i], k[j]] = [k[j]!, k[i]!];
  return k;
}

export function FormulierEditor(p: Props) {
  const router = useRouter();
  const [naam, setNaam] = useState(p.naam);
  const [def, setDef] = useState<Definitie>(p.definitie);
  const [gewijzigd, setGewijzigd] = useState(false);
  const [voorbeeld, setVoorbeeld] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();
  const vast = useMemo(() => vergrendeldeSleutels(p.rekenmodel, p.definitie), [p.rekenmodel, p.definitie]);

  useEffect(() => {
    if (!gewijzigd) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [gewijzigd]);

  const wijzig = (fn: (d: Definitie) => Definitie) => {
    setDef((d) => fn(d));
    setGewijzigd(true);
    setMelding(null);
  };
  const wijzigSectie = (i: number, fn: (s: Sectie) => Sectie) =>
    wijzig((d) => ({ ...d, secties: d.secties.map((s, j) => (j === i ? fn(s) : s)) }));
  const wijzigVeld = (si: number, vi: number, fn: (v: Veld) => Veld) =>
    wijzigSectie(si, (s) => ({ ...s, velden: s.velden.map((v, j) => (j === vi ? fn(v) : v)) }));

  const publiceer = () =>
    start(async () => {
      setFout(null);
      const check = definitieSchema.safeParse(def);
      if (!check.success) return setFout(check.error.issues[0]?.message ?? "Het formulier is niet compleet.");
      const r = await publiceerFormulierActie(p.formulierId, {
        naam,
        definitieJson: JSON.stringify(check.data),
        basisVersie: p.versienummer,
      });
      if (!r.ok) return setFout(r.fout);
      setGewijzigd(false);
      setMelding(`Versie ${r.data.versienummer} is gepubliceerd. Nieuwe registraties gebruiken deze versie.`);
      router.refresh();
    });

  return (
    <fieldset disabled={!klaar} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-card p-5">
        <div className="min-w-60 flex-1">
          <label htmlFor="formulier-naam" className="mb-1.5 block">
            Naam van het formulier
          </label>
          <Input
            id="formulier-naam"
            value={naam}
            maxLength={80}
            onChange={(e) => {
              setNaam(e.target.value);
              setGewijzigd(true);
            }}
          />
        </div>
        <Button type="button" variant="outline" onClick={() => setVoorbeeld((v) => !v)} aria-pressed={voorbeeld}>
          {voorbeeld ? <Pencil aria-hidden /> : <Eye aria-hidden />}
          {voorbeeld ? "Aanpassen" : "Voorbeeld"}
        </Button>
      </div>

      {p.rekenmodel && (
        <p className="flex items-start gap-2 rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground">
          <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
          Dit formulier heeft een vaste berekening ({REKENMODELLEN[p.rekenmodel]?.naam}). Velden met een slotje horen daarbij: je kunt
          hun naam en toelichting aanpassen, maar ze niet verwijderen. Een andere berekening vraagt een ontwikkelstap.
        </p>
      )}

      {voorbeeld ? (
        <Voorbeeld definitie={def} rekenmodel={p.rekenmodel} />
      ) : (
        <>
          {def.secties.map((s, si) => {
            const heeftVast = s.velden.some((v) => vast.has(v.sleutel));
            return (
              <section key={s.sleutel} aria-label={`Sectie ${s.titel}`} className="flex flex-col gap-3 rounded-2xl bg-card p-5">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-48 flex-1">
                    <label htmlFor={`s-${s.sleutel}`} className="mb-1.5 block text-sm text-muted-foreground">
                      Titel van de sectie
                    </label>
                    <input
                      id={`s-${s.sleutel}`}
                      className={cn(veldInvoer, "font-semibold")}
                      value={s.titel}
                      maxLength={120}
                      onChange={(e) => wijzigSectie(si, (x) => ({ ...x, titel: e.target.value }))}
                    />
                  </div>
                  <select
                    aria-label={`Breedte van ${s.titel}`}
                    value={s.breedte}
                    onChange={(e) => wijzigSectie(si, (x) => ({ ...x, breedte: e.target.value as "vol" | "half" }))}
                    className="h-12 rounded-lg border border-input bg-background px-3"
                  >
                    <option value="vol">Volle breedte</option>
                    <option value="half">Halve breedte</option>
                  </select>
                  <button type="button" className={knopKlein} aria-label={`${s.titel} omhoog`} disabled={si === 0} onClick={() => wijzig((d) => ({ ...d, secties: wissel(d.secties, si, si - 1) }))}>
                    <ArrowUp aria-hidden className="size-5" />
                  </button>
                  <button
                    type="button"
                    className={knopKlein}
                    aria-label={`${s.titel} omlaag`}
                    disabled={si === def.secties.length - 1}
                    onClick={() => wijzig((d) => ({ ...d, secties: wissel(d.secties, si, si + 1) }))}
                  >
                    <ArrowDown aria-hidden className="size-5" />
                  </button>
                  <button
                    type="button"
                    className={knopKlein}
                    aria-label={`Sectie ${s.titel} verwijderen`}
                    title={heeftVast ? "Bevat velden van de berekening" : undefined}
                    disabled={heeftVast || def.secties.length === 1}
                    onClick={() => wijzig((d) => ({ ...d, secties: d.secties.filter((_, j) => j !== si) }))}
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                </div>

                <ol className="flex flex-col gap-2">
                  {s.velden.map((v, vi) => (
                    <VeldEditor
                      key={v.sleutel}
                      veld={v}
                      vast={vast.has(v.sleutel)}
                      rekenmodel={p.rekenmodel}
                      eerste={vi === 0}
                      laatste={vi === s.velden.length - 1}
                      wijzig={(fn) => wijzigVeld(si, vi, fn)}
                      verplaats={(r) => wijzigSectie(si, (x) => ({ ...x, velden: wissel(x.velden, vi, vi + r) }))}
                      verwijder={() => wijzigSectie(si, (x) => ({ ...x, velden: x.velden.filter((_, j) => j !== vi) }))}
                    />
                  ))}
                </ol>
                <VeldToevoegen voegToe={(type) => wijzigSectie(si, (x) => ({ ...x, velden: [...x.velden, nieuwVeld(type)] }))} />
              </section>
            );
          })}
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() =>
              wijzig((d) => ({ ...d, secties: [...d.secties, { sleutel: nieuweSleutel(), titel: "Nieuwe sectie", breedte: "vol", velden: [] }] }))
            }
          >
            <Plus aria-hidden /> Sectie toevoegen
          </Button>
        </>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-12 sm:px-12">
        <p className="min-w-0 flex-1 text-sm" aria-live="polite">
          {fout ? (
            <span role="alert" className="text-destructive">
              {fout}
            </span>
          ) : melding ? (
            <span className="text-succes">{melding}</span>
          ) : (
            <span className="text-muted-foreground">{gewijzigd ? "Niet gepubliceerde wijzigingen" : `Versie ${p.versienummer} is in gebruik`}</span>
          )}
        </p>
        <BevestigKnop
          vraag={p.gearchiveerd ? "Formulier terugzetten?" : "Archiveren? Het verdwijnt uit de tegels; ingevulde registraties blijven bewaard."}
          bevestigLabel={p.gearchiveerd ? "Ja, terugzetten" : "Ja, archiveren"}
          variant="ghost"
          disabled={bezig}
          onBevestig={() =>
            start(async () => {
              const r = await archiveerFormulierActie(p.formulierId, !p.gearchiveerd);
              if (!r.ok) return setFout(r.fout);
              router.refresh();
            })
          }
        >
          {p.gearchiveerd ? "Terugzetten" : "Archiveren"}
        </BevestigKnop>
        <BevestigKnop
          vraag="Publiceren? Nieuwe registraties gebruiken dan deze versie."
          bevestigLabel="Ja, publiceren"
          variant="default"
          disabled={bezig || !gewijzigd}
          onBevestig={publiceer}
        >
          Publiceren
        </BevestigKnop>
      </div>
    </fieldset>
  );
}

function VeldToevoegen({ voegToe }: { voegToe: (t: Veldtype) => void }) {
  const [type, setType] = useState<Veldtype>("tekst");
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
      <select
        aria-label="Soort veld"
        value={type}
        onChange={(e) => setType(e.target.value as Veldtype)}
        className="h-12 rounded-lg border border-input bg-background px-3"
      >
        {TOE_TE_VOEGEN.map((t) => (
          <option key={t.type} value={t.type}>
            {t.naam}
          </option>
        ))}
      </select>
      <Button type="button" variant="secondary" onClick={() => voegToe(type)}>
        <Plus aria-hidden /> Veld toevoegen
      </Button>
    </div>
  );
}

/** Lijst bewerken als tekst, één per regel (lege regels tellen niet mee). */
function LijstInvoer({ id, label, waarde, zet }: { id: string; label: string; waarde: string[]; zet: (l: string[]) => void }) {
  const [tekst, setTekst] = useState(waarde.join("\n"));
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm text-muted-foreground">
        {label}
      </label>
      <textarea
        id={id}
        rows={Math.max(3, Math.min(10, waarde.length + 1))}
        className={cn(veldInvoer, "h-auto py-3")}
        value={tekst}
        onChange={(e) => {
          setTekst(e.target.value);
          zet([...new Set(e.target.value.split("\n").map((r) => r.trim()).filter(Boolean))]);
        }}
      />
    </div>
  );
}

function VeldEditor({
  veld: v,
  vast,
  rekenmodel,
  eerste,
  laatste,
  wijzig,
  verplaats,
  verwijder,
}: {
  veld: Veld;
  vast: boolean;
  rekenmodel: string | null;
  eerste: boolean;
  laatste: boolean;
  wijzig: (fn: (v: Veld) => Veld) => void;
  verplaats: (richting: -1 | 1) => void;
  verwijder: () => void;
}) {
  const id = `veld-${v.sleutel}`;
  const [standaard, setStandaard] = useState(v.type === "bedrag" ? bedragTekst(v.standaard) : "");
  const naam = v.label || TYPENAAM[v.type];
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-border p-4" aria-label={`Veld ${naam}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
          {vast && <Lock aria-label="Hoort bij de berekening" className="size-4" />}
          {TYPENAAM[v.type]}
        </span>
        <button type="button" className={knopKlein} aria-label={`${naam} omhoog`} disabled={eerste} onClick={() => verplaats(-1)}>
          <ArrowUp aria-hidden className="size-5" />
        </button>
        <button type="button" className={knopKlein} aria-label={`${naam} omlaag`} disabled={laatste} onClick={() => verplaats(1)}>
          <ArrowDown aria-hidden className="size-5" />
        </button>
        <button type="button" className={knopKlein} aria-label={`${naam} verwijderen`} disabled={vast} onClick={verwijder}>
          <Trash2 aria-hidden className="size-5" />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-label`} className="mb-1.5 block text-sm text-muted-foreground">
            {v.type === "instructie" ? "Kop (optioneel)" : "Naam van het veld"}
          </label>
          <input
            id={`${id}-label`}
            className={veldInvoer}
            value={v.label}
            maxLength={120}
            onChange={(e) => wijzig((x) => ({ ...x, label: e.target.value }))}
          />
        </div>
        <div>
          <label htmlFor={`${id}-hint`} className="mb-1.5 block text-sm text-muted-foreground">
            Toelichting (optioneel)
          </label>
          <input
            id={`${id}-hint`}
            className={veldInvoer}
            value={v.hint ?? ""}
            maxLength={300}
            onChange={(e) => wijzig((x) => ({ ...x, hint: e.target.value || undefined }))}
          />
        </div>
      </div>
      {"verplicht" in v && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-[var(--messing)]"
            checked={v.verplicht}
            disabled={vast}
            onChange={(e) => wijzig((x) => ({ ...x, verplicht: e.target.checked }) as Veld)}
          />
          Verplicht invullen{vast && " (vast bij de berekening)"}
        </label>
      )}
      {v.type === "bedrag" && (
        <div className="max-w-60">
          <label htmlFor={`${id}-standaard`} className="mb-1.5 block text-sm text-muted-foreground">
            Vooraf ingevuld bedrag (optioneel)
          </label>
          <input
            id={`${id}-standaard`}
            inputMode="decimal"
            className={cn(veldInvoer, "text-right")}
            value={standaard}
            onChange={(e) => {
              setStandaard(e.target.value);
              const c = leesBedrag(e.target.value);
              if (e.target.value.trim() === "" || c !== null) wijzig((x) => ({ ...x, standaard: c ?? undefined }) as Veld);
            }}
          />
        </div>
      )}
      {v.type === "voertuigen" && (
        <LijstInvoer id={`${id}-lijst`} label="Voertuigen (één per regel)" waarde={v.voertuigen} zet={(l) => wijzig((x) => ({ ...x, voertuigen: l }) as Veld)} />
      )}
      {v.type === "aantallen" && (
        <>
          <LijstInvoer id={`${id}-lijst`} label="Producten (één per regel)" waarde={v.items} zet={(l) => wijzig((x) => ({ ...x, items: l }) as Veld)} />
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5 accent-[var(--messing)]"
              checked={v.anderToestaan}
              onChange={(e) => wijzig((x) => ({ ...x, anderToestaan: e.target.checked }) as Veld)}
            />
            Ander product toevoegen toestaan
          </label>
        </>
      )}
      {v.type === "notities" && (
        <LijstInvoer id={`${id}-lijst`} label="Soorten (één per regel)" waarde={v.soorten} zet={(l) => wijzig((x) => ({ ...x, soorten: l }) as Veld)} />
      )}
      {v.type === "instructie" && (
        <div>
          <label htmlFor={`${id}-tekst`} className="mb-1.5 block text-sm text-muted-foreground">
            Tekst van de instructie
          </label>
          <textarea
            id={`${id}-tekst`}
            className={cn(veldInvoer, "h-auto min-h-24 py-3")}
            value={v.tekst}
            maxLength={2000}
            onChange={(e) => wijzig((x) => ({ ...x, tekst: e.target.value }) as Veld)}
          />
        </div>
      )}
      {v.type === "kastelling" && (
        <p className="text-sm text-muted-foreground">Kassavakken: {v.coupures.map(coupureNaam).join(", ")}</p>
      )}
      {v.type === "berekend" && rekenmodel && (
        <p className="text-sm text-muted-foreground">Berekening: {REKENMODELLEN[rekenmodel]?.uitkomsten[v.uitkomst] ?? v.uitkomst}</p>
      )}
    </li>
  );
}

/** Zo ziet het formulier eruit voor wie het invult (proberen kan; er wordt niets opgeslagen). */
function Voorbeeld({ definitie, rekenmodel }: { definitie: Definitie; rekenmodel: string | null }) {
  const [waarden, setWaarden] = useState<Waarden>({});
  const { uitkomsten, meldingen } = bereken(rekenmodel, definitie, opschonen(definitie, waarden));
  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-xl border border-dashed border-messing/60 px-4 py-3 text-sm text-messing">
        Voorbeeld: zo ziet het formulier eruit. Je kunt proberen in te vullen; er wordt niets opgeslagen.
      </p>
      <FormulierVelden
        definitie={definitie}
        waarden={waarden}
        zet={(k: string, w: Waarde | undefined) =>
          setWaarden((o) => {
            const n = { ...o };
            if (w === undefined) delete n[k];
            else n[k] = w;
            return n;
          })
        }
        uitkomsten={uitkomsten}
        meldingen={meldingen}
        namen={[]}
      />
    </div>
  );
}
