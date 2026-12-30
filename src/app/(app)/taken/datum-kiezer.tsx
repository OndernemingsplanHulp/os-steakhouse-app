"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, buttonVariants } from "@/kern/ui/button";

/**
 * De dag als één knop naast de titel: pijltjes voor een dag eerder of later, tik op de datum voor
 * de kalender van het apparaat (zo spring je snel naar bijv. vorige week vrijdag).
 */
export function DatumKiezer({
  datum,
  label,
  vorige,
  volgende,
  max,
  basisUrl,
  eerst,
}: {
  datum: string;
  label: string;
  vorige: string;
  /** Weglaten als er geen latere dag te kiezen is. */
  volgende?: string;
  /** Laatste dag die te kiezen is. */
  max?: string;
  basisUrl: string;
  /** Eerst doen bij het kiezen in de kalender; `false` = op deze dag blijven. */
  eerst?: () => Promise<boolean>;
}) {
  const router = useRouter();
  const veld = useRef<HTMLInputElement>(null);
  const url = (d: string) => `${basisUrl}?datum=${d}`;
  const open = () => {
    try {
      veld.current?.showPicker();
    } catch {
      veld.current?.focus();
    }
  };
  const pijl = buttonVariants({ variant: "ghost", size: "icon", className: "shrink-0" });
  return (
    <div role="group" aria-label="Dag" className="relative flex items-center rounded-xl bg-card max-sm:w-full">
      <Link href={url(vorige)} aria-label="Vorige dag" className={pijl}>
        <ChevronLeft aria-hidden className="size-6" />
      </Link>
      <button
        type="button"
        onClick={open}
        aria-label={`${label}. Andere datum kiezen`}
        className="min-h-12 min-w-40 flex-1 rounded-xl px-2 text-center font-semibold whitespace-nowrap hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        {label}
      </button>
      {volgende ? (
        <Link href={url(volgende)} aria-label="Volgende dag" className={pijl}>
          <ChevronRight aria-hidden className="size-6" />
        </Link>
      ) : (
        <Button type="button" variant="ghost" size="icon" disabled aria-label="Volgende dag">
          <ChevronRight aria-hidden className="size-6" />
        </Button>
      )}
      <input
        ref={veld}
        type="date"
        tabIndex={-1}
        aria-hidden
        max={max}
        value={datum}
        onChange={async (e) => {
          const dag = e.target.value;
          if (dag && (!max || dag <= max) && (!eerst || (await eerst()))) router.push(url(dag));
        }}
        className="pointer-events-none absolute bottom-0 left-12 h-0 w-0 opacity-0 [color-scheme:dark]"
      />
    </div>
  );
}
