"use client";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/kern/ui/button";

type Props = {
  /** De vraag die na de eerste klik verschijnt, bijv. "Pagina archiveren?". */
  vraag: string;
  /** Tekst op de bevestigknop, bijv. "Ja, archiveren". */
  bevestigLabel: string;
  onBevestig: () => void;
  children: ReactNode;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  label?: string;
  disabled?: boolean;
};

/**
 * Knop met bevestiging in de pagina zelf (geen browser-popup): eerste klik toont de vraag
 * met "Ja" en "Annuleren". Werkt prettig op tablet en is goed te testen.
 */
export function BevestigKnop({ vraag, bevestigLabel, onBevestig, children, variant = "outline", size, label, disabled }: Props) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button type="button" variant={variant} size={size} aria-label={label} title={label} disabled={disabled} onClick={() => setOpen(true)}>
        {children}
      </Button>
    );
  }
  return (
    <span role="group" aria-label={vraag} className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-messing/50 bg-card px-3 py-2">
      <span className="text-sm">{vraag}</span>
      <Button
        type="button"
        variant="default"
        disabled={disabled}
        onClick={() => {
          setOpen(false);
          onBevestig();
        }}
      >
        {bevestigLabel}
      </Button>
      <Button type="button" variant="ghost" autoFocus onClick={() => setOpen(false)}>
        Annuleren
      </Button>
    </span>
  );
}
