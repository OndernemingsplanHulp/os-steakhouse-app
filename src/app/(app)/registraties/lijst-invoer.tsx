"use client";
/**
 * Een lijst van namen of dingen invullen: het invulveld en de knop "Toevoegen" blijven op hun plek,
 * wat je toevoegt staat eronder. Gebruikt bij registraties (namen, bestuurders) en in Beheer
 * (voertuigen, producten, soorten).
 */
import { useId, useRef, useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";

export const invoer =
  "h-12 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function LijstInvoer({
  id,
  label,
  wat,
  items,
  max,
  voegToe,
  verwijder,
  hernoem,
  suggesties = [],
  uitleg,
  extra,
}: {
  id: string;
  label: string;
  /** Eén item, bijv. "Voertuig": voor de knop en de namen van de regels. */
  wat: string;
  items: string[];
  max: number;
  voegToe: (naam: string) => void;
  verwijder: (i: number) => void;
  /** Alleen meegeven als namen op hun plek aan te passen zijn. */
  hernoem?: (i: number, naam: string) => void;
  suggesties?: string[];
  uitleg?: string;
  /** Extra velden bij een regel, bijv. tijden. */
  extra?: (i: number) => ReactNode;
}) {
  const [nieuw, setNieuw] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const foutId = useId();
  const vak = useRef<HTMLDivElement>(null);
  const veld = useRef<HTMLInputElement>(null);

  /** Staat deze naam er al (hoofdletters tellen niet)? */
  const bestaat = (naam: string, behalve = -1) => items.some((x, i) => i !== behalve && x.toLowerCase() === naam.toLowerCase());

  const toevoegen = (tekst: string, blijf = true) => {
    const naam = tekst.trim();
    if (blijf) veld.current?.focus();
    if (!naam) return;
    if (bestaat(naam)) return setFout(`${naam} staat al in de lijst.`);
    if (items.length >= max) return setFout(`Er passen niet meer dan ${max} regels in deze lijst.`);
    voegToe(naam);
    setNieuw("");
    setFout(null);
  };
  const keuzes = suggesties.filter((n) => !items.includes(n));

  return (
    <div ref={vak} role="group" aria-label={label} tabIndex={-1} className="@container flex min-w-0 flex-col gap-2 outline-none">
      <div className="flex gap-2">
        <input
          ref={veld}
          id={id}
          aria-label={label}
          aria-invalid={fout ? true : undefined}
          aria-describedby={fout ? foutId : undefined}
          list={keuzes.length > 0 ? `${id}-lijst` : undefined}
          className={cn(invoer, "flex-1")}
          value={nieuw}
          maxLength={80}
          autoComplete="off"
          onChange={(e) => {
            setFout(null);
            // Een gekozen suggestie direct toevoegen.
            if (keuzes.includes(e.target.value) && (e.nativeEvent as InputEvent).inputType !== "insertText") toevoegen(e.target.value);
            else setNieuw(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            toevoegen(nieuw);
          }}
          // Vergeten op Toevoegen te drukken: anders zou de naam bij het opslaan verloren gaan.
          onBlur={() => toevoegen(nieuw, false)}
        />
        <Button type="button" variant="outline" className="px-4" aria-label={`${wat} toevoegen`} onClick={() => toevoegen(nieuw)}>
          <Plus aria-hidden className="text-messing" /> Toevoegen
        </Button>
        {keuzes.length > 0 && (
          <datalist id={`${id}-lijst`}>
            {keuzes.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        )}
      </div>
      {fout && (
        <p id={foutId} role="alert" className="text-sm text-destructive">
          {fout}
        </p>
      )}
      {uitleg && <p className="text-sm text-muted-foreground">{uitleg}</p>}
      {items.length > 0 && (
        <ul>
          {items.map((naam, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-3 border-t border-border py-1 first:border-t-0">
              {hernoem ? (
                <NaamInvoer label={`${wat} ${i + 1}`} naam={naam} bestaat={(n) => bestaat(n, i)} zet={(n) => hernoem(i, n)} />
              ) : (
                <span className="min-w-0 flex-1 wrap-anywhere">{naam}</span>
              )}
              {extra && <div className="order-last w-full pb-2 @lg:order-none @lg:w-auto @lg:pb-0">{extra(i)}</div>}
              <button
                type="button"
                aria-label={`${naam} verwijderen`}
                onClick={() => {
                  verwijder(i);
                  setFout(null);
                  // De knop verdwijnt; focus op de lijst (niet op het veld, anders springt het toetsenbord open).
                  vak.current?.focus();
                }}
                className="grid size-12 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <X aria-hidden className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Naam op zijn plek aanpassen. Laat je hem leeg of dubbel achter, dan komt de oude naam terug. */
function NaamInvoer({
  label,
  naam,
  bestaat,
  zet,
}: {
  label: string;
  naam: string;
  bestaat: (naam: string) => boolean;
  zet: (naam: string) => void;
}) {
  // Alleen gevuld tijdens het typen.
  const [bezig, setBezig] = useState<{ tekst: string; oud: string } | null>(null);
  const mag = (tekst: string) => tekst.trim() !== "" && !bestaat(tekst.trim());
  const ongeldig = bezig !== null && !mag(bezig.tekst);
  return (
    <input
      aria-label={label}
      aria-invalid={ongeldig || undefined}
      className={cn(invoer, "flex-1")}
      value={bezig?.tekst ?? naam}
      maxLength={80}
      autoComplete="off"
      onChange={(e) => {
        const tekst = e.target.value;
        setBezig({ tekst, oud: bezig?.oud ?? naam });
        if (mag(tekst)) zet(tekst.trim());
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        e.currentTarget.blur();
      }}
      onBlur={() => {
        if (bezig && ongeldig) zet(bezig.oud);
        setBezig(null);
      }}
    />
  );
}
