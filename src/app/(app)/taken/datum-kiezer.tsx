"use client";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { CalendarDays } from "lucide-react";

/**
 * De datum als knop: tik erop en de kalender van het apparaat opent (iPad: draaiwiel/kalender,
 * desktop: maandkalender). Zo spring je in twee tikken naar bijv. vorige week vrijdag.
 */
export function DatumKiezer({ datum, label, onder, url }: { datum: string; label: string; onder: string; url: string }) {
  const router = useRouter();
  const veld = useRef<HTMLInputElement>(null);
  const open = () => {
    try {
      veld.current?.showPicker();
    } catch {
      veld.current?.focus();
    }
  };
  return (
    <div className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={open}
        aria-label={`${label}. Andere datum kiezen`}
        className="flex min-h-12 w-full min-w-0 items-center gap-2.5 rounded-xl px-2 text-left hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <CalendarDays aria-hidden className="size-6 shrink-0 text-messing" strokeWidth={1.75} />
        <span className="min-w-0">
          <span className="block truncate text-[22px] leading-tight font-bold">{label}</span>
          <span className="block truncate text-sm text-muted-foreground">{onder}</span>
        </span>
      </button>
      <input
        ref={veld}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={datum}
        onChange={(e) => e.target.value && router.push(url.replace("__DATUM__", e.target.value))}
        className="pointer-events-none absolute bottom-0 left-2 h-0 w-0 opacity-0 [color-scheme:dark]"
      />
    </div>
  );
}
