import Link from "next/link";
import { FileUp } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";

/** Werkbalkknop naar "Handboek importeren" (alleen tonen aan beheerders). */
export function ImportKnop() {
  return (
    <Link
      href="/beheer/handboek/importeren"
      aria-label="Handboek importeren uit Word"
      title="Handboek importeren uit Word"
      className={buttonVariants({ variant: "werkbalk", size: "icon" })}
    >
      <FileUp aria-hidden className="size-6" strokeWidth={1.75} />
    </Link>
  );
}
