import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";

/** Eén uiterlijk voor tekstveld, keuzelijst en tekstvak. */
const VELD =
  "w-full min-w-0 rounded-lg border border-input bg-transparent px-3 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

/** Keuzelijst (select); de opties zijn donker, ook in Windows. */
function Keuzelijst({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(VELD, "h-12 [&_option]:bg-popover", className)} {...props} />;
}

function Tekstvak({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea rows={3} className={cn(VELD, "min-h-24 py-3", className)} {...props} />;
}

/** Aankruisvakje van 24 px; zet het in een label van minstens 48 px hoog. */
function Vinkje({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return <input type="checkbox" className={cn("size-6 shrink-0 accent-messing", className)} {...props} />;
}

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-2 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { Input, Keuzelijst, Tekstvak, Vinkje };
