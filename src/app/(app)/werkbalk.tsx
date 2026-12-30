import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { cn } from "@/kern/ui/utils";
import { AccountMenu } from "./account-menu";
import { BeheerKnop } from "./beheer-knop";
import { TerugKnop } from "./terug-knop";
import { ZijbalkKnop } from "./zijbalk-schil";

/**
 * Vaste bovenbalk, op elk scherm hetzelfde: logo (naar het startscherm), terug, eventueel de
 * zijbalk-knop en de titel; rechts de acties, Beheer en het account. Het pijltje gaat naar het
 * vorige scherm; `terug` geldt alleen als er geen vorig scherm is. Zonder `terug` is dit het
 * startscherm: geen pijltje en geen logo (dat staat daar groot in het midden).
 */
export async function Werkbalk({
  links = <ZijbalkKnop />,
  terug,
  titel,
  acties,
  beheer,
}: {
  links?: ReactNode;
  terug?: string;
  titel?: string;
  acties?: ReactNode;
  /** Bestemming van de knop Beheer; standaard het beheeroverzicht. */
  beheer?: string;
}) {
  const gebruiker = await vereisGebruiker();
  return (
    <header className="sticky top-0 z-20 flex h-(--balk) shrink-0 items-center gap-1 bg-background/95 px-2 backdrop-blur sm:px-4">
      {/* Boven een open linkerkolom loopt dit deel tot de rand van die kolom: de zijbalk-knop staat rechts boven
          de kolom en de titel begint waar de inhoud begint. Beide schuiven mee met de breedte. */}
      <div className="flex shrink-0 items-center gap-1 md:min-w-(--kop-breedte)">
      {terug && (
        <>
          <Link
            href="/"
            aria-label="Naar het startscherm"
            className="shrink-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            <Image src="/os-steakhouse-logo.png" alt="" width={60} height={60} className="size-12 sm:size-15" />
          </Link>
          <TerugKnop anders={terug} />
        </>
      )}
      {links && <span className="ml-auto flex">{links}</span>}
      </div>
      {titel && (
        // Op een telefoon met acties is er geen ruimte voor de titel; de grote kop eronder zegt het al.
        <p className={cn("ml-3 min-w-0 md:ml-[var(--titel-marge,12px)] truncate text-lg font-semibold sm:text-xl", acties && "max-sm:sr-only")}>
          {titel}
        </p>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1">
        {acties}
        <BeheerKnop href={beheer} />
        <AccountMenu naam={gebruiker.naam} />
      </div>
    </header>
  );
}
