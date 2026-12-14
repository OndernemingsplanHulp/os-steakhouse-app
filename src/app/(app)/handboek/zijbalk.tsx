"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronRight, LayoutGrid, Search } from "lucide-react";
import { cn } from "@/kern/ui/utils";
import { metNummer } from "@/modules/handboek/nummering";
import type { NavigatieSectie } from "@/modules/handboek/service";
import { HoofdstukIcoon } from "./icoon";

const rij =
  "flex min-h-12 items-center gap-3 rounded-xl px-3 text-base outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60";

/** Welke sectie en pagina horen bij de huidige URL? */
function plek(pad: string, secties: NavigatieSectie[]) {
  const pagina = /^\/handboek\/pagina\/([^/]+)/.exec(pad)?.[1] ?? null;
  const sectie = pagina
    ? (secties.find((s) => s.paginas.some((p) => p.id === pagina))?.id ?? null)
    : (/^\/handboek\/([0-9a-f-]{36})$/.exec(pad)?.[1] ?? null);
  return { pagina, sectie };
}

/**
 * Inhoud van de zijbalk: logo, zoeken, "Alle secties" en de secties (Kop 1) met hun pagina's
 * (Kop 2). Toont alleen wat de server voor deze gebruiker heeft opgehaald (rechten server-side).
 */
export function Zijbalk({ secties }: { secties: NavigatieSectie[] }) {
  const pad = usePathname();
  const hier = plek(pad, secties);
  const [open, setOpen] = useState<Set<string>>(() => new Set(hier.sectie ? [hier.sectie] : []));
  const [vorigeSectie, setVorigeSectie] = useState(hier.sectie);
  if (hier.sectie !== vorigeSectie) {
    setVorigeSectie(hier.sectie);
    if (hier.sectie && !open.has(hier.sectie)) setOpen(new Set(open).add(hier.sectie));
  }
  const wissel = (id: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <div className="flex h-16 shrink-0 items-center px-3">
        <Link
          href="/"
          aria-label="Naar het startscherm"
          className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <Image src="/os-steakhouse-logo.png" alt="" width={56} height={56} />
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-6">
        <form action="/handboek/zoeken" role="search" className="mb-3">
          <label className="flex h-11 items-center gap-2.5 rounded-xl bg-card px-3 text-muted-foreground focus-within:ring-3 focus-within:ring-ring/60">
            <Search aria-hidden className="size-4.5 shrink-0" strokeWidth={1.75} />
            <span className="sr-only">Zoek in het handboek</span>
            <input
              type="search"
              name="q"
              placeholder="Zoeken"
              enterKeyHint="search"
              minLength={2}
              maxLength={100}
              required
              className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground/70"
            />
          </label>
        </form>

        <Link
          href="/handboek"
          aria-current={pad === "/handboek" ? "page" : undefined}
          className={cn(rij, pad === "/handboek" && "bg-secondary")}
        >
          <LayoutGrid aria-hidden className="size-5.5 text-messing" strokeWidth={1.75} />
          Alle secties
        </Link>
        <div className="mx-3 my-2 h-px bg-border" />

        <ul className="flex flex-col gap-0.5">
          {secties.map((s) => {
            const isOpen = open.has(s.id);
            const lijstId = `sectie-${s.id}`;
            return (
              <li key={s.id}>
                <div className="flex items-center">
                  <Link
                    href={`/handboek/${s.id}`}
                    aria-current={hier.sectie === s.id && !hier.pagina ? "page" : undefined}
                    className={cn(
                      rij,
                      "min-w-0 flex-1 font-semibold",
                      hier.sectie === s.id && !isOpen && "bg-secondary",
                    )}
                  >
                    <HoofdstukIcoon naam={s.icoon} className="size-5.5 shrink-0 text-messing" />
                    <span className="truncate" title={metNummer(s.nummer, s.naam)}>
                      {metNummer(s.nummer, s.naam)}
                    </span>
                  </Link>
                  {s.paginas.length > 0 && (
                    <button
                      type="button"
                      onClick={() => wissel(s.id)}
                      aria-expanded={isOpen}
                      aria-controls={lijstId}
                      aria-label={`${s.naam} ${isOpen ? "inklappen" : "uitklappen"}`}
                      className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60"
                    >
                      <ChevronRight
                        aria-hidden
                        className={cn("size-4.5 transition-transform", isOpen && "rotate-90")}
                      />
                    </button>
                  )}
                </div>
                {isOpen && (
                  <ul id={lijstId} className="flex flex-col gap-0.5 pb-1">
                    {s.paginas.map((p) => {
                      const actief = hier.pagina === p.id;
                      return (
                        <li key={p.id}>
                          <Link
                            href={`/handboek/pagina/${p.id}`}
                            aria-current={actief ? "page" : undefined}
                            className={cn(
                              "relative flex min-h-11 items-center gap-2 rounded-xl pr-3 pl-11 text-[15px] text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60",
                              actief &&
                                "bg-secondary font-medium text-foreground before:absolute before:inset-y-3 before:left-6 before:w-0.75 before:rounded-full before:bg-messing",
                            )}
                          >
                            <span className="min-w-0 flex-1 truncate" title={metNummer(p.nummer, p.titel)}>
                              {metNummer(p.nummer, p.titel)}
                            </span>
                            {p.vestigingCode && (
                              <span className="shrink-0 rounded-full border border-border px-1.5 text-[11px] text-muted-foreground">
                                {p.vestigingCode}
                              </span>
                            )}
                            {p.concept && (
                              <span className="shrink-0 rounded-full border border-dashed border-waarschuwing/60 px-1.5 text-[11px] text-waarschuwing">
                                concept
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
      </div>
    </>
  );
}
