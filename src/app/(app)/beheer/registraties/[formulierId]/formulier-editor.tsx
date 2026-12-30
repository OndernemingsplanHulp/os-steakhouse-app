"use client";
/**
 * Formulier aanpassen (beheerder; manager voor de eigen vestiging): secties en velden toevoegen,
 * hernoemen, verplaatsen en verwijderen; lijsten (voertuigen, producten) bijwerken. Elk veld is één
 * regel; tikken opent dat ene veld. Velden die bij
 * een vaste berekening horen zijn vergrendeld (alleen de naam en toelichting zijn aan te passen).
 * Publiceren maakt een nieuwe versie; eerder ingevulde registraties veranderen niet.
 */
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { ArrowUpDown, Eye, Lock, Pencil, Trash2 } from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input, Keuzelijst, Tekstvak, Vinkje } from "@/kern/ui/input";
import { Leeg } from "@/kern/ui/melding";
import { ToevoegKnop } from "@/kern/ui/toevoeg-knop";
import { Uitklap } from "@/kern/ui/uitklap";
import { UitklapPijl } from "@/kern/ui/uitklap-pijl";
import { cn } from "@/kern/ui/utils";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import {
  bedragTekst,
  coupureNaam,
  definitieSchema,
  leesBedrag,
  nieuweSleutel,
  TOE_TE_VOEGEN,
  veldSchema,
  type Definitie,
  type Sectie,
  type Veld,
  type Veldtype,
  type Waarde,
  type Waarden,
} from "@/modules/registraties/definitie";
import { bereken, REKENMODELLEN, vergrendeldeSleutels } from "@/modules/registraties/rekenen";
import { terugUitArchiefFormulierActie, publiceerFormulierActie } from "@/app/(app)/registraties/acties";
import { LijstInvoer } from "@/app/(app)/registraties/lijst-invoer";
import { FormulierVelden, opschonen } from "@/app/(app)/registraties/velden";
import { Publiceerbalk, PubliceerKnop } from "../../publiceerbalk";
import { herschik, VolgordeLijst } from "../../taken/[lijstId]/volgorde-lijst";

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

const veldNaam = (v: Veld) => v.label || (v.type === "instructie" && v.tekst) || "Zonder naam";

