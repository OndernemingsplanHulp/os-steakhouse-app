import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

/** Welke knop wanneer: docs/ontwerp/STIJLBOEK.md. De lijn bij het toetsenbord komt uit globals.css. */
const varianten = cva(
  "inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-colors select-none active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        /** OS-rood, zonder rand: alleen de laatste stap (Inloggen, Afronden, Publiceren), hooguit één per scherm. */
        laatste: "bg-os-rood text-foreground hover:bg-os-rood-licht",
        outline: "border-input hover:bg-foreground/8 aria-expanded:bg-foreground/8",
        secondary: "bg-secondary text-secondary-foreground hover:bg-border",
        ghost: "hover:bg-foreground/8 aria-expanded:bg-foreground/8",
        /** Verwijderen: grijze rand, alleen woord en icoon lichtrood. */
        destructive: "border-input text-destructive hover:bg-foreground/8",
        /** Werkbalk (Apple-stijl): icoon of tekst in goud, zonder rand. */
        werkbalk: "text-messing hover:bg-card aria-expanded:bg-card",
        /** Hoofdactie in de werkbalk als tekstknop, bijv. "Wijzig". */
        tekst: "max-sm:px-2 sm:px-3 font-semibold text-messing hover:bg-card",
      },
      size: {
        default: "h-12 gap-2 px-6 text-base",
        lg: "h-14 gap-2 px-6 text-lg",
        icon: "size-12",
      },
    },
    compoundVariants: [{ variant: "tekst", size: "default", className: "max-sm:text-sm sm:text-lg" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

/** Knopstijl, ook voor links; cn zorgt dat een link dezelfde lettergrootte krijgt als een knop. */
const buttonVariants = (p?: Parameters<typeof varianten>[0]) => cn(varianten(p));

/** `bezig`: knop staat uit en toont "Bezig…" zolang de actie loopt. */
function Button({
  bezig = false,
  disabled,
  children,
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof varianten> & { bezig?: boolean }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || bezig}
      {...props}
    >
      {bezig ? "Bezig…" : children}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
