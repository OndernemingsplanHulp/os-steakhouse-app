"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ClipboardList, House, LayoutGrid, ListChecks, Users } from "lucide-react";
import { cn } from "@/kern/ui/utils";
import { HIER } from "../navigatie";
import type { Onderdeel, OnderdeelSleutel } from "./overzicht";

const ICONEN = { handboek: BookOpen, taken: ListChecks, registraties: ClipboardList, gebruikers: Users, startscherm: LayoutGrid } satisfies Record<OnderdeelSleutel, unknown>;

/** De onderdelen van Beheer; een cijfer waar iets aandacht nodig heeft. */
export function BeheerOnderdelen({ onderdelen, overzicht = false }: { onderdelen: Onderdeel[]; overzicht?: boolean }) {
  const pad = usePathname();
  const regel = (href: string, titel: string, Icoon: typeof House, actief: boolean, aandacht = 0) => (
    <li key={href}>
      <Link
        href={href}
        aria-current={actief ? "page" : undefined}
        className={cn("flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground", actief && HIER)}
      >
        <Icoon aria-hidden className="size-5.5 shrink-0 text-messing" strokeWidth={1.75} />
        <span className="min-w-0 flex-1 truncate">{titel}</span>
        {aandacht > 0 && (
          <span className="grid size-6 shrink-0 place-items-center rounded-lg border border-waarschuwing text-xs text-waarschuwing">
            {aandacht}
            <span className="sr-only"> keer aandacht nodig</span>
          </span>
        )}
      </Link>
    </li>
  );
  return (
    <ul className="flex flex-col gap-1">
      {overzicht && regel("/beheer", "Overzicht", House, pad === "/beheer")}
      {onderdelen.map((o) => regel(o.href, o.titel, ICONEN[o.sleutel], pad.startsWith(o.href), o.aandacht))}
    </ul>
  );
}

export function BeheerZijbalk({ onderdelen }: { onderdelen: Onderdeel[] }) {
  return (
    <nav aria-label="Onderdelen van Beheer" className="flex-1 overflow-y-auto px-3 pt-4 pb-6">
      <BeheerOnderdelen onderdelen={onderdelen} overzicht />
    </nav>
  );
}
