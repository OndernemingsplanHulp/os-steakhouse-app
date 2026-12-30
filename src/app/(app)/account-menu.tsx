"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { authClient } from "@/kern/auth/client";

function initialen(naam: string) {
  const delen = naam.split(/\s+/).filter(Boolean);
  return (
    ((delen[0]?.[0] ?? "") + (delen.length > 1 ? (delen.at(-1)?.[0] ?? "") : "")).toUpperCase() ||
    "?"
  );
}

/** Rondje met initialen rechtsboven; opent een klein menu met naam en uitloggen. */
export function AccountMenu({ naam }: { naam: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const vak = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const klik = (e: PointerEvent) => {
      if (!vak.current?.contains(e.target as Node)) setOpen(false);
    };
    const toets = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", klik);
    document.addEventListener("keydown", toets);
    return () => {
      document.removeEventListener("pointerdown", klik);
      document.removeEventListener("keydown", toets);
    };
  }, [open]);

  return (
    <div ref={vak} className="relative">
      <button
        type="button"
        aria-label="Account"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="grid size-12 place-items-center rounded-xl outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <span className="grid size-10 place-items-center rounded-full bg-secondary text-base text-muted-foreground sm:size-11">
          {initialen(naam)}
        </span>
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute top-14 right-0 z-50 w-64 rounded-2xl border border-border bg-popover p-2 shadow-xl shadow-black/40"
        >
          <p className="truncate px-3 py-2 text-sm text-muted-foreground">{naam}</p>
          <button
            type="button"
            onClick={async () => {
              await authClient.signOut();
              router.replace("/inloggen");
              router.refresh();
            }}
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            <LogOut aria-hidden className="size-5 text-messing" strokeWidth={1.75} />
            Uitloggen
          </button>
        </div>
      )}
    </div>
  );
}
