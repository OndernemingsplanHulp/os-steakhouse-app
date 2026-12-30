import Link from "next/link";
import { X } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";

/** "Beheer" rechtsboven in de gewone app. De Werkbalk tekent hem alleen voor wie iets mag beheren. */
export function BeheerKnop({ href = "/beheer" }: { href?: string }) {
  return (
    <Link href={href} className={buttonVariants({ variant: "tekst", className: "sm:text-xl" })}>
      Beheer
    </Link>
  );
}

/** "Beheer sluiten" rechtsboven in Beheer: terug naar dezelfde plek in de gewone app. Op de telefoon "Sluiten"; op een heel smal scherm alleen het kruisje. */
export function BeheerSluiten({ href }: { href: string }) {
  return (
    <Link href={href} aria-label="Beheer sluiten" className={buttonVariants({ variant: "tekst", className: "border-input max-sm:min-w-12 max-sm:gap-1" })}>
      <X aria-hidden className="size-5" strokeWidth={1.75} />
      <span className="max-sm:hidden">Beheer sluiten</span>
      <span className="max-[359px]:hidden sm:hidden">Sluiten</span>
    </Link>
  );
}
