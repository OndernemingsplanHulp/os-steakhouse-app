"use client";
/**
 * Een lijst invullen (ontwerp v3, schermen 3–7). Elke wijziging wordt direct per regel bewaard;
 * Afronden opent een paneel met de open regels en een optionele toelichting. Dezelfde weergave
 * dient ook om een andere dag te bekijken en (manager/beheerder) om een afgeronde lijst te corrigeren.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Button, buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, TITEL } from "@/kern/ui/kop";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { StatusLabel } from "@/kern/ui/labels";
import { Uitklap } from "@/kern/ui/uitklap";
import { cn } from "@/kern/ui/utils";
import { useVerlaatWaarschuwing } from "@/kern/ui/verlaten";
import {
  getal,
  heeftNormen,
  numeriekeNorm,
  perBlad,
  perGroep,
  regelKlaar,
  regelType,
  tePompen,
  type DagRegel,
  type Lijst,
  type NormMelding,
  type RegelInvoer,
  type RegelWaarde,
  type Regeltype,
  type TaakWaarden,
} from "@/modules/registraties/taken";
import { tijd } from "../../../registraties/weergave";
import { STAND_GEWIJZIGD, type StandGewijzigd } from "../../blokken";
import { bewaarRegelActie, bewaarToelichtingActie, corrigeerActie, rondAfActie } from "../../acties";
import { AfvinkSchakelaar } from "../../afvink-schakelaar";

type Props = {
  modus: "invullen" | "bekijken" | "corrigeren";
  /** De dagkiezer naast de titel. */
  kop: ReactNode;
  /** Vorige en volgende lijst, onder de regels. */
  onder: ReactNode;
  afdeling: string;
  basisUrl: string;
  vestigingId: string;
  lijst: Lijst & { id: string; naam: string; versieId: string; afvinken: boolean; verborgen: boolean };
  magBeheren: boolean;
  datum: string;
  morgen: string;
  dagkaart: string;
  regels: DagRegel[];
  waarden: TaakWaarden;
  namen: Record<string, string>;
  ik: { id: string; naam: string };
  concept: { door: string; op: Date } | null;
  afgerond: { id: string; door: string; op: Date; gecorrigeerd: { door: string; op: Date; reden: string } | null } | null;
  magCorrigeren: boolean;
  melding: NormMelding;
};

type Status = { soort: "rust" } | { soort: "bezig" } | { soort: "bewaard"; op: Date } | { soort: "fout"; fout: string };

const zonderWie = ({ klaar, bestel, voorraad, tePompen: p }: RegelWaarde): RegelInvoer => ({ klaar, bestel, voorraad, tePompen: p });
const voornaam = (n: string | undefined) => (n ?? "").trim().split(/\s+/)[0] ?? "";