export function FormulierEditor(p: Props) {
  const router = useRouter();
  const [naam, setNaam] = useState(p.naam);
  const [def, setDef] = useState<Definitie>(p.definitie);
  const [gewijzigd, setGewijzigd] = useState(false);
  const [stand, setStand] = useState<"wijzigen" | "voorbeeld" | "volgorde">("wijzigen");
  /** Sleutel van het ene veld dat openstaat. */
  const [open, setOpen] = useState<string | null>(null);
  /** Na een mislukte publicatie: wat niet compleet is blijft gemarkeerd tot het klopt. */
  const [markeer, setMarkeer] = useState(false);
  // Alleen eigen publicaties schuiven de basis op; die van een ander geeft een melding.
  const [basisVersie, setBasisVersie] = useState(p.versienummer);
  /** `veld`: id van het invulveld dat aandacht nodig heeft. */
  const [fout, setFout] = useState<{ tekst: string; veld?: string } | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();
  const voorbeeld = stand === "voorbeeld";
  const vast = useMemo(() => vergrendeldeSleutels(p.rekenmodel, p.definitie), [p.rekenmodel, p.definitie]);

  useVerlaatWaarschuwing(gewijzigd);
  useEffect(() => {
    if (fout?.veld) document.getElementById(fout.veld)?.focus();
  }, [fout]);

  const wijzig = (fn: (d: Definitie) => Definitie) => {
    setDef((d) => fn(d));
    setGewijzigd(true);
    setMelding(null);
    setFout(null);
  };
  const wijzigSectie = (i: number, fn: (s: Sectie) => Sectie) =>
    wijzig((d) => ({ ...d, secties: d.secties.map((s, j) => (j === i ? fn(s) : s)) }));
  const wijzigVeld = (si: number, vi: number, fn: (v: Veld) => Veld) =>
    wijzigSectie(si, (s) => ({ ...s, velden: s.velden.map((v, j) => (j === vi ? fn(v) : v)) }));

  /** Wijst aan wat niet compleet is, of geeft de gecontroleerde definitie terug. */
  const controleer = () => {
    setFout(null);
    if (!naam.trim()) {
      setFout({ tekst: "Geef het registratieformulier een naam.", veld: "formulier-naam" });
      return null;
    }
    const check = definitieSchema.safeParse(def);
    setMarkeer(!check.success);
    if (check.success) return check.data;
    const { path, message } = check.error.issues[0]!;
    const sectie = def.secties[Number(path[1])];
    const veld = path[2] === "velden" ? sectie?.velden[Number(path[3])] : undefined;
    setStand("wijzigen");
    if (veld) setOpen(veld.sleutel);
    const deel = path[4] === "label" || path[4] === "tekst" ? path[4] : "lijst";
    setFout({ tekst: message, veld: veld ? `veld-${veld.sleutel}-${deel}` : `s-${sectie?.sleutel}` });
    return null;
  };
  const publiceer = () =>
    start(async () => {
      const definitie = controleer();
      if (!definitie) return;
      const r = await publiceerFormulierActie(p.formulierId, {
        naam,
        definitieJson: JSON.stringify(definitie),
        basisVersie,
      });
      if (!r.ok) return setFout({ tekst: r.fout });
      setBasisVersie(r.data.versienummer);
      setGewijzigd(false);
      setMelding(`Versie ${r.data.versienummer} is gepubliceerd. Nieuwe registraties gebruiken deze versie.`);
      router.refresh();
    });

  return (
    <fieldset disabled={!klaar} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-card p-4 sm:p-6">
        <div className="min-w-60 flex-1">
          <label htmlFor="formulier-naam" className="mb-2 block">
            Naam van het registratieformulier
          </label>
          <Input
            id="formulier-naam"
            value={naam}
            maxLength={80}
            onChange={(e) => {
              setNaam(e.target.value);
              wijzig((d) => d);
            }}
          />
        </div>
        {stand !== "volgorde" && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setStand(voorbeeld ? "wijzigen" : "voorbeeld")} aria-pressed={voorbeeld}>
              {voorbeeld ? <Pencil aria-hidden /> : <Eye aria-hidden />}
              {voorbeeld ? "Wijzigen" : "Voorbeeld"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setStand("volgorde")}>
              <ArrowUpDown aria-hidden /> Volgorde wijzigen
            </Button>
          </div>
        )}
      </div>

      {p.rekenmodel && (
        <Uitklap
          className="rounded-xl border border-border px-4 text-sm text-muted-foreground"
          kop={<span className="flex items-center gap-3"><Lock aria-hidden className="size-4 shrink-0" />Vaste berekening: {REKENMODELLEN[p.rekenmodel]?.naam}</span>}
        >
          <p className="pb-4">
            Velden met een slotje horen bij de berekening: je kunt hun naam en toelichting wijzigen, maar ze niet verwijderen. Een
            andere berekening vraagt een ontwikkelstap.
          </p>
        </Uitklap>
      )}

      {voorbeeld ? (
        <Voorbeeld definitie={def} rekenmodel={p.rekenmodel} />
      ) : stand === "volgorde" ? (
        <VolgordeLijst
          blokken={[
            {
              id: "secties",
              titel: "Secties",
              delen: def.secties.map((s) => ({ id: s.sleutel, naam: s.titel })),
              bewaar: (ids) => wijzig((d) => ({ ...d, secties: herschik(d.secties, (s) => s.sleutel, ids) })),
            },
            ...def.secties.map((s, si) => ({
              id: s.sleutel,
              titel: s.titel,
              delen: s.velden.map((v) => ({ id: v.sleutel, naam: veldNaam(v) })),
              bewaar: (ids: string[]) => wijzigSectie(si, (x) => ({ ...x, velden: herschik(x.velden, (v) => v.sleutel, ids) })),
            })),
          ]}
        />
      ) : (
        <>
          {def.secties.map((s, si) => {
            const heeftVast = s.velden.some((v) => vast.has(v.sleutel));
            return (
              <section key={s.sleutel} aria-label={`Sectie ${s.titel}`} className="flex flex-col gap-3 rounded-2xl bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-48 flex-1">
                    <label htmlFor={`s-${s.sleutel}`} className="mb-2 block text-sm text-muted-foreground">
                      Titel van de sectie
                    </label>
                    <Input
                      id={`s-${s.sleutel}`}
                      className="font-semibold"
                      aria-invalid={(markeer && !s.titel.trim()) || undefined}
                      value={s.titel}
                      maxLength={120}
                      onChange={(e) => wijzigSectie(si, (x) => ({ ...x, titel: e.target.value }))}
                    />
                  </div>
                  <Keuzelijst
                    aria-label={`Breedte van ${s.titel}`}
                    value={s.breedte}
                    onChange={(e) => wijzigSectie(si, (x) => ({ ...x, breedte: e.target.value as "vol" | "half" }))}
                    className="w-auto"
                  >
                    <option value="vol">Volle breedte</option>
                    <option value="half">Halve breedte</option>
                  </Keuzelijst>
                  <span title={heeftVast ? "Bevat velden van de berekening" : undefined}>
                    <BevestigKnop
                      vraag={`Sectie verwijderen?${s.velden.length ? " De velden erin gaan mee." : ""}`}
                      bevestigLabel="Ja, verwijderen"
                      variant="ghost"
                      size="icon"
                      label={`Sectie ${s.titel} verwijderen`}
                      disabled={heeftVast || def.secties.length === 1}
                      onBevestig={() => wijzig((d) => ({ ...d, secties: d.secties.filter((x) => x.sleutel !== s.sleutel) }))}
                    >
                      <Trash2 aria-hidden className="size-5" />
                    </BevestigKnop>
                  </span>
                </div>

                {s.velden.length === 0 && <Leeg>Nog geen velden.</Leeg>}
                <ol className="flex flex-col gap-2 empty:hidden">
                  {s.velden.map((v, vi) => (
                    <VeldEditor
                      key={v.sleutel}
                      veld={v}
                      vast={vast.has(v.sleutel)}
                      rekenmodel={p.rekenmodel}
                      open={open === v.sleutel}
                      wissel={() => setOpen(open === v.sleutel ? null : v.sleutel)}
                      ongeldig={markeer && !veldSchema.safeParse(v).success}
                      wijzig={(fn) => wijzigVeld(si, vi, fn)}
                      verwijder={() => wijzigSectie(si, (x) => ({ ...x, velden: x.velden.filter((_, j) => j !== vi) }))}
                    />
                  ))}
                </ol>
                <VeldToevoegen
                  voegToe={(type) => {
                    const v = nieuwVeld(type);
                    wijzigSectie(si, (x) => ({ ...x, velden: [...x.velden, v] }));
                    setOpen(v.sleutel);
                  }}
                />
              </section>
            );
          })}
          <ToevoegKnop
            className="self-start"
            onClick={() =>
              wijzig((d) => ({ ...d, secties: [...d.secties, { sleutel: nieuweSleutel(), titel: "Nieuwe sectie", breedte: "vol", velden: [] }] }))
            }
          >
            Sectie toevoegen
          </ToevoegKnop>
        </>
      )}

      <Publiceerbalk fout={fout?.tekst} melding={melding} gewijzigd={gewijzigd} uitleg={stand === "volgorde" && "Sleep aan de greep of gebruik de pijltjes."}>
        {stand === "volgorde" && (
          <Button type="button" autoFocus onClick={() => setStand("wijzigen")}>
            Klaar
          </Button>
        )}
        {stand !== "volgorde" && p.gearchiveerd && (
          <BevestigKnop
            vraag="Registratieformulier terugzetten?"
            bevestigLabel="Ja, terugzetten"
            variant="ghost"
            disabled={bezig}
            onBevestig={() =>
              start(async () => {
                const r = await terugUitArchiefFormulierActie(p.formulierId);
                if (!r.ok) return setFout({ tekst: r.fout });
                router.refresh();
              })
            }
          >
            {bezig ? "Bezig…" : "Terugzetten"}
          </BevestigKnop>
        )}
        {stand !== "volgorde" && gewijzigd && <PubliceerKnop controleer={() => controleer() !== null} publiceer={publiceer} bezig={bezig} />}
      </Publiceerbalk>
    </fieldset>
  );
}

