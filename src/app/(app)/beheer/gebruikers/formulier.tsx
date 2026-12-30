"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Paginakop } from "@/kern/ui/kop";
import { Input, Keuzelijst } from "@/kern/ui/input";
import { Melding } from "@/kern/ui/melding";
import { Foutmelding } from "@/kern/ui/merk";
import { hefBlokkadeOpActie, maakGebruikerActie, maakLinkActie, resetTweeStapsActie, wijzigGebruikerActie, zetAanActie } from "./acties";

type Vestiging = { id: string; naam: string };
type Gegevens = { naam: string; email: string; rol: "org_beheerder" | "vestigingsmanager"; vestigingId: string | null };
const KOP = "text-xl font-semibold";

/** Velden voor naam, e-mail, rol en vestiging; gedeeld door aanmaken en wijzigen. */
function Velden({ begin, vestigingen, rolVast }: { begin?: Gegevens; vestigingen: Vestiging[]; rolVast?: boolean }) {
  const [rol, setRol] = useState(begin?.rol ?? "vestigingsmanager");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <label htmlFor="g-naam" className="mb-1 block">Voor- en achternaam</label>
        <Input id="g-naam" name="naam" autoFocus={!begin} defaultValue={begin?.naam} minLength={3} maxLength={60} required autoComplete="off" />
        <p className="mt-1 text-sm text-muted-foreground">Met deze naam logt de gebruiker in.</p>
      </div>
      <div>
        <label htmlFor="g-email" className="mb-1 block">E-mailadres</label>
        <Input id="g-email" name="email" type="email" defaultValue={begin?.email} maxLength={200} required autoComplete="off" />
      </div>
      <div>
        <label htmlFor="g-rol" className="mb-1 block">Rol</label>
        <Keuzelijst id="g-rol" name="rol" value={rol} onChange={(e) => setRol(e.target.value as Gegevens["rol"])} disabled={rolVast}>
          <option value="vestigingsmanager">Manager (eigen vestiging)</option>
          <option value="org_beheerder">Beheerder (alles)</option>
        </Keuzelijst>
        {rolVast && <p className="mt-1 text-sm text-muted-foreground">Je eigen rol kan alleen een andere beheerder wijzigen.</p>}
      </div>
      {rol === "vestigingsmanager" && (
        <div>
          <label htmlFor="g-vestiging" className="mb-1 block">Vestiging</label>
          <Keuzelijst id="g-vestiging" name="vestiging" defaultValue={begin?.vestigingId ?? ""} required disabled={rolVast}>
            <option value="" disabled>Kies een vestiging</option>
            {vestigingen.map((v) => (
              <option key={v.id} value={v.id}>{v.naam}</option>
            ))}
          </Keuzelijst>
        </div>
      )}
    </div>
  );
}

function leesVelden(form: HTMLFormElement, vast?: Gegevens): Gegevens {
  const f = new FormData(form);
  const rol = vast?.rol ?? (f.get("rol") as Gegevens["rol"]);
  return {
    naam: String(f.get("naam") ?? ""),
    email: String(f.get("email") ?? ""),
    rol,
    vestigingId: vast ? vast.vestigingId : rol === "vestigingsmanager" ? String(f.get("vestiging") ?? "") || null : null,
  };
}