/** "1,5" → 1.5; leeg of ongeldig → undefined. */
function leesGetal(s: string): number | undefined {
  const t = s.trim().replace(",", ".");
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Instructietekst met aanklikbare e-mailadressen (opent je eigen mailprogramma). */
function MetLinks({ tekst }: { tekst: string }) {
  const delen = tekst.split(/([\w.+-]+@[\w-]+\.[\w.-]+)/g);
  return (
    <>
      {delen.map((d, i) =>
        i % 2 ? (
          <a key={i} href={`mailto:${d}`} className="text-messing underline underline-offset-2">
            {d}
          </a>
        ) : (
          <Fragment key={i}>{d}</Fragment>
        ),
      )}
    </>
  );
}

/** Uitleg bij een lijst of groep: standaard dicht, zodat de taken zelf voorop staan. */
function MeerUitleg({ tekst, className }: { tekst: string; className?: string }) {
  // Eén korte regel (bijv. een uiterste tijd) hoeft niet achter een klik.
  if (tekst.length <= 60 && !tekst.trim().includes("\n")) {
    return (
      <p className={cn(className, "py-3")}>
        <MetLinks tekst={tekst} />
      </p>
    );
  }
  return (
    <Uitklap className={className} kop={<span className="text-sm text-muted-foreground">Meer uitleg</span>}>
      <p className="pb-4 whitespace-pre-line">
        <MetLinks tekst={tekst} />
      </p>
    </Uitklap>
  );
}

export function LijstInvullen(p: Props) {
  const router = useRouter();
  const klaarVoorGebruik = useGehydrateerd();
  const bewerk = p.modus !== "bekijken";
  const [regels, setRegels] = useState<Record<string, RegelWaarde>>(p.waarden.regels);
  const [toelichting, setToelichting] = useState(p.waarden.toelichting ?? "");
  const [toelichtingOpen, setToelichtingOpen] = useState(!!p.waarden.toelichting);
  const [status, setStatus] = useState<Status>(p.concept ? { soort: "bewaard", op: p.concept.op } : { soort: "rust" });
  const [alleenOpen, setAlleenOpen] = useState(false);
  const [afronden, setAfronden] = useState(false);
  const [reden, setReden] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();

  // Automatisch bewaren: lopende opslagen, uitgestelde tekstinvoer en mislukte regels.
  const lopend = useRef(new Set<Promise<unknown>>());
  const uitgesteld = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const mislukt = useRef(new Map<string, RegelInvoer>());
  const [onrustig, setOnrustig] = useState(false);
  const werkOnrust = useCallback(
    () => setOnrustig(lopend.current.size > 0 || uitgesteld.current.size > 0 || mislukt.current.size > 0),
    [],
  );

  const doel = useMemo(
    () => ({ vestigingId: p.vestigingId, lijstId: p.lijst.id, versieId: p.lijst.versieId, datum: p.datum }),
    [p.vestigingId, p.lijst.id, p.lijst.versieId, p.datum],
  );

  const bewaar = useCallback(
    (regelId: string, invoer: RegelInvoer) => {
      setStatus({ soort: "bezig" });
      const pr = bewaarRegelActie({ ...doel, regelId, waarde: invoer }).then((r) => {
        lopend.current.delete(pr);
        if (r.ok) {
          mislukt.current.delete(regelId);
          setStatus({ soort: "bewaard", op: new Date(r.data.op) });
        } else {
          mislukt.current.set(regelId, invoer);
          setStatus({ soort: "fout", fout: r.fout });
        }
        werkOnrust();
      });
      lopend.current.add(pr);
      werkOnrust();
    },
    [doel, werkOnrust],
  );

  /** Alles wat nog moet worden bewaard nu versturen en wachten tot het klaar is. */
  const leegWachtrij = useCallback(async () => {
    for (const [regelId, t] of uitgesteld.current) {
      clearTimeout(t);
      uitgesteld.current.delete(regelId);
    }
    await Promise.all([...lopend.current]);
  }, []);

  const zet = (regelId: string, invoer: RegelInvoer, uitstel = false) => {
    const nieuw: RegelWaarde = { ...regels[regelId], ...invoer, door: p.ik.id, op: new Date().toISOString() };
    setRegels((oud) => ({ ...oud, [regelId]: { ...oud[regelId], ...invoer, door: p.ik.id, op: nieuw.op } }));
    if (p.modus !== "invullen") return;
    const t = uitgesteld.current.get(regelId);
    if (t) clearTimeout(t);
    uitgesteld.current.delete(regelId);
    if (!uitstel) return bewaar(regelId, zonderWie(nieuw));
    // Tekst en getallen: even wachten tot je klaar bent met typen.
    uitgesteld.current.set(
      regelId,
      setTimeout(() => {
        uitgesteld.current.delete(regelId);
        bewaar(regelId, zonderWie(nieuw));
      }, 800),
    );
    werkOnrust();
  };

  const opnieuw = () => {
    for (const [regelId, invoer] of mislukt.current) bewaar(regelId, invoer);
  };

  const bewaarToelichting = () => {
    if (p.modus !== "invullen" || toelichting === (p.waarden.toelichting ?? "")) return;
    setStatus({ soort: "bezig" });
    const pr = bewaarToelichtingActie({ ...doel, toelichting }).then((r) => {
      lopend.current.delete(pr);
      setStatus(r.ok ? { soort: "bewaard", op: new Date(r.data.op) } : { soort: "fout", fout: r.fout });
      werkOnrust();
    });
    lopend.current.add(pr);
    werkOnrust();
  };

  // Waarschuwen bij weggaan terwijl er nog iets niet bewaard is (of corrigeren nog bezig is).
  // Een klik binnen de app is geen probleem zolang het bewaren op de achtergrond lukt.
  useVerlaatWaarschuwing(onrustig || p.modus === "corrigeren", status.soort === "fout" || p.modus === "corrigeren");

  // Wat collega's op een ander apparaat invullen: ophalen als je terugkomt naar dit scherm.
  useEffect(() => {
    if (p.modus !== "invullen") return;
    const h = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, [p.modus, router]);
  const [vorige, setVorige] = useState(p.waarden);
  if (vorige !== p.waarden) {
    setVorige(p.waarden);
    if (!onrustig) setRegels(p.waarden.regels);
  }

  const type = (r: { groep?: string }) => regelType(p.lijst, r);
  const klaar = p.regels.filter((r) => regelKlaar(type(r), regels[r.id])).length;
  const open = p.regels.filter((r) => !regelKlaar(type(r), regels[r.id]));
  const zichtbaar = alleenOpen ? open : p.regels;
  // De linkerkolom telt direct mee tijdens het afvinken.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent<StandGewijzigd>(STAND_GEWIJZIGD, { detail: { id: p.lijst.id, klaar } }));
  }, [p.lijst.id, klaar]);
  const isBestel = p.lijst.type === "bestel";
  // Afvinken uit (SPEC §13.28): werkdocument; invulvelden (bestel, voorraad) blijven en worden per dag bewaard.
  const afv = p.lijst.afvinken;
  const heeftBestel = p.regels.some((r) => type(r) === "bestel");
  const velden = afv || heeftBestel || p.lijst.type === "inventaris";

  const rondAf = () =>
    start(async () => {
      setFout(null);
      await leegWachtrij();
      if (mislukt.current.size) return setFout("Niet alles is bewaard. Controleer je verbinding en probeer opnieuw.");
      const r = await rondAfActie({ ...doel, toelichting });
      if (!r.ok) return setFout(r.fout);
      // Blijf bij de lijst; die staat nu vast en de linkerkolom toont hem als klaar.
      setAfronden(false);
      router.refresh();
    });

  const corrigeer = () =>
    start(async () => {
      setFout(null);
      const schoon = Object.fromEntries(Object.entries(regels).map(([k, w]) => [k, zonderWie(w)]));
      const r = await corrigeerActie({ vorigeId: p.afgerond!.id, regels: schoon, toelichting, reden });
      if (!r.ok) return setFout(r.fout);
      router.push(`${p.basisUrl}?datum=${p.datum}`);
      router.refresh();
    });

  const wie = (w: RegelWaarde | undefined) =>
    w?.op ? `${voornaam(w.door === p.ik.id ? p.ik.naam : p.namen[w.door ?? ""])} · ${tijd(new Date(w.op))}` : "";

  const isDagkaart = p.lijst.type === "dagkaart";
  // Bij een dagkaart zegt de datum het al.
  const kopregel = isDagkaart ? "" : p.lijst.voorMorgen ? `Voor morgen (${p.morgen}) · dagkaart van ${p.dagkaart}` : "";
  const gegroepeerd = !!p.lijst.groepen?.length;
  const bladen = perBlad(p.lijst, zichtbaar);
  const smal = perBlad(p.lijst, p.regels).some((b) => b.rechts.length > 0);
  const bestelRegels = p.regels.filter((r) => type(r) === "bestel" && regels[r.id]?.bestel);

  const bestelTekst = (naam: string, r: DagRegel[]) => `${naam} voor ${p.morgen}\n${r.map((x) => `- ${x.tekst}: ${regels[x.id]!.bestel}`).join("\n")}`;

  return (
    <Inhoudsvlak className={cn("gap-0", (velden || p.modus === "corrigeren") && "pb-0")}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className={TITEL}>{p.lijst.naam}</h1>
        {p.kop}
      </div>
      <div className="mt-2 mb-4 flex flex-wrap items-center gap-x-4">
        <p className="flex-1 text-sm text-muted-foreground">
          {[p.afdeling, !afv && "Werkdocument", kopregel].filter(Boolean).join(" · ")}
        </p>
        {p.lijst.verborgen && <StatusLabel status="verborgen" />}
        {p.magBeheren && <AfvinkSchakelaar lijstId={p.lijst.id} aan={afv} />}
      </div>
      {afv && (
        // Voortgang blijft in beeld tijdens het scrollen.
        <div className="sticky top-(--balk) z-10 mb-4 bg-background/95 pb-2 backdrop-blur">
          <div className="flex min-h-12 items-center gap-4">
            <p className="flex-1 text-sm text-muted-foreground" aria-live="polite">
              {klaar} van {p.regels.length} {isBestel ? "ingevuld" : "klaar"}
            </p>
            {bewerk && !isBestel && (
              <button
                type="button"
                role="switch"
                aria-checked={alleenOpen}
                onClick={() => setAlleenOpen((x) => !x)}
                className="flex min-h-12 items-center gap-3 text-sm text-muted-foreground"
              >
                <span className={cn("relative h-6 w-10 rounded-full border border-border bg-secondary transition-colors", alleenOpen && "border-messing bg-messing")}>
                  <span className={cn("absolute top-0.5 left-0.5 size-[18px] rounded-full bg-muted-foreground transition-transform", alleenOpen && "translate-x-4 bg-background")} />
                </span>
                Alleen open tonen
              </button>
            )}
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-messing transition-[width]" style={{ width: `${p.regels.length ? (klaar / p.regels.length) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      {p.modus === "bekijken" && velden && (
        <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground" role="status">
          <span className="font-semibold text-foreground">
            {p.afgerond ? `Afgerond om ${tijd(p.afgerond.op)} door ${p.afgerond.door}.` : "Alleen te bekijken."}
          </span>
          {p.afgerond ? "Afgevinkte regels liggen vast; een manager kan corrigeren." : "Je kunt alleen de lijsten van vandaag invullen."}
        </p>
      )}

      {p.melding && (
        <p className="mb-3 rounded-xl border border-waarschuwing/40 bg-waarschuwing/10 px-4 py-3 text-sm text-waarschuwing">
          {p.melding.soort === "leeg"
            ? `Dagkaart leeg: voor ${p.dagkaart} staan bij deze lijst geen normen. Vul ze aan of bevestig in Beheer dat leeg juist is.`
            : [
                p.melding.leegIn && `Voor ${p.dagkaart} staan er geen normen bij ${p.melding.leegIn.join(", ")}. Vul ze aan of bevestig in Beheer dat leeg juist is.`,
                p.melding.aantal > 0 && `${p.melding.aantal} ${p.melding.aantal === 1 ? "norm ontbreekt" : "normen ontbreken"} op deze dagkaart. Vul ze aan in Beheer.`,
              ]
                .filter(Boolean)
                .join(" ")}
        </p>
      )}

      {p.lijst.instructie && (
        <MeerUitleg className="mb-3 rounded-2xl bg-card px-4 sm:px-6" tekst={p.lijst.instructie} />
      )}

      {p.regels.length === 0 ? (
        <p className="rounded-2xl bg-card p-4 sm:p-6 text-muted-foreground">Op deze dag staan er geen regels op deze lijst.</p>
      ) : (
        <fieldset disabled={!klaarVoorGebruik || !bewerk} className="contents">
          <legend className="sr-only">{p.lijst.naam}</legend>
          {/* Links en rechts zoals op het papieren blad; op een smal scherm onder elkaar. */}
          <div className="flex flex-col gap-3">
            {bladen.map((b) => (
              <div key={b.blad} className={cn("grid items-start gap-3", smal && "lg:grid-cols-2")}>
                {[b.links, b.rechts].map((kant, k) => (
                  <div key={k} className={cn("flex min-w-0 flex-col gap-3", kant.length === 0 && "max-lg:hidden", !smal && k === 1 && "hidden")}>
                    {kant.map((g) => (
                      <section key={g.id} aria-label={g.naam || undefined} className="rounded-2xl bg-card p-2">
                        {(g.naam || type({ groep: g.id }) !== "checklist") && (
                          <Kolommen
                            type={type({ groep: g.id })}
                            kolom={g.kolom ?? p.lijst.kolom}
                            afvinken={afv}
                            groep={g.naam}
                            onder={g.voorMorgen ? `voor ${p.morgen}` : ""}
                            nummers={!gegroepeerd || !!g.nummers}
                            smal={smal}
                          />
                        )}
                        {g.regels.map((r, i) => (
                          <Rij
                            key={r.id}
                            type={type(r)}
                            regel={r}
                            nr={!gegroepeerd ? p.regels.indexOf(r) + 1 : g.nummers ? p.regels.filter((x) => x.groep === g.id).indexOf(r) + 1 : null}
                            smal={smal}
                            eerste={i === 0}
                            w={regels[r.id]}
                            wie={wie(regels[r.id])}
                            zet={zet}
                            bewerk={bewerk}
                            afvinken={afv}
                            // Hele groep zonder normen: de melding bovenaan is genoeg.
                            dagLeeg={p.regels.every((x) => x.groep !== r.groep || !x.norm)}
                          />
                        ))}
                        {g.notitie && (
                          <MeerUitleg className="border-t border-border px-4" tekst={g.notitie} />
                        )}
                      </section>
                    ))}
                  </div>
                ))}
              </div>
            ))}
            {alleenOpen && zichtbaar.length === 0 && <p className="rounded-2xl bg-card p-4 sm:p-6 text-muted-foreground">Alles is klaar.</p>}
          </div>
        </fieldset>
      )}

      {heeftBestel && (
        <section aria-labelledby="te-bestellen" className="mt-3 rounded-2xl bg-card p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <h2 id="te-bestellen" className="flex-1 font-semibold">
              Te bestellen ({bestelRegels.length})
            </h2>
            {!gegroepeerd && <KopieerKnop tekst={bestelTekst(p.lijst.naam, bestelRegels)} uit={bestelRegels.length === 0} />}
          </div>
          {bestelRegels.length === 0 && <p className="mt-2 text-muted-foreground">Vul hierboven bij Bestel in wat je bestelt.</p>}
          {/* Per leverancier een eigen kopieerknop: elke bestelling gaat apart de deur uit. */}
          {perGroep(p.lijst, bestelRegels).map((g) => (
            <div key={g.id} className="mt-2 flex items-start gap-3 text-muted-foreground">
              <div className="min-w-0 flex-1">
                {g.naam && <h3 className="font-semibold text-foreground">{g.naam}</h3>}
                {g.regels.map((r) => (
                  <p key={r.id}>
                    {r.tekst}: <span className="text-foreground">{regels[r.id]!.bestel}</span>
                  </p>
                ))}
              </div>
              {gegroepeerd && <KopieerKnop tekst={bestelTekst(g.naam || p.lijst.naam, g.regels)} label={g.naam} uit={false} />}
            </div>
          ))}
        </section>
      )}

      {!velden ? null : p.modus === "bekijken" ? (
        toelichting && (
          <div className="mt-4 rounded-2xl bg-card p-4 sm:p-6">
            <p className="text-sm text-muted-foreground">Toelichting</p>
            <p className="whitespace-pre-line">{toelichting}</p>
          </div>
        )
      ) : toelichtingOpen ? (
        <div className="mt-4">
          <label htmlFor="toelichting" className="mb-2 block text-sm text-muted-foreground">
            Toelichting (optioneel)
          </label>
          <textarea
            id="toelichting"
            value={toelichting}
            maxLength={2000}
            onChange={(e) => setToelichting(e.target.value)}
            onBlur={bewaarToelichting}
            className="min-h-24 w-full rounded-xl border border-input bg-background px-4 py-3 text-base"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setToelichtingOpen(true)}
          className="mt-4 min-h-12 self-start rounded-xl border border-dashed border-border px-4 text-muted-foreground hover:bg-card"
        >
          + Toelichting toevoegen
        </button>
      )}

      {p.onder}

      {/* Onderbalk (niet bij een werkdocument zonder invulvelden); blijft onder in beeld, naast de linkerkolom. */}
      <div className={cn("sticky bottom-0 z-10 mt-auto border-t border-border bg-background/95 backdrop-blur", !velden && p.modus !== "corrigeren" && "hidden")}>
        <div className="flex flex-wrap items-center gap-3 py-3">
          {p.modus === "invullen" && (
            <>
              <p className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
                {status.soort === "fout" ? (
                  <span role="alert" className="text-destructive">
                    Niet bewaard: {status.fout}{" "}
                    <button type="button" onClick={opnieuw} className="underline underline-offset-2">
                      Opnieuw proberen
                    </button>
                  </span>
                ) : (
                  <>
                    <span className={cn("size-2 rounded-full", status.soort === "bezig" || onrustig ? "bg-waarschuwing" : "bg-succes")} aria-hidden />
                    {status.soort === "bezig" || onrustig
                      ? "Bezig met bewaren…"
                      : status.soort === "bewaard"
                        ? `Automatisch bewaard om ${tijd(status.op)}`
                        : "Wat je invult, wordt automatisch bewaard"}
                  </>
                )}
              </p>
              {afv && (
                <Button type="button" disabled={!klaarVoorGebruik || bezig} onClick={() => setAfronden(true)}>
                  Afronden…
                </Button>
              )}
            </>
          )}
          {p.modus === "bekijken" && (
            <>
              <p className="min-w-0 flex-1 text-sm text-muted-foreground">
                {p.afgerond
                  ? `Afgerond om ${tijd(p.afgerond.op)} door ${p.afgerond.door}${p.afgerond.gecorrigeerd ? ` · gecorrigeerd door ${p.afgerond.gecorrigeerd.door} (${p.afgerond.gecorrigeerd.reden})` : ""}`
                  : p.concept
                    ? `Niet afgerond · laatst bijgewerkt om ${tijd(p.concept.op)} door ${p.concept.door}`
                    : "Niet ingevuld op deze dag"}
              </p>
              {p.magCorrigeren && (
                <Link href={`${p.basisUrl}?datum=${p.datum}&corrigeren=1`} className={buttonVariants({ variant: "outline" })}>
                  Corrigeren
                </Link>
              )}
            </>
          )}
          {p.modus === "corrigeren" && (
            <>
              <label htmlFor="reden" className="sr-only">
                Reden van de correctie
              </label>
              <input
                id="reden"
                value={reden}
                maxLength={1000}
                onChange={(e) => setReden(e.target.value)}
                placeholder="Reden van de correctie (verplicht)"
                className="h-12 min-w-0 flex-1 rounded-xl border border-input bg-background px-4 text-base"
              />
              <Link href={`${p.basisUrl}?datum=${p.datum}`} className={buttonVariants({ variant: "ghost" })}>
                Annuleren
              </Link>
              <Button type="button" disabled={bezig || !reden.trim()} onClick={corrigeer}>
                Correctie opslaan
              </Button>
            </>
          )}
          {fout && p.modus !== "invullen" && (
            <p role="alert" className="w-full text-sm text-destructive">
              {fout}
            </p>
          )}
        </div>
      </div>

      {afronden && (
        <AfrondPaneel
          open={open.filter((r) => type(r) !== "bestel")}
          isBestel={isBestel}
          toelichting={toelichting}
          setToelichting={setToelichting}
          bezig={bezig}
          fout={fout}
          sluit={() => setAfronden(false)}
          rondAf={rondAf}
        />
      )}
    </Inhoudsvlak>
  );
}

