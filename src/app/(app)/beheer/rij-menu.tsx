"use client";
import { Menu } from "@base-ui/react/menu";
import { Ellipsis, Trash2, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";

export type MenuKeuze = { tekst: string; icoon: LucideIcon; doe: () => void };

/** Drie puntjes achter een rij met de minder gebruikte acties (pijltjestoetsen, Escape en buiten klikken werken). */
export function RijMenu({ naam, keuzes }: { naam: string; keuzes: MenuKeuze[] }) {
  if (keuzes.length === 0) return null;
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger aria-label={`Meer voor ${naam}`} className={buttonVariants({ variant: "ghost", size: "icon", className: "text-muted-foreground" })}>
        <Ellipsis aria-hidden className="size-6" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} className="z-50">
          <Menu.Popup className="w-72 rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl shadow-black/40 outline-none">
            {keuzes.map((k) => (
              <Menu.Item key={k.tekst} onClick={k.doe} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 outline-none select-none data-highlighted:bg-secondary">
                <k.icoon aria-hidden className={cn("size-5 shrink-0", k.icoon === Trash2 ? "text-destructive" : "text-messing")} strokeWidth={1.75} />
                {k.tekst}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
