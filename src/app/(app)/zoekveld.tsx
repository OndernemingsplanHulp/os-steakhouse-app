import { Search } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";

/** Zoekbalk voor de hele app: veld met een knop rechts, zodat zoeken ook zonder Enter-toets kan. Staat zelf in een form. */
export function Zoekveld({ naam, label, waarde, autoFocus, verplicht, className }: { naam: string; label: string; waarde?: string; autoFocus?: boolean; verplicht?: boolean; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center rounded-xl bg-card has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring", className)}>
      <input
        type="search"
        name={naam}
        aria-label={label}
        placeholder={label}
        defaultValue={waarde}
        enterKeyHint="search"
        minLength={verplicht ? 2 : undefined}
        maxLength={100}
        required={verplicht}
        autoFocus={autoFocus}
        className="h-12 min-w-0 flex-1 bg-transparent pl-4 text-base outline-none placeholder:text-muted-foreground"
      />
      <button type="submit" aria-label="Zoeken" title="Zoeken" className={buttonVariants({ variant: "secondary", size: "icon", className: "shrink-0" })}>
        <Search aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/** Zoeken in het handboek. */
export function HandboekZoeken({ waarde, autoFocus }: { waarde?: string; autoFocus?: boolean }) {
  return (
    <form action="/handboek/zoeken" role="search">
      <Zoekveld naam="q" label="Zoek in het handboek" waarde={waarde} autoFocus={autoFocus} verplicht />
    </form>
  );
}
