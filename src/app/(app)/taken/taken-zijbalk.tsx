"use client";
import { useEffect, useState } from "react";
import { CircleAlert, Clock, CookingPot, EyeOff, Moon, Store, Sun } from "lucide-react";
import { AFDELING_NAAM, AFDELINGEN, type Afdeling } from "@/modules/registraties/taken";
import type { LijstStand } from "@/modules/registraties/taken-service";
import { NavItem, NavSectie, VestigingKeuze } from "../navigatie";
import { inBlokken, STAND_GEWIJZIGD, type Blok, type StandGewijzigd } from "./blokken";

const lijn = { strokeWidth: 1.75, "aria-hidden": true } as const;
const AFDELING_ICOON = { foh: <Store {...lijn} />, keuken: <CookingPot {...lijn} /> };
const BLOK_ICOON: Record<Blok["naam"], React.ReactNode> = { Openen: <Sun {...lijn} />, Voorbereiden: <Clock {...lijn} />, Sluiten: <Moon {...lijn} /> };

/** Linkerkolom van Taken: per afdeling de lijsten van de dag; vanaf vier lijsten in blokken. */
export function TakenZijbalk({
  vestigingen,
  code,
  lijsten,
  actief,
  afdeling,
  zoek,
}: {
  vestigingen: { code: string; naam: string }[];
  code: string;
  lijsten: LijstStand[];
  /** De geopende lijst. */
  actief?: string;
  afdeling?: Afdeling;
  /** "?datum=…" bij een andere dag dan vandaag. */
  zoek: string;
}) {
  const [open, setOpen] = useState<Afdeling | null>(afdeling ?? AFDELINGEN.find((a) => lijsten.some((l) => l.afdeling === a)) ?? null);
  const [live, setLive] = useState<StandGewijzigd | null>(null);
  useEffect(() => {
    const h = (e: Event) => setLive((e as CustomEvent<StandGewijzigd>).detail);
    window.addEventListener(STAND_GEWIJZIGD, h);
    return () => window.removeEventListener(STAND_GEWIJZIGD, h);
  }, []);
  const item = (l: LijstStand, inBlok: boolean) => (
    <NavItem key={l.id} href={`/taken/${code.toLowerCase()}/${l.id}${zoek}`} actief={l.id === actief} inBlok={inBlok} einde={<Stand l={live?.id === l.id ? { ...l, klaar: live.klaar } : l} />}>
      {l.naam}
    </NavItem>
  );
  return (
    <div className="flex-1 overflow-y-auto px-3 pt-4 pb-6">
      <VestigingKeuze vestigingen={vestigingen} huidig={code} basis="/taken" zoek={zoek} />
      {lijsten.length === 0 && <p className="px-3 py-2 text-muted-foreground">Geen takenlijsten op deze dag.</p>}
      <nav aria-label="Takenlijsten">
        <ul className="flex flex-col gap-1">
          {AFDELINGEN.map((a) => {
            const hier = lijsten.filter((l) => l.afdeling === a);
            if (hier.length === 0) return null;
            const blokken = inBlokken(hier);
            return (
              <NavSectie key={a} naam={AFDELING_NAAM[a]} icoon={AFDELING_ICOON[a]} open={open === a} onWissel={() => setOpen((o) => (o === a ? null : a))}>
                {blokken
                  ? blokken.map((b) => (
                      <li key={b.naam} className="mb-1 rounded-xl bg-card p-1">
                        <p className="flex items-center gap-2 px-2 pt-2 pb-1 text-xs text-muted-foreground [&_svg]:size-4 [&_svg]:text-messing">
                          {BLOK_ICOON[b.naam]}
                          {b.naam}
                        </p>
                        <ul aria-label={b.naam}>{b.lijsten.map((l) => item(l, true))}</ul>
                      </li>
                    ))
                  : hier.map((l) => item(l, false))}
              </NavSectie>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function Stand({ l }: { l: LijstStand }) {
  return (
    <span className="flex shrink-0 items-center gap-2 text-xs font-normal text-muted-foreground">
      {l.melding && (
        <span title="Er ontbreken aantallen">
          <CircleAlert aria-hidden className="size-4 text-waarschuwing" />
          <span className="sr-only">Er ontbreken aantallen</span>
        </span>
      )}
      {l.verborgen && (
        <span title="Verborgen">
          <EyeOff aria-hidden className="size-4" />
          <span className="sr-only">Verborgen</span>
        </span>
      )}
      {l.afvinken && (l.stand === "afgerond" ? <span className="text-succes">✓ Afgerond</span> : `${l.klaar} van ${l.totaal}`)}
    </span>
  );
}