/** Volgnummer zoals op de papieren lijst. */
function Nr({ nr }: { nr: number | null }) {
  if (nr === null) return null;
  return <span className="w-6 shrink-0 text-right text-sm text-muted-foreground tabular-nums">{nr}</span>;
}

function Kolommen(p: { type: Regeltype; kolom: string; afvinken: boolean; groep: string; onder: string; nummers: boolean; smal: boolean }) {
  return (
    <div className="flex gap-3 px-4 pt-3 pb-1 text-xs tracking-wider text-muted-foreground uppercase" aria-hidden>
      {p.nummers && <span className="w-6 shrink-0 text-right">{!p.groep && "#"}</span>}
      <span className={cn("min-w-0 flex-1", p.groep && "text-sm font-semibold text-foreground")}>
        {p.groep || "Product"}
        {p.onder && <span className="block text-xs font-normal tracking-normal text-muted-foreground normal-case">{p.onder}</span>}
      </span>
      {heeftNormen(p.type) && <span className={cn("shrink-0", p.smal && p.type === "bestel" ? "w-22 sm:w-28" : "w-32 lg:w-44")}>{p.kolom || "Norm"}</span>}
      {p.type === "hoeveelheden" ? (
        <>
          {!p.smal && p.afvinken && <span className="hidden w-24 lg:block" />}
          {p.afvinken && <span className="w-8 text-center">Klaar</span>}
        </>
      ) : p.type === "checklist" ? null : p.type === "bestel" ? (
        <span className={p.smal ? "w-20 shrink-0 sm:w-24" : "w-28 sm:w-32"}>Bestel</span>
      ) : (
        <>
          <span className="w-24">Voorraad</span>
          <span className="w-24">Te pompen</span>
          {p.afvinken && <span className="w-12 text-center">Gedaan</span>}
        </>
      )}
    </div>
  );
}

