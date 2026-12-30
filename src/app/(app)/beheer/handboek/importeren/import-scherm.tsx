"use client";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { BereikLabel } from "@/kern/ui/labels";
import type { ImportResultaat, Voorbeeld, VoorbeeldRegel } from "@/modules/handboek/import/service";

type Keuzes = {
  bereik: Record<string, string>;
  koppelen: Record<string, string>;
  conflicten: Record<string, "overslaan" | "bijwerken">;
  opruimen: Record<string, "weghalen" | "laten">;
};
const GEEN_KEUZES: Keuzes = { bereik: {}, koppelen: {}, conflicten: {}, opruimen: {} };

const SOORT: Record<VoorbeeldRegel["soort"], { tekst: string; stijl: string }> = {
  nieuw: { tekst: "Nieuw", stijl: "border-succes/70 text-succes" },
  gewijzigd: { tekst: "Gewijzigd", stijl: "border-messing/70 text-messing" },
  ongewijzigd: { tekst: "Ongewijzigd", stijl: "border-border text-muted-foreground" },
  conflict: { tekst: "In de app gewijzigd", stijl: "border-waarschuwing/70 text-waarschuwing" },
  twijfel: { tekst: "Kies", stijl: "border-waarschuwing/70 text-waarschuwing" },
  "bereik-kiezen": { tekst: "Kies vestiging", stijl: "border-waarschuwing/70 text-waarschuwing" },
  gearchiveerd: {
    tekst: "Gearchiveerd, overgeslagen",
    stijl: "border-border text-muted-foreground",
  },
  overgeslagen: { tekst: "Overgeslagen", stijl: "border-border text-muted-foreground" },
};

async function verstuur(
  stap: "voorbeeld" | "bevestigen",
  bestand: File,
  keuzes: Keuzes,
  controlesom?: string,
) {
  const fd = new FormData();
  fd.set("stap", stap);
  fd.set("bestand", bestand);
  fd.set("keuzes", JSON.stringify(keuzes));
  if (controlesom) fd.set("controlesom", controlesom);
  const res = await fetch("/api/handboek/import", { method: "POST", body: fd });
  const data = (await res.json().catch(() => ({}))) as { fout?: string };
  if (!res.ok) throw new Error(data.fout ?? "Er ging iets mis. Probeer het opnieuw.");
  return data;
}

