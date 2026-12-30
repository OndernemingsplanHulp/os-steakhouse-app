"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, type ReactNode } from "react";
import { UitklapPijl } from "@/kern/ui/uitklap-pijl";
import { cn } from "@/kern/ui/utils";

/** Bouwstenen voor de linkerkolom van Taken en Registraties, in de stijl van het handboek. */

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

/** Wat open staat: één zachte gouden tint, overal hetzelfde (ook in het handboek). */
export const HIER = "bg-messing/15 hover:bg-messing/15 font-semibold text-foreground";

/** Uitklapbare sectie: klikken op de naam opent én sluit. De ouder houdt bij welke ene open is. */
export function NavSectie({ naam, icoon, open, onWissel, children }: { naam: string; icoon: ReactNode; open: boolean; onWissel: () => void; children: ReactNode }) {
  const id = useId();
  return (
    <li>
      <button
        type="button"
        onClick={onWissel}
        aria-expanded={open}
        aria-controls={id}
        className={cn("flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-semibold hover:bg-card", focus)}
      >
        <span aria-hidden className="text-messing [&_svg]:size-5.5">
          {icoon}
        </span>
        <span className="min-w-0 flex-1 truncate">{naam}</span>
        <UitklapPijl open={open} />
      </button>
      <ul id={id} hidden={!open} className="flex flex-col gap-1 pt-1 pb-2 [&[hidden]]:hidden">
        {children}
      </ul>
    </li>
  );
}

/** Eén regel onder een sectie; `einde` is een korte stand rechts. In een blok staat hij minder ver naar rechts. */
export function NavItem({ href, actief, einde, inBlok, children }: { href: string; actief: boolean; einde?: ReactNode; inBlok?: boolean; children: ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={actief ? "page" : undefined}
        className={cn(
          "flex min-h-12 items-center gap-2 rounded-xl py-1 pr-3 text-base leading-snug hover:bg-secondary",
          focus,
          inBlok ? "pl-4" : "pl-11.5 text-muted-foreground hover:text-foreground",
          actief && HIER,
        )}
      >
        <span className="min-w-0 flex-1">{children}</span>
        {einde}
      </Link>
    </li>
  );
}

/** Schakelaar tussen vestigingen; alleen voor wie er meer dan één heeft. `inBeheer`: over de volle breedte, de keuze staat in ?vestiging=. */
export function VestigingKeuze({ vestigingen, huidig, basis, zoek = "", inBeheer }: { vestigingen: { code: string; naam: string }[]; huidig: string; basis: string; zoek?: string; inBeheer?: boolean }) {
  if (vestigingen.length < 2) return null;
  return (
    <nav aria-label="Vestiging" className={cn("flex gap-1 rounded-2xl bg-card p-1", !inBeheer && "mb-3")}>
      {vestigingen.map((v) => {
        const hier = v.code === huidig;
        return (
          <Link
            key={v.code}
            href={inBeheer ? `${basis}?vestiging=${v.code.toLowerCase()}` : `${basis}/${v.code.toLowerCase()}${zoek}`}
            aria-current={hier ? "true" : undefined}
            className={cn(
              "flex min-h-12 min-w-0 items-center justify-center rounded-xl text-sm text-muted-foreground",
              // In Beheer groeit elke knop vanaf zijn eigen tekst, zodat een lange naam altijd past.
              inBeheer ? "flex-auto px-2 sm:px-4" : "flex-1 px-1",
              focus,
              hier && HIER,
            )}
          >
            <span className="truncate">{v.naam}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Overzicht zonder gekozen onderdeel. Telefoon: de linkerkolom is het scherm zelf. Vanaf 768 px
 * staat die kolom er al, dus dan meteen door naar het eerste onderdeel.
 */
export function DoorNaarEerste({ href }: { href: string | undefined }) {
  const router = useRouter();
  useEffect(() => {
    if (href && window.matchMedia("(min-width: 768px)").matches) router.replace(href);
  }, [href, router]);
  return null;
}
