"use client";
/** Gedeelde delen van de lijsten in Beheer: de regel met zoeken en filter, en de uitklapbare rij. */
import type { ReactNode } from "react";
import { Input } from "@/kern/ui/input";
import { UitklapPijl } from "@/kern/ui/uitklap-pijl";
import { cn } from "@/kern/ui/utils";

/** Zoekveld dat meteen filtert, met rechts daarvan (telefoon: eronder) het filter. */
export function ZoekRegel({ zoek, zetZoek, children }: { zoek: string; zetZoek: (zoek: string) => void; children?: ReactNode }) {
  return (
    <div role="search" className="flex flex-col gap-2 sm:flex-row">
      <Input type="search" aria-label="Zoek op naam" placeholder="Zoek op naam" maxLength={100} value={zoek} onChange={(e) => zetZoek(e.target.value)} className="sm:flex-1" />
      {children}
    </div>
  );
}

/** Hele rij is klikbaar; icoon links in goud, pijltje rechts dat draait. */
export function KlapRij({ open, klap, icoon, className, children }: { open: boolean; klap: () => void; icoon?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={klap}
      className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-xl px-4 py-2 text-left", RIJ_ACTIEF, className)}
    >
      {icoon && (
        <span aria-hidden className="text-messing [&_svg]:size-5.5">
          {icoon}
        </span>
      )}
      {children}
      <UitklapPijl open={open} />
    </button>
  );
}

/** De focuslijn valt binnen de rij; anders knipt de kaart hem af. */
export const RIJ_ACTIEF = "hover:bg-secondary -outline-offset-2";
