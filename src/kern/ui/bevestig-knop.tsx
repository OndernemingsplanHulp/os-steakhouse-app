"use client";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/kern/ui/button";

/** Kleur van de bevestigknop: `laatste` = rood, `destructive` = verwijderen, met prullenbak. */
type Soort = "default" | "laatste" | "destructive";

type Props = {
  /** De vraag die na de eerste klik verschijnt, bijv. "Pagina archiveren?". */
  vraag: string;
  /** Tekst op de bevestigknop, bijv. "Ja, archiveren". */
  bevestigLabel: string;
  onBevestig: () => void;
  children: ReactNode;
  variant?: ComponentProps<typeof Button>["variant"];
  /** Vanzelf `destructive` als de knop zelf dat is. */
  soort?: Soort;
  size?: ComponentProps<typeof Button>["size"];
  label?: string;
  disabled?: boolean;
};

/**
 * Knop met bevestiging in de pagina zelf (geen browser-popup): eerste klik toont de vraag
 * met "Ja" en "Annuleren". Werkt prettig op tablet en is goed te testen.
 */
export function BevestigKnop({ vraag, bevestigLabel, onBevestig, children, variant = "outline", soort = variant === "destructive" ? "destructive" : "default", size, label, disabled }: Props) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button type="button" variant={variant} size={size} aria-label={label} title={label} disabled={disabled} onClick={() => setOpen(true)}>
        {children}
      </Button>
    );
  }
  return (
    <Bevestiging
      vraag={vraag}
      bevestigLabel={bevestigLabel}
      soort={soort}
      bezig={disabled}
      onBevestig={() => {
        setOpen(false);
        onBevestig();
      }}
      onAnnuleer={() => setOpen(false)}
    />
  );
}

/** De vraag zelf, ook los te gebruiken als een menu of andere knop hem opent. `children`: extra veld, bijv. een vinkje. */
export function Bevestiging(p: { vraag: string; bevestigLabel: string; soort?: Soort; bezig?: boolean; uit?: boolean; onBevestig: () => void; onAnnuleer: () => void; children?: ReactNode }) {
  return (
    <div role="group" aria-label={p.vraag} className="flex min-w-0 flex-col gap-3 rounded-xl bg-secondary p-4 text-left whitespace-normal">
      <p>{p.vraag}</p>
      {p.children}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={p.soort} bezig={p.bezig} disabled={p.uit} onClick={p.onBevestig}>
          {p.soort === "destructive" && <Trash2 aria-hidden />}
          {p.bevestigLabel}
        </Button>
        <Button type="button" variant="ghost" autoFocus onClick={p.onAnnuleer}>
          Annuleren
        </Button>
      </div>
    </div>
  );
}
