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
import { Input, Tekstvak } from "@/kern/ui/input";
import { StatusLabel } from "@/kern/ui/labels";
import { Leeg, Melding } from "@/kern/ui/melding";
import { Schakelaar } from "@/kern/ui/schakelaar";
import { ToevoegKnop } from "@/kern/ui/toevoeg-knop";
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
import { Dagbalk } from "../../../dagbalk";
import { AfrondPaneel, BalkKnoppen, BalkTekst, BewaarStand, Invulbalk, probeer, RedenVeld, WACHTTIJD, type BewaarStatus } from "../../../registraties/invulbalk";
import { tijd } from "../../../registraties/weergave";
import { STAND_GEWIJZIGD, type StandGewijzigd } from "../../blokken";
import { bewaarRegelActie, bewaarToelichtingActie, corrigeerActie, rondAfActie } from "../../acties";

type Props = {
  modus: "invullen" | "bekijken" | "corrigeren";
  /** Vorige en volgende lijst, onder de regels. */
  onder: ReactNode;
  afdeling: string;
  basisUrl: string;
  vestigingId: string;
  lijst: Lijst & { id: string; naam: string; versieId: string; afvinken: boolean; verborgen: boolean };
  datum: string;
  vandaag: string;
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

/** De dagbalk blijft staan bij het wisselen van dag (focus en voorlezen); de lijst eronder begint opnieuw. */
export function LijstInvullen(p: Props) {
  // Afvinken uit (SPEC §13.28): werkdocument; invulvelden (bestel, voorraad) blijven en worden per dag bewaard.
  const velden = p.lijst.afvinken || p.lijst.type === "inventaris" || p.regels.some((r) => regelType(p.lijst, r) === "bestel");
  const corrigeren = p.modus === "corrigeren";
  return (
    <Inhoudsvlak className={cn("gap-0", (velden || corrigeren) && "pb-0")}>
      <Dagbalk
        className="mb-4 sm:mb-6"
        datum={p.datum}
        vandaag={p.vandaag}
        // Tijdens corrigeren geen andere dag kiezen: dan raak je de correctie kwijt.
        basisUrl={corrigeren ? undefined : p.basisUrl}
        toekomst
        zin={corrigeren ? "Je corrigeert een andere dag." : `Je bekijkt een andere dag.${velden ? " Alleen vandaag kun je invullen." : ""}`}
      />
      <LijstVanDag key={`${p.lijst.versieId}-${p.datum}-${p.modus}`} {...p} velden={velden} />
    </Inhoudsvlak>
  );
}

function LijstVanDag({ velden, ...p }: Props & { velden: boolean }) {
  const router = useRouter();
  const klaarVoorGebruik = useGehydrateerd();
  const bewerk = p.modus !== "bekijken";
  const [regels, setRegels] = useState<Record<string, RegelWaarde>>(p.waarden.regels);
  const [toelichting, setToelichting] = useState(p.waarden.toelichting ?? "");
  const [toelichtingOpen, setToelichtingOpen] = useState(!!p.waarden.toelichting);
  const [status, setStatus] = useState<BewaarStatus>(p.concept ? { soort: "bewaard", op: p.concept.op } : { soort: "rust" });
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
      const pr = probeer(bewaarRegelActie({ ...doel, regelId, waarde: invoer })).then((r) => {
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
      }, WACHTTIJD),
    );
    werkOnrust();
  };

  const opnieuw = () => {
    for (const [regelId, invoer] of mislukt.current) bewaar(regelId, invoer);
  };

  const bewaarToelichting = () => {
    if (p.modus !== "invullen" || toelichting === (p.waarden.toelichting ?? "")) return;
    setStatus({ soort: "bezig" });
    const pr = probeer(bewaarToelichtingActie({ ...doel, toelichting })).then((r) => {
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
  // Wat er bij afronden als open wordt genoemd: een leeg bestelveld is gewoon niets nodig.
  const teMelden = p.lijst.type === "bestel" ? [] : open.filter((r) => type(r) !== "bestel");
  // De linkerkolom telt direct mee tijdens het afvinken.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent<StandGewijzigd>(STAND_GEWIJZIGD, { detail: { id: p.lijst.id, klaar } }));
  }, [p.lijst.id, klaar]);
  const isBestel = p.lijst.type === "bestel";
  const afv = p.lijst.afvinken;
  const heeftBestel = p.regels.some((r) => type(r) === "bestel");

  const rondAf = () =>
    start(async () => {
      setFout(null);
      await leegWachtrij();
      if (mislukt.current.size) return setFout("Niet alles is bewaard. Controleer je verbinding en probeer opnieuw.");
      const r = await probeer(rondAfActie({ ...doel, toelichting }));
      if (!r.ok) return setFout(r.fout);
      // Blijf bij de lijst; die staat nu vast en de linkerkolom toont hem als klaar.
      setAfronden(false);
      router.refresh();
    });

  const corrigeer = () =>
    start(async () => {
      setFout(null);
      const schoon = Object.fromEntries(Object.entries(regels).map(([k, w]) => [k, zonderWie(w)]));
      const r = await probeer(corrigeerActie({ vorigeId: p.afgerond!.id, regels: schoon, toelichting, reden }));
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
  const naastElkaar = perBlad(p.lijst, p.regels).some((b) => b.rechts.length > 0);
  const bestelRegels = p.regels.filter((r) => type(r) === "bestel" && regels[r.id]?.bestel);

  const bestelTekst = (naam: string, r: DagRegel[]) => `${naam} voor ${p.morgen}\n${r.map((x) => `- ${x.tekst}: ${regels[x.id]!.bestel}`).join("\n")}`;

  return (
    <>
      <h1 className={TITEL}>{p.lijst.naam}</h1>
      <div className="mt-2 mb-4 flex flex-wrap items-center gap-x-4">
        <p className="flex-1 text-sm text-muted-foreground">
          {[p.afdeling, !afv && "Werkdocument, zonder afvinken", kopregel].filter(Boolean).join(" · ")}
        </p>
        {p.lijst.verborgen && <StatusLabel status="verborgen" />}
      </div>
      {afv && (
        // Voortgang blijft in beeld tijdens het scrollen, onder de dagbalk.
        <div className={cn("mb-4 bg-background/95 pb-2 backdrop-blur", p.modus === "invullen" && "sticky top-[calc(var(--balk)+3.5rem)] z-10")}>
          <div className="flex min-h-12 items-center gap-4">
            <p className="flex-1 text-sm text-muted-foreground" aria-live="polite">
              {klaar} van {p.regels.length} {isBestel ? "ingevuld" : "klaar"}
            </p>
            {bewerk && !isBestel && (
              <Schakelaar aan={alleenOpen} zet={setAlleenOpen} label="Alleen open tonen" zichtbaarLabel="Alleen open tonen" />
            )}
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-messing transition-[width]" style={{ width: `${p.regels.length ? (klaar / p.regels.length) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      {p.modus === "bekijken" &&
        velden &&
        p.afgerond && (
          <Melding soort="gelukt" className="mb-4 text-sm">
            Afgerond om {tijd(p.afgerond.op)} door {p.afgerond.door}. Afgevinkte regels liggen vast; een manager kan corrigeren.
          </Melding>
        )}

      {p.melding && (
        <Melding soort="waarschuwing" className="mb-4 text-sm">
          {p.melding.soort === "leeg"
            ? `Dagkaart leeg: voor ${p.dagkaart} staan bij deze takenlijst geen aantallen. Vul ze aan of bevestig in Beheer dat leeg juist is.`
            : [
                p.melding.leegIn && `Voor ${p.dagkaart} staan er geen aantallen bij ${p.melding.leegIn.join(", ")}. Vul ze aan of bevestig in Beheer dat leeg juist is.`,
                p.melding.aantal > 0 && `${p.melding.aantal} ${p.melding.aantal === 1 ? "aantal ontbreekt" : "aantallen ontbreken"} op deze dagkaart. Vul ze aan in Beheer.`,
              ]
                .filter(Boolean)
                .join(" ")}
        </Melding>
      )}

      {p.lijst.instructie && (
        <MeerUitleg className="mb-4 rounded-2xl bg-card px-4 sm:px-6" tekst={p.lijst.instructie} />
      )}

      {p.regels.length === 0 ? (
        <Leeg>Op deze dag staan er geen regels op deze takenlijst.</Leeg>
      ) : (
        <fieldset disabled={!klaarVoorGebruik || !bewerk} className="contents">
          <legend className="sr-only">{p.lijst.naam}</legend>
          {/* Links en rechts zoals op het papieren blad; zonder genoeg ruimte onder elkaar. */}
          <div className="@container flex flex-col gap-4">
            {bladen.map((b) => (
              <div key={b.blad} className={cn("grid items-start gap-4", naastElkaar && "@2xl:grid-cols-2")}>
                {[b.links, b.rechts].map((kant, k) => (
                  <div key={k} className={cn("flex min-w-0 flex-col gap-4", kant.length === 0 && (naastElkaar ? "hidden @2xl:flex" : "hidden"))}>
                    {kant.map((g) => (
                      <section key={g.id} aria-label={g.naam || undefined} className="@container rounded-2xl bg-card p-2">
                        {(g.naam || type({ groep: g.id }) !== "checklist") && (
                          <Kolommen
                            type={type({ groep: g.id })}
                            kolom={g.kolom ?? p.lijst.kolom}
                            afvinken={afv}
                            groep={g.naam}
                            onder={g.voorMorgen ? `voor ${p.morgen}` : ""}
                            nummers={!gegroepeerd || !!g.nummers}
                          />
                        )}
                        {g.regels.map((r, i) => (
                          <Rij
                            key={r.id}
                            type={type(r)}
                            regel={r}
                            nr={!gegroepeerd ? p.regels.indexOf(r) + 1 : g.nummers ? p.regels.filter((x) => x.groep === g.id).indexOf(r) + 1 : null}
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
            {alleenOpen && zichtbaar.length === 0 && <Leeg>Alles is klaar.</Leeg>}
          </div>
        </fieldset>
      )}

      {heeftBestel && (
        <section aria-labelledby="te-bestellen" className="mt-4 rounded-2xl bg-card p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <h2 id="te-bestellen" className="flex-1 text-xl font-semibold">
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
          <Tekstvak
            id="toelichting"
            value={toelichting}
            maxLength={2000}
            onChange={(e) => setToelichting(e.target.value)}
            onBlur={bewaarToelichting}
          />
        </div>
      ) : (
        <ToevoegKnop className="mt-4 self-start" onClick={() => setToelichtingOpen(true)}>
          Toelichting toevoegen
        </ToevoegKnop>
      )}

      {p.onder}

      {p.modus === "corrigeren" && (
        <div className="mt-8">
          <RedenVeld reden={reden} zet={setReden} uit={bezig} />
        </div>
      )}

      {/* Onderbalk (niet bij een werkdocument zonder invulvelden); blijft onder in beeld, naast de linkerkolom. */}
      {(velden || p.modus === "corrigeren") && (
        <Invulbalk>
          {p.modus === "invullen" && (
            <>
              <BewaarStand status={status} onrustig={onrustig} opnieuw={opnieuw} />
              {afv && (
                <Button type="button" variant={afronden ? "outline" : "laatste"} disabled={!klaarVoorGebruik || bezig} onClick={() => setAfronden(true)}>
                  Afronden
                </Button>
              )}
            </>
          )}
          {p.modus === "bekijken" && (
            <>
              <BalkTekst>
                {p.afgerond
                  ? `Afgerond om ${tijd(p.afgerond.op)} door ${p.afgerond.door}${p.afgerond.gecorrigeerd ? ` · gecorrigeerd door ${p.afgerond.gecorrigeerd.door} (${p.afgerond.gecorrigeerd.reden})` : ""}`
                  : p.concept
                    ? `Niet afgerond · laatst bijgewerkt om ${tijd(p.concept.op)} door ${p.concept.door}`
                    : "Niet ingevuld op deze dag"}
              </BalkTekst>
              {p.magCorrigeren && (
                <Link href={`${p.basisUrl}?datum=${p.datum}&corrigeren=1`} className={buttonVariants({ variant: "outline" })}>
                  Corrigeren
                </Link>
              )}
            </>
          )}
          {p.modus === "corrigeren" && (
            <>
              {fout && (
                <Melding soort="fout" className="w-full">
                  {fout}
                </Melding>
              )}
              <BalkTekst>Het origineel blijft bewaard</BalkTekst>
              <BalkKnoppen>
                <Button type="button" bezig={bezig} disabled={!reden.trim()} onClick={corrigeer}>
                  Correctie bewaren
                </Button>
                <Link href={`${p.basisUrl}?datum=${p.datum}`} className={buttonVariants({ variant: "ghost" })}>
                  Annuleren
                </Link>
              </BalkKnoppen>
            </>
          )}
        </Invulbalk>
      )}

      {afronden && (
        <AfrondPaneel
          wat="takenlijst"
          vraag={teMelden.length ? `Afronden met ${teMelden.length} open ${teMelden.length === 1 ? "regel" : "regels"}?` : "Takenlijst afronden?"}
          openKop="Niet afgevinkt:"
          open={teMelden.map((r) => r.tekst)}
          bezig={bezig}
          fout={fout}
          sluit={() => {
            setAfronden(false);
            setFout(null);
          }}
          rondAf={rondAf}
        >
          <label htmlFor="af-toelichting" className="mt-4 mb-2 block text-sm text-muted-foreground">
            Toelichting (optioneel)
          </label>
          <Tekstvak
            id="af-toelichting"
            value={toelichting}
            maxLength={2000}
            onChange={(e) => setToelichting(e.target.value)}
            placeholder={teMelden.length ? "Bijv. waarom een regel open is gebleven" : undefined}
          />
        </AfrondPaneel>
      )}
    </>
  );
}

/** Volgnummer zoals op de papieren lijst. */
function Nr({ nr }: { nr: number | null }) {
  if (nr === null) return null;
  return <span className="w-6 shrink-0 text-right text-sm text-muted-foreground tabular-nums">{nr}</span>;
}

/** Kolombreedtes volgen de breedte van de kaart (niet van het scherm): kop en regels blijven zo recht onder elkaar. */
const NORM: Record<Regeltype, string> = {
  checklist: "",
  hoeveelheden: "w-32 shrink-0 @xl:w-44",
  bestel: "w-22 shrink-0 wrap-anywhere @md:w-32 @xl:w-44",
  inventaris: "w-24 shrink-0 wrap-break-word",
};
const BESTEL = "w-20 shrink-0 @md:w-24 @xl:w-32";

function Kolommen(p: { type: Regeltype; kolom: string; afvinken: boolean; groep: string; onder: string; nummers: boolean }) {
  return (
    <div className="flex flex-wrap justify-end gap-x-3 px-4 pt-3 pb-1 text-xs text-muted-foreground" aria-hidden>
      {p.nummers && <span className="w-6 shrink-0 text-right">{!p.groep && "#"}</span>}
      <span className={cn("min-w-0 flex-1", p.groep && "text-sm font-semibold text-foreground")}>
        {p.groep || "Product"}
        {p.onder && <span className="block text-xs font-normal tracking-normal text-muted-foreground normal-case">{p.onder}</span>}
      </span>
      {heeftNormen(p.type) && <span className={NORM[p.type]}>{p.kolom || "Aantal"}</span>}
      {p.type === "hoeveelheden" ? (
        <>
          {p.afvinken && <span className="hidden w-24 shrink-0 @xl:block" />}
          {p.afvinken && <span className="flex w-8 justify-center">Klaar</span>}
        </>
      ) : p.type === "checklist" ? null : p.type === "bestel" ? (
        <span className={BESTEL}>Bestel</span>
      ) : (
        <>
          <span className="h-0 basis-full @xl:hidden" />
          <span className="w-24">Voorraad</span>
          <span className="w-24">Te pompen</span>
          {p.afvinken && <span className="flex w-12 justify-center">Gedaan</span>}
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
        aan ? "border-messing bg-messing" : "border-muted-foreground bg-background",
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
  if (!norm) return <span className="text-sm text-waarschuwing">aantal ontbreekt</span>;
  return <span className={cn(groot && "text-lg font-semibold")}>{norm}</span>;
}

function Rij({
  type,
  regel,
  nr,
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
        <span className="min-w-0 flex-1 wrap-break-word">{regel.tekst}</span>
        {type === "hoeveelheden" && (
          <span className={NORM[type]}>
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
          "group flex min-h-16 w-full items-center gap-3 rounded-xl px-4 py-2 text-left text-base enabled:cursor-pointer enabled:hover:bg-secondary enabled:active:scale-[.995] disabled:opacity-100",
          rand,
          !bewerk && "cursor-default",
        )}
      >
        <Nr nr={nr} />
        <span className={cn("min-w-0 flex-1 wrap-break-word", aan && "text-muted-foreground")}>
          {regel.tekst}
          {aan && <span className="block text-xs @xl:hidden">{wie}</span>}
        </span>
        {type === "hoeveelheden" && (
          <span className={cn(NORM[type], aan && "text-muted-foreground")}>
            <Norm norm={regel.norm} groot dagLeeg={dagLeeg} />
          </span>
        )}
        <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground @xl:block">{aan ? wie : ""}</span>
        <Vinkje aan={aan} bewerk={bewerk} />
      </button>
    );
  }
  if (type === "bestel") {
    return (
      <div className={cn("flex min-h-16 items-center gap-3 px-4 py-2", rand)}>
        <Nr nr={nr} />
        <span className="min-w-0 flex-1 wrap-break-word">{regel.tekst}</span>
        <span className={NORM[type]}>
          <Norm norm={regel.norm} groot dagLeeg={dagLeeg} />
        </span>
        <Input
          aria-label={`Bestel ${regel.tekst}`}
          value={w?.bestel ?? ""}
          maxLength={100}
          onChange={(e) => zet(regel.id, { bestel: e.target.value }, true)}
          className={cn(BESTEL, w?.bestel && "border-messing/60")}
        />
      </div>
    );
  }
  // Inventaris (sauzen): voorraad invullen, Te pompen rekent de app uit als de norm eenduidig is.
  const berekend = tePompen(regel.norm, w?.voorraad);
  const handmatig = numeriekeNorm(regel.norm) === null;
  const aan = w?.klaar === true;
  return (
    <div className={cn("flex min-h-16 flex-wrap items-center justify-end gap-x-3 gap-y-1 px-4 py-2", rand)}>
      <Nr nr={nr} />
      <span className="min-w-0 flex-1 wrap-break-word">{regel.tekst}</span>
      <span className={NORM[type]}>
        <Norm norm={regel.norm} dagLeeg={dagLeeg} />
      </span>
      {/* Smalle kaart: de invulvelden op een eigen regel. */}
      <span className="h-0 basis-full @xl:hidden" aria-hidden />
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
    <Input
      aria-label={label}
      inputMode="decimal"
      value={tekst}
      onChange={(e) => {
        setTekst(e.target.value);
        zet(leesGetal(e.target.value));
      }}
      className="w-24"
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
      aria-label={label ? `Bestelling ${label} kopiëren` : undefined}
      onClick={async () => {
        await navigator.clipboard.writeText(tekst);
        setGekopieerd(true);
        setTimeout(() => setGekopieerd(false), 1500);
      }}
    >
      {gekopieerd ? "Gekopieerd ✓" : "Bestelling kopiëren"}
    </Button>
  );
}
