"use client";
import { Children, useState, type ReactNode } from "react";
import { Bevestiging } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import { MeldingIcoon } from "@/kern/ui/melding";
import { cn } from "@/kern/ui/utils";

type Props = { fout?: string; melding: string | null; gewijzigd: boolean; uitleg?: string | false; children?: ReactNode };

/** Balk onderin een bewerkscherm: tekst links, knoppen rechts. Alleen zichtbaar als er iets te melden of te doen is. */
export function Publiceerbalk({ fout, melding, gewijzigd, uitleg, children }: Props) {
  const tekst = fout ?? melding ?? (uitleg || (gewijzigd ? "Je wijzigingen zijn nog niet zichtbaar voor managers." : ""));
  return (
    <div
      className={cn(
        "sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-x-4 gap-y-2",
        (tekst || Children.toArray(children).length > 0) && "rounded-2xl border border-input bg-secondary p-3 pl-4 shadow-2xl",
      )}
    >
      <p aria-live="polite" className="flex min-w-40 flex-1 items-center gap-2 text-sm">
        {(fout || melding) && <MeldingIcoon soort={fout ? "fout" : "gelukt"} />}
        {tekst}
      </p>
      {children}
    </div>
  );
}

/** Publiceren met één vraag; `controleer` wijst eerst aan wat nog niet compleet is. */
export function PubliceerKnop(p: { controleer: () => boolean; publiceer: () => void; bezig: boolean; uit?: boolean }) {
  const [vraag, setVraag] = useState(false);
  if (!vraag) {
    return (
      <Button type="button" variant="laatste" bezig={p.bezig} disabled={p.uit} onClick={() => setVraag(p.controleer())}>
        Publiceren
      </Button>
    );
  }
  return (
    <Bevestiging
      vraag="Weet je zeker dat je dit wilt publiceren? Het is meteen zichtbaar voor managers."
      bevestigLabel="Ja, publiceren"
      soort="laatste"
      onBevestig={() => {
        setVraag(false);
        p.publiceer();
      }}
      onAnnuleer={() => setVraag(false)}
    />
  );
}