/** Word kiezen → voorbeeld met keuzes → importeren. Het bestand blijft in de browser tot het klaar is. */
export function ImportScherm() {
  const router = useRouter();
  const bestandId = useId();
  const [bestand, setBestand] = useState<File | null>(null);
  const [keuzes, setKeuzes] = useState<Keuzes>(GEEN_KEUZES);
  const [voorbeeld, setVoorbeeld] = useState<Voorbeeld | null>(null);
  const [resultaat, setResultaat] = useState<ImportResultaat | null>(null);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState<"voorbeeld" | "importeren" | null>(null);
  const [alles, setAlles] = useState(false);

  const laad = async (f: File, k: Keuzes) => {
    setBezig("voorbeeld");
    setFout(null);
    try {
      setVoorbeeld((await verstuur("voorbeeld", f, k)) as Voorbeeld);
    } catch (e) {
      setVoorbeeld(null);
      setFout((e as Error).message);
    } finally {
      setBezig(null);
    }
  };

  const kies = (soort: keyof Keuzes, ref: string, waarde: string) => {
    const k = { ...keuzes, [soort]: { ...keuzes[soort], [ref]: waarde } };
    setKeuzes(k);
    if (bestand) void laad(bestand, k);
  };

  const importeer = async () => {
    if (!bestand || !voorbeeld) return;
    setBezig("importeren");
    setFout(null);
    try {
      setResultaat(
        (await verstuur("bevestigen", bestand, keuzes, voorbeeld.controlesom)) as ImportResultaat,
      );
      setVoorbeeld(null);
      setBestand(null);
      setKeuzes(GEEN_KEUZES);
      router.refresh();
    } catch (e) {
      setFout((e as Error).message);
    } finally {
      setBezig(null);
    }
  };

  const telling = useMemo(() => {
    const t = new Map<string, number>();
    for (const r of voorbeeld?.regels ?? []) t.set(r.soort, (t.get(r.soort) ?? 0) + 1);
    return t;
  }, [voorbeeld]);

  const perHoofdstuk = useMemo(() => {
    const groepen = new Map<string, VoorbeeldRegel[]>();
    for (const r of voorbeeld?.regels ?? []) {
      if (!alles && r.soort === "ongewijzigd" && !r.verplaatst) continue;
      groepen.set(r.hoofdstuk, [...(groepen.get(r.hoofdstuk) ?? []), r]);
    }
    return [...groepen];
  }, [voorbeeld, alles]);

  return (
    <section className="flex flex-col gap-6" aria-label="Import">
      <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 sm:p-6">
        <label htmlFor={bestandId} className="font-medium">
          Word-bestand (.docx)
        </label>
        <input
          id={bestandId}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="min-h-12 rounded-lg border border-border bg-background p-2 file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:text-foreground"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setBestand(f);
            setKeuzes(GEEN_KEUZES);
            setVoorbeeld(null);
            setResultaat(null);
            if (f) void laad(f, GEEN_KEUZES);
          }}
        />
        {bezig === "voorbeeld" && (
          <p role="status" className="text-muted-foreground">
            Document wordt gelezen…
          </p>
        )}
      </div>

      {fout && (
        <p role="alert" className="rounded-xl border border-destructive/60 p-4 text-destructive">
          {fout}
        </p>
      )}

      {resultaat && (
        <div role="status" className="rounded-2xl border border-succes/60 bg-card p-4 sm:p-6">
          <p className="font-semibold">Import klaar.</p>
          <p className="text-muted-foreground">
            {resultaat.aangemaakt} nieuwe pagina&apos;s, {resultaat.bijgewerkt} bijgewerkt,{" "}
            {resultaat.ongewijzigd} ongewijzigd, {resultaat.overgeslagen} overgeslagen
            {resultaat.opgeruimd > 0 && `, ${resultaat.opgeruimd} vervangen algemene pagina's weggehaald`}. Alles staat
            als concept in het handboek.
          </p>
        </div>
      )}

      {voorbeeld && (
        <>
          <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 sm:p-6" aria-label="Samenvatting">
            <h2 className="text-xl font-semibold">Wat er verandert</h2>
            <ul className="flex flex-wrap gap-2">
              {[...telling].map(([soort, aantal]) => (
                <li
                  key={soort}
                  className={`rounded-lg border px-2 py-1 text-sm ${SOORT[soort as VoorbeeldRegel["soort"]].stijl}`}
                >
                  {SOORT[soort as VoorbeeldRegel["soort"]].tekst}: {aantal}
                </li>
              ))}
              {voorbeeld.verdwenen.length > 0 && (
                <li className="rounded-lg border border-border px-2 py-1 text-sm text-muted-foreground">
                  Niet meer in Word: {voorbeeld.verdwenen.length}
                </li>
              )}
            </ul>
            {voorbeeld.hoofdstukken.some((h) => h.nieuw || h.weerActief) && (
              <p className="text-sm text-muted-foreground">
                Nieuwe hoofdstukken:{" "}
                {voorbeeld.hoofdstukken
                  .filter((h) => h.nieuw)
                  .map((h) => h.naam)
                  .join(", ") || "geen"}
                .
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {voorbeeld.regels.filter((r) => r.leeg).length} pagina&apos;s zijn nog leeg en komen
              alleen voor de structuur mee.
            </p>
          </div>

          {voorbeeld.blokkades.length > 0 && (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-2xl border border-waarschuwing/60 bg-card p-4 sm:p-6"
            >
              <p className="font-semibold">Eerst nog doen</p>
              <ul className="list-disc pl-5">
                {voorbeeld.blokkades.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          )}

          {voorbeeld.signaleringen.length > 0 && (
            <ul
              className="list-disc rounded-2xl bg-card py-4 pr-4 pl-8 sm:py-6 sm:pr-6 sm:pl-12 text-muted-foreground"
              aria-label="Meldingen bij het document"
            >
              {voorbeeld.signaleringen.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          )}

          <label className="flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              checked={alles}
              onChange={(e) => setAlles(e.target.checked)}
              className="size-6 accent-[var(--messing)]"
            />
            Toon ook ongewijzigde pagina&apos;s
          </label>

          {perHoofdstuk.map(([hoofdstuk, regels]) => (
            <section key={hoofdstuk} className="flex flex-col gap-2" aria-label={hoofdstuk}>
              <h2 className="text-xl font-semibold">{hoofdstuk}</h2>
              <ul className="flex flex-col gap-2">
                {regels.map((r) => (
                  <Regel key={r.ref} r={r} keuzes={keuzes} kies={kies} bezig={bezig !== null} />
                ))}
              </ul>
            </section>
          ))}

          {voorbeeld.verdwenen.length > 0 && (
            <details
              open={voorbeeld.verdwenen.length <= 10}
              className="flex flex-col gap-2 rounded-2xl bg-card p-4 sm:p-6"
            >
              <summary className="flex min-h-12 cursor-pointer items-center text-xl font-semibold">
                Niet meer in het Word-document ({voorbeeld.verdwenen.length})
              </summary>
              <p className="text-muted-foreground">
                Deze pagina&apos;s blijven in het handboek staan, behalve algemene pagina&apos;s die je
                hieronder aanvinkt omdat ze in Word per vestiging zijn opgesplitst. Lege pagina&apos;s die
                nooit in de app zijn gewijzigd staan al aangevinkt.
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {voorbeeld.verdwenen.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center gap-2">
                    {v.titel} <span className="text-sm text-muted-foreground">({v.hoofdstuk})</span>
                    <BereikLabel vestigingNaam={v.vestigingNaam} />
                    {v.vervangenDoor.length > 0 && (
                      <label className="flex min-h-12 w-full items-center gap-3 pl-4 text-sm">
                        <input
                          type="checkbox"
                          className="size-5 accent-messing"
                          checked={v.weghalen}
                          disabled={bezig !== null}
                          onChange={(e) => kies("opruimen", v.id, e.target.checked ? "weghalen" : "laten")}
                        />
                        <span>
                          Weghalen: vervangen door {v.vervangenDoor.join(" en ")}
                        </span>
                      </label>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-lg">
            <BevestigKnop
              vraag="Import uitvoeren? Alles komt als concept binnen."
              bevestigLabel="Ja, importeren"
              onBevestig={importeer}
              variant="default"
              disabled={bezig !== null || voorbeeld.blokkades.length > 0}
            >
              {bezig === "importeren" ? "Bezig met importeren…" : "Importeren"}
            </BevestigKnop>
            {voorbeeld.blokkades.length > 0 && (
              <span className="text-sm text-muted-foreground">Maak eerst de keuzes hierboven.</span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function Regel({
  r,
  keuzes,
  kies,
  bezig,
}: {
  r: VoorbeeldRegel;
  keuzes: Keuzes;
  kies: (soort: keyof Keuzes, ref: string, waarde: string) => void;
  bezig: boolean;
}) {
  const s = SOORT[r.soort];
  const extra = [
    r.verplaatst && "verplaatst",
    r.titelGewijzigd && "titel gewijzigd",
    r.leeg && "leeg",
    r.aantalTabellen > 0 && `${r.aantalTabellen} ${r.aantalTabellen === 1 ? "tabel" : "tabellen"}`,
    r.aantalAfbeeldingen > 0 &&
      `${r.aantalAfbeeldingen} ${r.aantalAfbeeldingen === 1 ? "afbeelding" : "afbeeldingen"}`,
  ].filter(Boolean);

  return (
    <li
      className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4"
      data-testid="import-regel"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{r.titel}</span>
        {r.soort !== "bereik-kiezen" && <BereikLabel vestigingNaam={r.vestigingNaam} />}
        <span
          className={`rounded-lg border border-dashed px-2 py-0.5 text-xs font-medium ${s.stijl}`}
        >
          {s.tekst}
        </span>
        {extra.length > 0 && (
          <span className="text-sm text-muted-foreground">{extra.join(" · ")}</span>
        )}
      </div>
      {r.fragment && <p className="text-sm text-muted-foreground">{r.fragment}</p>}
      {r.signaleringen.length > 0 && (
        <ul className="list-disc pl-5 text-sm text-waarschuwing">
          {r.signaleringen.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}

      {(r.soort === "bereik-kiezen" || r.bereikOpties.length > 0) && (
        <Keuze
          legende="Voor wie geldt deze pagina?"
          naam={`bereik-${r.ref}`}
          gekozen={keuzes.bereik[r.ref] ?? r.bereikGekozen ?? undefined}
          opties={[
            { waarde: "algemeen", label: "Algemeen (alle vestigingen)" },
            ...r.bereikOpties.map((o) => ({ waarde: o.id, label: `Alleen ${o.naam}` })),
            { waarde: "overslaan", label: "Niet importeren" },
          ]}
          onKies={(w) => kies("bereik", r.ref, w)}
          bezig={bezig}
        />
      )}
      {r.kandidaten.length > 0 && (
        <Keuze
          legende="Lijkt op een bestaande pagina. Is het dezelfde?"
          naam={`koppelen-${r.ref}`}
          gekozen={keuzes.koppelen[r.ref]}
          opties={[
            ...r.kandidaten.map((k) => ({
              waarde: k.id,
              label: `Ja, werk "${k.titel}" (${k.hoofdstuk}) bij`,
            })),
            { waarde: "nieuw", label: "Nee, maak een nieuwe pagina" },
          ]}
          onKies={(w) => kies("koppelen", r.ref, w)}
          bezig={bezig}
        />
      )}
      {(r.soort === "conflict" || keuzes.conflicten[r.ref]) && (
        <Keuze
          legende="Deze pagina is na de vorige import in de app aangepast."
          naam={`conflict-${r.ref}`}
          gekozen={keuzes.conflicten[r.ref] ?? "overslaan"}
          opties={[
            { waarde: "overslaan", label: "Laat de versie uit de app staan" },
            {
              waarde: "bijwerken",
              label:
                "Zet de Word-tekst als nieuw concept erop (de app-versie blijft terug te halen)",
            },
          ]}
          onKies={(w) => kies("conflicten", r.ref, w)}
          bezig={bezig}
        />
      )}
    </li>
  );
}

function Keuze(props: {
  legende: string;
  naam: string;
  gekozen: string | undefined;
  opties: { waarde: string; label: string }[];
  onKies: (waarde: string) => void;
  bezig: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-1 rounded-lg border border-waarschuwing/40 p-3">
      <legend className="px-1 text-sm font-medium">{props.legende}</legend>
      {props.opties.map((o) => (
        <label key={o.waarde} className="flex min-h-12 items-center gap-3">
          <input
            type="radio"
            name={props.naam}
            value={o.waarde}
            checked={props.gekozen === o.waarde}
            disabled={props.bezig}
            onChange={() => props.onKies(o.waarde)}
            className="size-6 accent-[var(--messing)]"
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}