/** De eenmalige link: alleen nu zichtbaar, zelf doorsturen (bijv. WhatsApp). */
function LinkVak({ naam, link, onKlaar }: { naam: string; link: string; onKlaar: () => void }) {
  const [gekopieerd, setGekopieerd] = useState(false);
  return (
    <section aria-labelledby="link-kop" className="flex flex-col gap-3 rounded-2xl border border-messing/50 bg-card p-4 sm:p-6">
      <h2 id="link-kop" className={KOP}>Stuur deze link naar {naam}</h2>
      <p className="text-muted-foreground">
        Met de link kiest {naam} zelf een wachtwoord. Hij werkt één keer en is 7 dagen geldig. Je ziet hem alleen nu; kwijt is niet erg, dan maak je een nieuwe.
      </p>
      <Input readOnly aria-label="Persoonlijke link" value={link} onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setGekopieerd(true);
            } catch {
              document.querySelector<HTMLInputElement>('[aria-label="Persoonlijke link"]')?.select();
            }
          }}
        >
          Link kopiëren
        </Button>
        <Button type="button" variant="outline" onClick={onKlaar}>Klaar</Button>
        <span role="status" className="text-sm text-succes">{gekopieerd && "Gekopieerd."}</span>
      </div>
    </section>
  );
}

/** Paginakop met de knop Nieuwe gebruiker; het formulier en daarna de link openen eronder. */
export function NieuweGebruiker({ vestigingen, beginOpen }: { vestigingen: Vestiging[]; beginOpen: boolean }) {
  const router = useRouter();
  const klaar = useGehydrateerd();
  const [open, setOpen] = useState(beginOpen);
  const [fout, setFout] = useState<string | null>(null);
  const [link, setLink] = useState<{ naam: string; link: string } | null>(null);
  const [bezig, start] = useTransition();

  function sluit() {
    setOpen(false);
    setFout(null);
    // ?nieuw=1 weg, anders opent het formulier opnieuw bij verversen.
    window.history.replaceState(null, "", "/beheer/gebruikers");
  }

  const kop = (
    <Paginakop
      titel="Gebruikers"
      acties={!open && !link && <Button type="button" disabled={!klaar} onClick={() => setOpen(true)}>Nieuwe gebruiker</Button>}
    />
  );
  if (link) return <>{kop}<LinkVak {...link} onKlaar={() => setLink(null)} /></>;
  if (!open) return kop;
  return (
    <>
      {kop}
      <form
        aria-labelledby="nieuw-kop"
        className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const invoer = leesVelden(e.currentTarget);
          start(async () => {
            const u = await maakGebruikerActie(invoer);
            setFout(u.ok ? null : u.fout);
            if (!u.ok) return;
            setLink(u.data);
            sluit();
            router.refresh();
          });
        }}
      >
        <h2 id="nieuw-kop" className={KOP}>Nieuwe gebruiker</h2>
        <Velden vestigingen={vestigingen} />
        <Foutmelding tekst={fout} />
        <div className="flex gap-2">
          <Button type="submit" bezig={bezig} disabled={!klaar}>Aanmaken</Button>
          <Button type="button" variant="ghost" onClick={sluit}>Annuleren</Button>
        </div>
      </form>
    </>
  );
}

/** Tekst van het wachtwoordblok; hangt af van de stand van het account. */
function wachtwoordTekst(status: string) {
  if (status === "wacht")
    return {
      kop: "Nog geen wachtwoord",
      uitleg: "Is de uitnodigingslink kwijt of verlopen? Maak een nieuwe; de oude werkt dan niet meer.",
      knop: "Nieuwe uitnodigingslink maken",
    };
  const knop = "Link voor nieuw wachtwoord maken";
  if (status === "geblokkeerd")
    return {
      kop: "Inloggen geblokkeerd",
      uitleg: "Er is te vaak een verkeerd wachtwoord ingevuld. Hef de blokkade op, of maak een link waarmee de gebruiker een nieuw wachtwoord kiest.",
      knop,
    };
  return { kop: "Wachtwoord vergeten?", uitleg: "Maak een link waarmee de gebruiker zelf een nieuw wachtwoord kiest.", knop };
}

type Props = {
  gebruiker: Gegevens & { id: string; status: string; tweeStaps: boolean; ikzelf: boolean };
  vestigingen: Vestiging[];
};

