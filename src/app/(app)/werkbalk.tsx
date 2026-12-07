import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";
import { AccountMenu } from "./account-menu";

/**
 * Werkbalk volgens Apple HIG: links (leidend) eventueel de zijbalk-knop en "terug", dan de titel;
 * rechts de acties en het account. Zie docs/ontwerp/UX-ONDERZOEK.md.
 */
export async function Werkbalk({
  links,
  terug,
  titel,
  acties,
}: {
  links?: ReactNode;
  terug?: string;
  titel?: string;
  acties?: ReactNode;
}) {
  const gebruiker = await vereisGebruiker();
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-1 bg-background/95 px-3 backdrop-blur">
      {links}
      {terug && (
        <Link
          href={terug}
          aria-label="Terug"
          title="Terug"
          className={buttonVariants({ variant: "werkbalk", size: "icon" })}
        >
          <ChevronLeft aria-hidden className="size-7" strokeWidth={1.75} />
        </Link>
      )}
      {titel && (
        // Op een telefoon met acties is er geen ruimte voor de titel; de grote kop eronder zegt het al.
        <p
          className={cn(
            "ml-2 min-w-0 truncate text-[17px] font-semibold",
            acties && "max-sm:sr-only",
          )}
        >
          {titel}
        </p>
      )}
      <div className="ml-auto flex items-center gap-1">
        {acties}
        <AccountMenu naam={gebruiker.naam} />
      </div>
    </header>
  );
}
