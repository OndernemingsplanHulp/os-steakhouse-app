"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, Pencil } from "lucide-react";
import { Button } from "@/kern/ui/button";
import { StatusLabel } from "@/kern/ui/labels";
import type { HoofdstukIcoon as IcoonNaam } from "@/modules/handboek/iconen";
import { ActieKnop } from "../actie-knop";
import { archiveerHoofdstukActie, verplaatsHoofdstukActie } from "../acties";
import { HoofdstukIcoon } from "../icoon";
import { HoofdstukFormulier } from "./hoofdstuk-formulier";

type H = {
  id: string;
  naam: string;
  omschrijving: string | null;
  icoon: string;
  gearchiveerd: boolean;
  aantalPaginas: number;
};

export function HoofdstukRegel({
  h,
  eerste,
  laatste,
}: {
  h: H;
  eerste: boolean;
  laatste: boolean;
}) {
  const [bewerken, setBewerken] = useState(false);
  return (
    <li className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <HoofdstukIcoon naam={h.icoon} className="size-6 shrink-0 text-messing" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{h.naam}</span>
              {h.gearchiveerd && <StatusLabel status="gearchiveerd" />}
            </div>
            <span className="text-sm text-muted-foreground">
              {h.aantalPaginas === 1 ? "1 pagina" : `${h.aantalPaginas} pagina's`}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {!h.gearchiveerd && (
            <>
              <ActieKnop
                actie={verplaatsHoofdstukActie.bind(null, h.id, "omhoog")}
                label={`${h.naam} omhoog`}
                size="icon"
                variant="ghost"
              >
                <ChevronUp aria-hidden className={eerste ? "opacity-30" : undefined} />
              </ActieKnop>
              <ActieKnop
                actie={verplaatsHoofdstukActie.bind(null, h.id, "omlaag")}
                label={`${h.naam} omlaag`}
                size="icon"
                variant="ghost"
              >
                <ChevronDown aria-hidden className={laatste ? "opacity-30" : undefined} />
              </ActieKnop>
            </>
          )}
          <Button variant="ghost" onClick={() => setBewerken(!bewerken)} aria-expanded={bewerken}>
            <Pencil aria-hidden /> Wijzigen
          </Button>
          <ActieKnop
            actie={archiveerHoofdstukActie.bind(null, h.id, !h.gearchiveerd)}
            variant="ghost"
            bevestigVraag={h.gearchiveerd ? undefined : `Hoofdstuk "${h.naam}" archiveren?`}
            bevestigLabel="Ja, archiveren"
          >
            {h.gearchiveerd ? "Terugzetten" : "Archiveren"}
          </ActieKnop>
        </div>
      </div>
      {bewerken && (
        <HoofdstukFormulier
          id={h.id}
          begin={{ naam: h.naam, omschrijving: h.omschrijving ?? "", icoon: h.icoon as IcoonNaam }}
          onKlaar={() => setBewerken(false)}
        />
      )}
    </li>
  );
}
