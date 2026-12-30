import { ChevronDown } from "lucide-react";
import { cn } from "@/kern/ui/utils";

/** Pijltje rechts op een uitklapbaar blok: omlaag = dicht, omhoog = open. */
export function UitklapPijl({ open, className }: { open?: boolean; className?: string }) {
  return <ChevronDown aria-hidden className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180", className)} />;
}
