"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cn } from "@/kern/ui/utils";
import { zetAfvinkenActie } from "../beheer/acties";

/** Schakelaar "Afvinken" voor beheerder/manager (SPEC §13.28); geldt meteen. */
export function AfvinkSchakelaar({ lijstId, aan }: { lijstId: string; aan: boolean }) {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={aan}
        disabled={bezig}
        onClick={() =>
          start(async () => {
            const u = await zetAfvinkenActie([lijstId], !aan);
            setFout(u.ok ? null : u.fout);
            router.refresh();
          })
        }
        className={cn("flex min-h-12 items-center gap-2.5 text-sm", aan ? "text-foreground" : "text-muted-foreground")}
      >
        <span className={cn("relative h-6 w-10 rounded-full border border-border bg-secondary transition-colors", aan && "border-messing bg-messing")}>
          <span className={cn("absolute top-0.5 left-0.5 size-[18px] rounded-full bg-muted-foreground transition-transform", aan && "translate-x-4 bg-background")} />
        </span>
        Afvinken
      </button>
      {fout && (
        <span role="alert" className="text-sm text-destructive">
          {fout}
        </span>
      )}
    </span>
  );
}
