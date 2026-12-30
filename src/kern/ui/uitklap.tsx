import { UitklapPijl } from "@/kern/ui/uitklap-pijl";
import type { ReactNode } from "react";
import { cn } from "./utils";

/** Uitklapbaar deel: de hele kopregel is klikbaar, het pijltje draait mee. Werkt zonder JavaScript. */
export function Uitklap({ kop, open, className, kopClass, children }: { kop: ReactNode; open?: boolean; className?: string; kopClass?: string; children: ReactNode }) {
  return (
    <details open={open} className={cn("group/uitklap", className)}>
      <summary
        className={cn(
          "flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60 [&::-webkit-details-marker]:hidden",
          kopClass,
        )}
      >
        <span className="min-w-0 flex-1">{kop}</span>
        <UitklapPijl className="group-open/uitklap:rotate-180" />
      </summary>
      {children}
    </details>
  );
}
