"use client";
/** Gedeeld door takenlijsten en registraties: de strook onderin, de stand van het bewaren, afronden en de reden van een correctie. */
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/kern/ui/button";
import { Tekstvak } from "@/kern/ui/input";
import { Melding, MeldingIcoon } from "@/kern/ui/melding";
import { cn } from "@/kern/ui/utils";
import { tijd } from "./weergave";

/** Zo lang wachten we na de laatste toets voordat we automatisch bewaren. */
export const WACHTTIJD = 800;

export type BewaarStatus = { soort: "rust" } | { soort: "bezig" } | { soort: "bewaard"; op: Date } | { soort: "fout"; fout: string };

/** Een actie zonder verbinding geeft een gewone fout in plaats van te blijven hangen. */
export const probeer = <T,>(actie: Promise<T>) => actie.catch(() => ({ ok: false as const, fout: "Geen verbinding." }));

/** Strook onder in beeld: tekst links, knoppen rechts. */
export function Invulbalk({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("sticky bottom-0 z-10 mt-auto border-t border-border bg-background/95 backdrop-blur", className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 py-3">{children}</div>
    </div>
  );
}

/** Knoppen die samen op één regel blijven. */
export function BalkKnoppen({ children }: { children: ReactNode }) {
  return <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>;
}

export function BalkTekst({ children }: { children: ReactNode }) {
  return <p className="min-w-32 flex-1 text-sm text-muted-foreground">{children}</p>;
}

export function BewaarStand({ status, onrustig, opnieuw }: { status: BewaarStatus; onrustig: boolean; opnieuw: () => void }) {
  const bezig = status.soort === "bezig" || onrustig;
  return (
    <p className="flex min-w-32 flex-1 items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
      {status.soort === "fout" ? (
        <>
          <MeldingIcoon soort="fout" className="size-4" />
          <span role="alert" className="text-destructive">
            Niet bewaard: {status.fout}{" "}
            <button type="button" onClick={opnieuw} className="underline underline-offset-2">
              Opnieuw proberen
            </button>
          </span>
        </>
      ) : (
        <>
          <span className={cn("size-2 shrink-0 rounded-full", bezig ? "bg-waarschuwing" : "bg-succes")} aria-hidden />
          {bezig
            ? "Bezig met bewaren…"
            : status.soort === "bewaard"
              ? `Automatisch bewaard om ${tijd(status.op)}`
              : "Wat je invult, wordt automatisch bewaard"}
        </>
      )}
    </p>
  );
}

/** Paneel onderin bij afronden: wat nog open staat, eventueel een toelichting, en de bevestiging. */
export function AfrondPaneel(p: {
  wat: "takenlijst" | "registratie";
  vraag: string;
  /** Kop boven de open punten. */
  openKop: string;
  open: string[];
  /** Kan nog niet: er ontbreekt iets verplichts. */
  uit?: boolean;
  bezig: boolean;
  fout: string | null;
  sluit: () => void;
  rondAf: () => void;
  children?: ReactNode;
}) {
  const vak = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!vak.current?.open) vak.current?.showModal();
  }, []);
  const n = p.open.length;
  return (
    <dialog
      ref={vak}
      aria-labelledby="afronden-titel"
      onClose={p.sluit}
      onClick={(e) => e.target === e.currentTarget && p.sluit()}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-2xl overflow-auto rounded-t-2xl border border-border bg-card text-foreground backdrop:bg-black/60"
    >
      <div className="p-4 sm:p-6">
        <h2 id="afronden-titel" className="text-xl font-semibold">
          {p.vraag}
        </h2>
        <p className="mt-1 text-muted-foreground">Daarna kan alleen een manager de {p.wat} nog corrigeren.</p>
        {n > 0 && (
          <>
            <p className="mt-3 text-sm text-muted-foreground">{p.openKop}</p>
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {p.open.slice(0, 12).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
              {n > 12 && <li>en nog {n - 12} andere</li>}
            </ul>
          </>
        )}
        {p.children}
        {p.fout && (
          <Melding soort="fout" className="mt-4">
            {p.fout}
          </Melding>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="laatste" bezig={p.bezig} disabled={p.uit} onClick={p.rondAf}>
            Ja, afronden
          </Button>
          <Button type="button" variant="ghost" autoFocus onClick={p.sluit}>
            Annuleren
          </Button>
        </div>
      </div>
    </dialog>
  );
}

/** Verplichte reden, vlak boven de vaste balk. */
export function RedenVeld({ reden, zet, uit }: { reden: string; zet: (t: string) => void; uit?: boolean }) {
  return (
    <section className="mb-4 rounded-2xl bg-card p-4 sm:p-6">
      <label htmlFor="reden" className="mb-3 block font-semibold">
        Reden van de correctie <span className="text-messing">*</span>
      </label>
      <Tekstvak id="reden" required disabled={uit} maxLength={1000} value={reden} onChange={(e) => zet(e.target.value)} />
    </section>
  );
}