function VeldToevoegen({ voegToe }: { voegToe: (t: Veldtype) => void }) {
  const [type, setType] = useState<Veldtype>("tekst");
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
      <Keuzelijst
        aria-label="Soort veld"
        value={type}
        onChange={(e) => setType(e.target.value as Veldtype)}
        className="w-auto"
      >
        {TOE_TE_VOEGEN.map((t) => (
          <option key={t.type} value={t.type}>
            {t.naam}
          </option>
        ))}
      </Keuzelijst>
      <ToevoegKnop onClick={() => voegToe(type)}>Veld toevoegen</ToevoegKnop>
    </div>
  );
}

/** Lijst in een veld (voertuigen, producten, soorten): toevoegen, aanpassen en verwijderen. */
function LijstVeld({ id, label, wat, waarde, zet }: { id: string; label: string; wat: string; waarde: string[]; zet: (l: string[]) => void }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm text-muted-foreground">
        {label}
      </label>
      <LijstInvoer
        id={id}
        label={label}
        wat={wat}
        items={waarde}
        max={60}
        voegToe={(n) => zet([...waarde, n])}
        verwijder={(i) => zet(waarde.filter((_, j) => j !== i))}
        hernoem={(i, n) => zet(waarde.map((x, j) => (j === i ? n : x)))}
      />
    </div>
  );
}

