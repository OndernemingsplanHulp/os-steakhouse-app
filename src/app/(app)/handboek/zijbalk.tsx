"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/kern/ui/utils";
import { metNummer } from "@/modules/handboek/nummering";
import type { NavigatieSectie } from "@/modules/handboek/service";
import { HoofdstukIcoon } from "./icoon";
import { directePagina } from "./secties";
import { HIER } from "../navigatie";
import { HandboekZoeken } from "../zoekveld";

const rij =
  "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-base outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60";

/** Welke sectie en pagina horen bij de huidige URL? */
function plek(pad: string, secties: NavigatieSectie[]) {
  const pagina = /^\/handboek\/pagina\/([^/]+)/.exec(pad)?.[1] ?? null;
  const sectie = pagina
    ? (secties.find((s) => s.paginas.some((p) => p.id === pagina))?.id ?? null)
    : (/^\/handboek\/([0-9a-f-]{36})$/.exec(pad)?.[1] ?? null);
  return { pagina, sectie };
}

/**
 * Inhoud van de zijbalk: zoeken (vast bovenaan) en de secties (Kop 1) met hun pagina's (Kop 2).
 * Eén sectie tegelijk open. Een gesloten sectie opent met haar startpagina; nog een keer klikken
 * klapt alleen dicht. Toont alleen wat de server voor deze gebruiker heeft opgehaald.
 */
export function Zijbalk({ secties }: { secties: NavigatieSectie[] }) {
  const router = useRouter();
  const hier = plek(usePathname(), secties);
  const [open, setOpen] = useState(hier.sectie);
  const [vorigeSectie, setVorigeSectie] = useState(hier.sectie);
  if (hier.sectie !== vorigeSectie) {
    setVorigeSectie(hier.sectie);
    if (hier.sectie) setOpen(hier.sectie);
  }
  const wissel = (id: string) => {
    if (open === id) return setOpen(null);
    setOpen(id);
    router.push(`/handboek/${id}`);
  };

  return (
    <>
      <div className="shrink-0 p-3">
        <HandboekZoeken />
      </div>
      <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pt-1 pb-6">
        {secties.map((s) => {
          const isOpen = open === s.id;
          const lijstId = `sectie-${s.id}`;
          const direct = directePagina(s);
          const naam = metNummer(s.nummer, s.naam);
          const kop = (
            <>
              <HoofdstukIcoon naam={s.icoon} className="size-5.5 shrink-0 text-messing" />
              <span className="min-w-0 flex-1 truncate" title={naam}>
                {naam}
              </span>
            </>
          );
          if (direct) {
            const actief = hier.sectie === s.id;
            return (
              <li key={s.id}>
                <Link href={direct} aria-current={actief ? "page" : undefined} className={cn(rij, "font-semibold", actief && HIER)}>
                  {kop}
                </Link>
              </li>
            );
          }
          const opStart = hier.sectie === s.id && !hier.pagina;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => wissel(s.id)}
                aria-expanded={isOpen}
                aria-controls={isOpen ? lijstId : undefined}
                aria-current={opStart ? "page" : undefined}
                className={cn(rij, "font-semibold", (opStart || (hier.sectie === s.id && !isOpen)) && HIER)}
              >
                {kop}
                <ChevronRight
                  aria-hidden
                  className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-90")}
                />
              </button>
              {isOpen && (
                <ul id={lijstId} aria-label={`Pagina's van ${s.naam}`} className="flex flex-col gap-1 pt-1">
                  {s.paginas.map((p) => {
                    const actief = hier.pagina === p.id;
                    return (
                      <li key={p.id}>
                        <Link
                          href={`/handboek/pagina/${p.id}`}
                          aria-current={actief ? "page" : undefined}
                          className={cn(
                            "flex min-h-12 items-center gap-2 rounded-xl pr-3 pl-12 text-base text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60",
                            actief && HIER,
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate" title={metNummer(p.nummer, p.titel)}>
                            {metNummer(p.nummer, p.titel)}
                          </span>
                          {p.vestigingCode && (
                            <span className="shrink-0 rounded-full border border-border px-2 text-xs text-muted-foreground">
                              {p.vestigingCode}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