/**
 * Vakje (WCAG 1.4.11: rand met minstens 3:1 contrast; 32 px, de hele regel is het aanraakvlak).
 * Bij hover/focus van de regel kleurt de rand goud, zodat zichtbaar is dat je kunt aanvinken.
 */
function Vinkje({ aan, bewerk = true }: { aan: boolean; bewerk?: boolean }) {
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg border-2 transition-colors",
        aan ? "border-messing bg-messing" : "border-[#8a8a8a] bg-background",
        bewerk && !aan && "group-hover:border-messing group-focus-visible:border-messing",
        !bewerk && "opacity-70",
      )}
      aria-hidden
    >
      {aan && <Check className="size-5 text-background" strokeWidth={3.25} />}
    </span>
  );
}

function Norm({ norm, groot, dagLeeg }: { norm: string; groot?: boolean; dagLeeg?: boolean }) {
  if (!norm && dagLeeg) return null;
  if (!norm) return <span className="text-sm text-waarschuwing">norm ontbreekt</span>;
  return <span className={cn(groot && "text-lg font-semibold")}>{norm}</span>;
}

function Rij({
  type,
  regel,
  nr,
  smal,
  eerste,
  w,
  wie,
  zet,
  bewerk,
  afvinken,
  dagLeeg,
}: {
  type: Regeltype;
  regel: DagRegel;
  nr: number | null;
  smal: boolean;
  eerste: boolean;
  w: RegelWaarde | undefined;
  wie: string;
  zet: (id: string, invoer: RegelInvoer, uitstel?: boolean) => void;
  bewerk: boolean;
  afvinken: boolean;
  dagLeeg: boolean;
}) {
  const rand = cn(!eerste && "border-t border-border");
  if (!afvinken && (type === "checklist" || type === "hoeveelheden")) {
    return (
      <div className={cn("flex min-h-16 items-center gap-3 px-4 py-2 text-base", rand)}>
        <Nr nr={nr} />
        <span className="min-w-0 flex-1">{regel.tekst}</span>
        {type === "hoeveelheden" && (
          <span className="w-32 shrink-0 lg:w-44">
            <Norm norm={regel.norm} groot dagLeeg={dagLeeg} />
          </span>
        )}
      </div>
    );
  }
  if (type === "checklist" || type === "hoeveelheden") {
    const aan = w?.klaar === true;
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={aan}
        onClick={() => zet(regel.id, { klaar: !aan })}
        className={cn(
          "group flex min-h-16 w-full items-center gap-3 rounded-xl px-4 py-2 text-left text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/60 enabled:cursor-pointer enabled:hover:bg-secondary enabled:active:scale-[.995] disabled:opacity-100",
          rand,
          !bewerk && "cursor-default",
        )}
      >
        <Nr nr={nr} />
        <span className={cn("min-w-0 flex-1", aan && "text-muted-foreground")}>
          {regel.tekst}
          {aan && <span className={cn("block text-xs", !smal && "lg:hidden")}>{wie}</span>}
        </span>
        {type === "hoeveelheden" && (
          <span className={cn("w-32 shrink-0 lg:w-44", aan && "text-muted-foreground")}>
            <Norm norm={regel.norm} groot dagLeeg={dagLeeg} />
          </span>
        )}
        {!smal && <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground lg:block">{aan ? wie : ""}</span>}
        <Vinkje aan={aan} bewerk={bewerk} />
      </button>
    );
  }
  if (type === "bestel") {
    return (
      <div className={cn("flex min-h-16 items-center gap-3 px-4 py-2", rand)}>
        <Nr nr={nr} />
        <span className="min-w-0 flex-1">{regel.tekst}</span>
        <span className={smal ? "w-22 shrink-0 wrap-anywhere sm:w-28" : "w-32 lg:w-44"}>
          <Norm norm={regel.norm} groot dagLeeg={dagLeeg} />
        </span>
        <input
          aria-label={`Bestel ${regel.tekst}`}
          value={w?.bestel ?? ""}
          maxLength={100}
          onChange={(e) => zet(regel.id, { bestel: e.target.value }, true)}
          className={cn("h-12 rounded-xl border border-input bg-background px-3 text-base", smal ? "w-20 shrink-0 sm:w-24" : "w-28 sm:w-32", w?.bestel && "border-messing/60")}
        />
      </div>
    );
  }
  // Inventaris (sauzen): voorraad invullen, Te pompen rekent de app uit als de norm eenduidig is.
  const berekend = tePompen(regel.norm, w?.voorraad);
  const handmatig = numeriekeNorm(regel.norm) === null;
  const aan = w?.klaar === true;
  return (
    <div className={cn("flex min-h-16 items-center gap-3 px-4 py-2", rand)}>
      <Nr nr={nr} />
      <span className="min-w-0 flex-1">{regel.tekst}</span>
      <span className="w-32 lg:w-44">
        <Norm norm={regel.norm} dagLeeg={dagLeeg} />
      </span>
      <GetalVeld label={`Voorraad ${regel.tekst}`} waarde={w?.voorraad} zet={(n) => zet(regel.id, { voorraad: n }, true)} />
      {handmatig ? (
        <GetalVeld label={`Te pompen ${regel.tekst}`} waarde={w?.tePompen} zet={(n) => zet(regel.id, { tePompen: n }, true)} />
      ) : (
        <span className="flex h-12 w-24 items-center rounded-xl bg-secondary px-3 text-muted-foreground" aria-label={`Te pompen ${regel.tekst}`}>
          {berekend === null ? "—" : getal(berekend)}
        </span>
      )}
      {afvinken && (
        <button
          type="button"
          role="checkbox"
          aria-checked={aan}
          aria-label={`${regel.tekst} gedaan`}
          onClick={() => zet(regel.id, { klaar: !aan })}
          className="group grid size-12 place-items-center rounded-xl enabled:hover:bg-secondary"
        >
          <Vinkje aan={aan} bewerk={bewerk} />
        </button>
      )}
    </div>
  );
}

