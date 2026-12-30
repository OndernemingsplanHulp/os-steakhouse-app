import Image from "next/image";
import Link from "next/link";
import { Wrench } from "lucide-react";
import type { ReactNode } from "react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { cn } from "@/kern/ui/utils";
import { AccountMenu } from "./account-menu";
import { BeheerKnop, BeheerSluiten } from "./beheer-knop";
import { TerugKnop } from "./terug-knop";
import { ZijbalkKnop } from "./zijbalk-schil";

/**
 * Vaste bovenbalk, op elk scherm hetzelfde: logo (naar het startscherm), terug, eventueel de
 * zijbalk-knop en de titel; rechts de acties, Beheer en het account. Het pijltje gaat naar het
 * vorige scherm; `terug` geldt alleen als er geen vorig scherm is. Zonder `terug` is dit het
 * startscherm: geen pijltje en geen logo (dat staat daar groot in het midden).
 *
 * Met `app` is dit de bovenbalk van Beheer (voorstel 2 in docs/ontwerp/beheer-herkenbaar-voorstel.html):
 * gouden tint en lijn, "Beheer" op de plek van het logo en rechts "Beheer sluiten". Wie niets mag beheren,
 * krijgt altijd de gewone balk.
 */
export async function Werkbalk({
  links = <ZijbalkKnop />,
  terug,
  titel,
  acties,
  beheer,
  app,
}: {
  links?: ReactNode;
  terug?: string;
  titel?: string;
  acties?: ReactNode;
  /** Bestemming van de knop Beheer; standaard het beheeroverzicht. */
  beheer?: string;
  /** Alleen in Beheer: dezelfde plek in de gewone app, voor "Beheer sluiten". */
  app?: string;
}) {
  const gebruiker = await vereisGebruiker();
  const magBeheren = magIetsBeheren(await mijnToewijzingen(gebruiker.id));
  const inBeheer = app !== undefined && magBeheren;
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-(--balk) shrink-0 items-center gap-1 px-2 sm:px-4",
        // Focus in de hele balk: witte lijn, alleen bij het toetsenbord.
        "[&_:focus-visible]:ring-0 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-foreground [&_:focus-visible]:outline-solid",
        inBeheer
          ? "border-b-2 border-messing bg-[color-mix(in_srgb,var(--messing)_22%,var(--background))]"
          : "bg-background/95 backdrop-blur",
      )}
    >
      {/* Boven een open linkerkolom loopt dit deel tot de rand van die kolom: de zijbalk-knop staat rechts boven
          de kolom en de titel begint waar de inhoud begint. Beide schuiven mee met de breedte. */}
      <div className="flex shrink-0 items-center gap-1 md:min-w-(--kop-breedte)">
      {terug && (
        <>
          {inBeheer ? (
            <Link href="/beheer" className="flex h-12 shrink-0 items-center gap-2 rounded-xl px-1 text-lg font-bold whitespace-nowrap sm:text-xl">
              <Wrench aria-hidden className="size-5 text-messing sm:size-6" strokeWidth={1.75} />
              Beheer
            </Link>
          ) : (
            <Link href="/" aria-label="Naar het startscherm" className="shrink-0 rounded-xl">
              <Image src="/os-steakhouse-logo.png" alt="" width={60} height={60} className="size-12 sm:size-15" />
            </Link>
          )}
          <TerugKnop anders={terug} />
        </>
      )}
      {links && <span className="ml-auto flex">{links}</span>}
      </div>
      {titel && (
        // Op een telefoon met acties of in Beheer is er geen ruimte voor de titel; de grote kop eronder zegt het al.
        <p className={cn("ml-3 min-w-0 md:ml-[var(--titel-marge,12px)] truncate text-lg font-semibold sm:text-xl", (acties || inBeheer) && "max-sm:sr-only")}>
          {titel}
        </p>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1">
        {acties}
        {inBeheer ? <BeheerSluiten href={app} /> : magBeheren && <BeheerKnop href={beheer} />}
        <AccountMenu naam={gebruiker.naam} />
      </div>
    </header>
  );
}
