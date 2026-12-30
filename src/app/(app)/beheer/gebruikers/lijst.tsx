"use client";
/** Gebruikers per vestiging en daarbinnen per rol, uitklapbaar zoals de andere lijsten in Beheer. */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ShieldCheck, Store, UserRound } from "lucide-react";
import type { GebruikerStatus } from "@/kern/gebruikers/service";
import { Leeg } from "@/kern/ui/melding";
import { cn } from "@/kern/ui/utils";
import { KlapRij, RIJ_ACTIEF, ZoekRegel } from "../lijst-delen";
import { StatusLabel } from "./status";

export type GebruikerRij = { id: string; naam: string; status: GebruikerStatus; linkTot: Date | null; ikzelf: boolean };
export type GebruikerGroep = { id: string; naam: string; /** Zonder naam: de gebruikers staan direct in de groep. */ blokken: { naam?: string; gebruikers: GebruikerRij[] }[] };

const ICONEN: Record<string, ReactNode> = { beheerders: <ShieldCheck />, zonder: <UserRound /> };
const Naam = ({ children, aantal }: { children: ReactNode; aantal: number }) => (
  <span className="min-w-0 flex-1 font-semibold break-words">
    {children} <span className="font-normal text-muted-foreground">({aantal})</span>
  </span>
);

export function GebruikersLijst({ groepen }: { groepen: GebruikerGroep[] }) {
  const [zoek, setZoek] = useState("");
  /** Eén groep tegelijk open; de rolblokken daarin beginnen open. */
  const [open, setOpen] = useState<string | null>(null);
  const [dicht, setDicht] = useState<string[]>([]);
  const term = zoek.trim().toLowerCase();
  const zichtbaar = groepen
    .map((g) => ({
      ...g,
      blokken: g.blokken.map((b) => ({ ...b, gebruikers: b.gebruikers.filter((u) => u.naam.toLowerCase().includes(term)) })).filter((b) => b.gebruikers.length > 0),
    }))
    .filter((g) => !term || g.blokken.length > 0);

  const rijen = (gebruikers: GebruikerRij[], label: string) => (
    <ul aria-label={label} className="bg-background/40">
      {gebruikers.map((g) => (
        <li key={g.id} className="border-t border-border">
          <Link href={`/beheer/gebruikers/${g.id}`} className={cn("flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl py-2 pr-4 pl-12", RIJ_ACTIEF, g.status === "uitgezet" && "text-muted-foreground")}>
            <span className="font-semibold break-words">
              {g.naam}
              {g.ikzelf && <span className="font-normal text-muted-foreground"> (jij)</span>}
            </span>
            <StatusLabel status={g.status} linkTot={g.linkTot} />
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-4">
      <ZoekRegel zoek={zoek} zetZoek={setZoek} />
      {zichtbaar.length === 0 ? (
        <Leeg>Niets gevonden.</Leeg>
      ) : (
        <ul aria-label="Gebruikers" className="overflow-hidden rounded-2xl bg-card">
          {zichtbaar.map((g) => {
            const isOpen = open === g.id || !!term;
            return (
              <li key={g.id} className="border-t border-border first:border-t-0">
                <div className="flex">
                  <KlapRij
                    open={isOpen}
                    klap={() => {
                      setOpen(open === g.id ? null : g.id);
                      setDicht([]);
                    }}
                    icoon={ICONEN[g.id] ?? <Store />}
                    className="min-h-16"
                  >
                    <Naam aantal={new Set(g.blokken.flatMap((b) => b.gebruikers.map((u) => u.id))).size}>{g.naam}</Naam>
                  </KlapRij>
                </div>
                {isOpen &&
                  g.blokken.map((b) => {
                    if (!b.naam) return <div key="alle">{rijen(b.gebruikers, g.naam)}</div>;
                    const sleutel = `${g.id}:${b.naam}`;
                    const blokOpen = !!term || !dicht.includes(sleutel);
                    return (
                      <div key={sleutel}>
                        <div className="flex border-t border-border">
                          <KlapRij open={blokOpen} klap={() => setDicht((d) => (blokOpen ? [...d, sleutel] : d.filter((x) => x !== sleutel)))} className="min-h-12 pl-12">
                            <Naam aantal={b.gebruikers.length}>{b.naam}</Naam>
                          </KlapRij>
                        </div>
                        {blokOpen && rijen(b.gebruikers, `${b.naam} ${g.naam}`)}
                      </div>
                    );
                  })}
                {isOpen && g.blokken.length === 0 && <p className="border-t border-border bg-background/40 py-4 pr-4 pl-12 text-muted-foreground">Nog geen gebruikers.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