export function GebruikerBeheer({ gebruiker: g, vestigingen }: Props) {
  const router = useRouter();
  const klaar = useGehydrateerd();
  const [melding, setMelding] = useState<string | null>(null);
  const [fout, setFout] = useState<string | null>(null);
  const [link, setLink] = useState<{ naam: string; link: string } | null>(null);
  const [bezig, start] = useTransition();
  const dicht = bezig || !klaar;
  const ww = wachtwoordTekst(g.status);

  function doe<T>(actie: () => Promise<{ ok: true; data: T } | { ok: false; fout: string }>, gelukt: string, daarna?: (data: T) => void) {
    start(async () => {
      const u = await actie();
      setFout(u.ok ? null : u.fout);
      setMelding(u.ok ? gelukt : null);
      if (!u.ok) return;
      daarna?.(u.data);
      router.refresh();
    });
  }

  return (
    <>
      {melding && <Melding soort="gelukt">{melding}</Melding>}
      <Foutmelding tekst={fout} />
      <form
        aria-label="Gegevens"
        className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const invoer = leesVelden(e.currentTarget, g.ikzelf ? g : undefined);
          doe(() => wijzigGebruikerActie(g.id, invoer), "Bewaard.");
        }}
      >
        <h2 className={KOP}>Gegevens</h2>
        <Velden begin={g} vestigingen={vestigingen} rolVast={g.ikzelf} />
        <Button type="submit" bezig={bezig} disabled={!klaar} className="self-start">Bewaren</Button>
      </form>

      {link ? (
        <LinkVak {...link} onKlaar={() => setLink(null)} />
      ) : (
        g.status !== "uitgezet" && (
          <section aria-labelledby="ww-kop" className="flex flex-col gap-3 rounded-2xl bg-card p-4 sm:p-6">
            <h2 id="ww-kop" className={KOP}>{ww.kop}</h2>
            <p className="text-muted-foreground">
              {ww.uitleg}
              {g.tweeStaps && !g.ikzelf && " Nieuwe telefoon? Reset dan de tweestapsverificatie."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={dicht} onClick={() => doe(() => maakLinkActie(g.id), "", setLink)}>{ww.knop}</Button>
              {g.status === "geblokkeerd" && (
                <Button type="button" variant="outline" disabled={dicht} onClick={() => doe(() => hefBlokkadeOpActie(g.id), "Blokkade opgeheven.")}>Blokkade opheffen</Button>
              )}
              {g.tweeStaps && !g.ikzelf && (
                <BevestigKnop vraag="Tweestapsverificatie resetten?" bevestigLabel="Ja, resetten" disabled={dicht} onBevestig={() => doe(() => resetTweeStapsActie(g.id), "Tweestapsverificatie is gereset.")}>
                  Tweestapsverificatie resetten
                </BevestigKnop>
              )}
            </div>
          </section>
        )
      )}

      {!g.ikzelf && (
        <section aria-labelledby="toegang-kop" className="flex flex-col items-start gap-3 rounded-2xl bg-card p-4 sm:p-6">
          <h2 id="toegang-kop" className={KOP}>Toegang</h2>
          {g.status === "uitgezet" ? (
            <>
              <p className="text-muted-foreground">Deze gebruiker staat uit. Inloggen kan niet; alles wat deze persoon invulde is bewaard.</p>
              <Button type="button" variant="outline" disabled={dicht} onClick={() => doe(() => zetAanActie(g.id, true), "Gebruiker staat weer aan.")}>Gebruiker aanzetten</Button>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">Werkt deze persoon hier niet meer? Zet de gebruiker uit. Er wordt niets gewist.</p>
              <BevestigKnop vraag="Uitzetten? De gebruiker wordt meteen uitgelogd." bevestigLabel="Ja, uitzetten" disabled={dicht} onBevestig={() => doe(() => zetAanActie(g.id, false), "Gebruiker staat uit.")}>
                Gebruiker uitzetten
              </BevestigKnop>
            </>
          )}
        </section>
      )}
    </>
  );
}
