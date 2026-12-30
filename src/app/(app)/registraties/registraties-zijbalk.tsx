"use client";
import { useState } from "react";
import { Banknote, ClipboardList, EyeOff, NotebookPen } from "lucide-react";
import type { FormulierTegel } from "@/modules/registraties/service";
import { GESCHIEDENIS, NIEUW } from "./teksten";
import { NavItem, NavSectie, VestigingKeuze } from "../navigatie";

function icoon(naam: string) {
  const Icoon = /kas/i.test(naam) ? Banknote : /logboek/i.test(naam) ? NotebookPen : ClipboardList;
  return <Icoon aria-hidden strokeWidth={1.75} />;
}

const STAND = { afgerond: <span className="text-succes">✓ Afgerond</span>, concept: "Concept" } as const;

/** Linkerkolom van Registraties: per formulier een nieuwe registratie toevoegen of de geschiedenis bekijken. */
export function RegistratiesZijbalk({
  vestigingen,
  code,
  formulieren,
  magBekijken,
  formulierId,
  actief,
}: {
  vestigingen: { code: string; naam: string }[];
  code: string;
  formulieren: FormulierTegel[];
  magBekijken: boolean;
  formulierId?: string;
  actief?: "vandaag" | "eerder";
}) {
  const [open, setOpen] = useState<string | null>(formulierId ?? formulieren[0]?.id ?? null);
  const basis = `/registraties/${code.toLowerCase()}`;
  return (
    <div className="flex-1 overflow-y-auto px-3 pt-4 pb-6">
      <VestigingKeuze vestigingen={vestigingen} huidig={code} basis="/registraties" />
      {formulieren.length === 0 && <p className="px-3 py-2 text-muted-foreground">Er zijn nog geen registraties voor deze vestiging.</p>}
      <nav aria-label="Registraties">
        <ul className="flex flex-col gap-1">
          {formulieren.map((f) => (
            <NavSectie key={f.id} naam={f.naam} icoon={icoon(f.naam)} open={open === f.id} onWissel={() => setOpen((o) => (o === f.id ? null : f.id))}>
              <NavItem
                href={`${basis}/${f.id}/invullen`}
                actief={f.id === formulierId && actief === "vandaag"}
                einde={
                  <span className="flex shrink-0 items-center gap-2 text-xs font-normal text-muted-foreground">
                    {f.verborgen && (
                      <span title="Verborgen">
                        <EyeOff aria-hidden className="size-4" />
                        <span className="sr-only">Verborgen</span>
                      </span>
                    )}
                    {f.vandaag && STAND[f.vandaag]}
                  </span>
                }
              >
                {NIEUW[f.vandaag ?? "geen"]}
              </NavItem>
              {magBekijken && (
                <NavItem href={`${basis}/${f.id}?geschiedenis=open`} actief={f.id === formulierId && actief === "eerder"}>
                  {GESCHIEDENIS}
                </NavItem>
              )}
            </NavSectie>
          ))}
        </ul>
      </nav>
    </div>
  );
}