function VeldEditor({
  veld: v,
  vast,
  rekenmodel,
  open,
  wissel,
  ongeldig,
  wijzig,
  verwijder,
}: {
  veld: Veld;
  vast: boolean;
  rekenmodel: string | null;
  open: boolean;
  wissel: () => void;
  ongeldig: boolean;
  wijzig: (fn: (v: Veld) => Veld) => void;
  verwijder: () => void;
}) {
  const id = `veld-${v.sleutel}`;
  const [standaard, setStandaard] = useState(v.type === "bedrag" ? bedragTekst(v.standaard) : "");
  const naam = v.label || TYPENAAM[v.type];
  return (
    <li className={cn("rounded-xl border border-border", open && "border-input", ongeldig && "border-destructive")} aria-label={`Veld ${naam}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={wissel}
        className="flex min-h-16 w-full items-center gap-3 rounded-xl px-4 py-2 text-left outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{veldNaam(v)}</span>
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            {vast && <Lock aria-label="Hoort bij de berekening" className="size-4 shrink-0" />}
            <span>
              {TYPENAAM[v.type]}
              {"verplicht" in v && v.verplicht && " · verplicht"}
              {ongeldig && <span className="text-destructive"> · niet compleet</span>}
            </span>
          </span>
        </span>
        <UitklapPijl open={open} />
      </button>
      {open && (
        <div className="@container flex flex-col gap-3 border-t border-border p-4">
          <div className="grid gap-3 @lg:grid-cols-2">
            <div>
              <label htmlFor={`${id}-label`} className="mb-2 block text-sm text-muted-foreground">
                {v.type === "instructie" ? "Kop (optioneel)" : "Naam van het veld"}
              </label>
              <Input
                id={`${id}-label`}
                aria-invalid={(ongeldig && v.type !== "instructie" && !v.label.trim()) || undefined}
                value={v.label}
                maxLength={120}
                onChange={(e) => wijzig((x) => ({ ...x, label: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor={`${id}-hint`} className="mb-2 block text-sm text-muted-foreground">
                Toelichting (optioneel)
              </label>
              <Input
                id={`${id}-hint`}
                value={v.hint ?? ""}
                maxLength={300}
                onChange={(e) => wijzig((x) => ({ ...x, hint: e.target.value || undefined }))}
              />
            </div>
          </div>
          {"verplicht" in v && (
            <label className="flex min-h-12 items-center gap-3">
              <Vinkje
                checked={v.verplicht}
                disabled={vast}
                onChange={(e) => wijzig((x) => ({ ...x, verplicht: e.target.checked }) as Veld)}
              />
              Verplicht invullen{vast && " (vast bij de berekening)"}
            </label>
          )}
          {v.type === "bedrag" && (
            <div className="max-w-60">
              <label htmlFor={`${id}-standaard`} className="mb-2 block text-sm text-muted-foreground">
                Vooraf ingevuld bedrag (optioneel)
              </label>
              <Input
                id={`${id}-standaard`}
                inputMode="decimal"
                className="text-right"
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
            <LijstVeld id={`${id}-lijst`} label="Voertuigen" wat="Voertuig" waarde={v.voertuigen} zet={(l) => wijzig((x) => ({ ...x, voertuigen: l }) as Veld)} />
          )}
          {v.type === "aantallen" && (
            <>
              <LijstVeld id={`${id}-lijst`} label="Producten" wat="Product" waarde={v.items} zet={(l) => wijzig((x) => ({ ...x, items: l }) as Veld)} />
              <label className="flex min-h-12 items-center gap-3">
                <Vinkje
                  checked={v.anderToestaan}
                  onChange={(e) => wijzig((x) => ({ ...x, anderToestaan: e.target.checked }) as Veld)}
                />
                Ander product toevoegen toestaan
              </label>
            </>
          )}
          {v.type === "notities" && (
            <LijstVeld id={`${id}-lijst`} label="Soorten" wat="Soort" waarde={v.soorten} zet={(l) => wijzig((x) => ({ ...x, soorten: l }) as Veld)} />
          )}
          {v.type === "instructie" && (
            <div>
              <label htmlFor={`${id}-tekst`} className="mb-2 block text-sm text-muted-foreground">
                Tekst van de instructie
              </label>
              <Tekstvak
                id={`${id}-tekst`}
                aria-invalid={(ongeldig && !v.tekst.trim()) || undefined}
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
          <div className="flex justify-end">
            <BevestigKnop vraag="Veld verwijderen?" bevestigLabel="Ja, verwijderen" variant="ghost" label={`${naam} verwijderen`} disabled={vast} onBevestig={verwijder}>
              <Trash2 aria-hidden className="size-5" /> Verwijderen
            </BevestigKnop>
          </div>
        </div>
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
      <p className="text-sm text-muted-foreground">
        Voorbeeld: zo ziet het registratieformulier eruit. Je kunt proberen in te vullen; er wordt niets bewaard.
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