function GetalVeld({ label, waarde, zet }: { label: string; waarde: number | undefined; zet: (n: number | undefined) => void }) {
  const [tekst, setTekst] = useState(waarde === undefined ? "" : getal(waarde));
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={tekst}
      onChange={(e) => {
        setTekst(e.target.value);
        zet(leesGetal(e.target.value));
      }}
      className="h-12 w-24 rounded-xl border border-input bg-background px-3 text-base"
    />
  );
}

function KopieerKnop({ tekst, uit, label }: { tekst: string; uit: boolean; label?: string }) {
  const [gekopieerd, setGekopieerd] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      disabled={uit}
      aria-label={label ? `Kopieer lijst ${label}` : undefined}
      onClick={async () => {
        await navigator.clipboard.writeText(tekst);
        setGekopieerd(true);
        setTimeout(() => setGekopieerd(false), 1500);
      }}
    >
      {gekopieerd ? "Gekopieerd ✓" : "Kopieer lijst"}
    </Button>
  );
}

function AfrondPaneel(p: {
  open: DagRegel[];
  isBestel: boolean;
  toelichting: string;
  setToelichting: (t: string) => void;
  bezig: boolean;
  fout: string | null;
  sluit: () => void;
  rondAf: () => void;
}) {
  const eerste = useRef<HTMLButtonElement>(null);
  const { sluit } = p;
  useEffect(() => eerste.current?.focus(), []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && sluit();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [sluit]);
  const n = p.open.length;
  let vraag: ReactNode = "Lijst afronden?";
  if (n && !p.isBestel) vraag = `Afronden met ${n} open ${n === 1 ? "regel" : "regels"}?`;
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/55" onClick={p.sluit}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="afronden-titel"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-2xl overflow-auto rounded-t-3xl border border-border bg-card p-4 sm:p-6"
      >
        <h2 id="afronden-titel" className="text-xl font-semibold">
          {vraag}
        </h2>
        <p className="mt-1 text-muted-foreground">Daarna kan alleen een manager de lijst nog corrigeren.</p>
        {n > 0 && !p.isBestel && (
          <>
            <p className="mt-3 text-sm text-muted-foreground">Niet afgevinkt:</p>
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {p.open.slice(0, 12).map((r) => (
                <li key={r.id}>{r.tekst}</li>
              ))}
              {n > 12 && <li>en nog {n - 12} andere</li>}
            </ul>
          </>
        )}
        <label htmlFor="af-toelichting" className="mt-4 mb-2 block text-sm text-muted-foreground">
          Toelichting (optioneel)
        </label>
        <textarea
          id="af-toelichting"
          value={p.toelichting}
          maxLength={2000}
          onChange={(e) => p.setToelichting(e.target.value)}
          placeholder={n && !p.isBestel ? "Bijv. waarom een regel open is gebleven" : undefined}
          className="min-h-24 w-full rounded-xl border border-input bg-background px-4 py-3 text-base"
        />
        {p.fout && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {p.fout}
          </p>
        )}
        <div className="mt-4 flex justify-end gap-3">
          <Button ref={eerste} type="button" variant="outline" onClick={p.sluit}>
            Verder invullen
          </Button>
          <Button type="button" disabled={p.bezig} onClick={p.rondAf}>
            Ja, afronden
          </Button>
        </div>
      </div>
    </div>
  );
}
