"use client";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { buttonVariants } from "@/kern/ui/button";

/** Is er een vorig scherm binnen de app? Oudere browsers kennen de Navigation API niet; die kijken naar de lengte. */
function kanTerug() {
  const { navigation } = window as { navigation?: { canGoBack?: boolean } };
  return navigation?.canGoBack ?? window.history.length > 1;
}

/** Pijltje terug: naar het scherm waar je net was; bij een direct geopende link naar `anders`. */
export function TerugKnop({ anders }: { anders: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Terug"
      data-terug
      title="Terug"
      onClick={() => (kanTerug() ? router.back() : router.push(anders))}
      className={buttonVariants({ variant: "werkbalk", size: "icon" })}
    >
      <ChevronLeft aria-hidden className="size-7 sm:size-8" strokeWidth={1.75} />
    </button>
  );
}
