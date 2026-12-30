"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button } from "@/kern/ui/button";
import type { Uitkomst } from "./acties";

/** Knop die een (gebonden) server action uitvoert, het scherm ververst en fouten toont. */
export function ActieKnop({
  actie,
  children,
  label,
  variant = "outline",
  size = "default",
  bevestigVraag,
  bevestigLabel = "Ja",
}: {
  actie: () => Promise<Uitkomst<unknown>>;
  children: ReactNode;
  label?: string;
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary";
  size?: "default" | "icon";
  bevestigVraag?: string;
  bevestigLabel?: string;
}) {
  const router = useRouter();
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState<string | null>(null);

  const voerUit = () => {
    setFout(null);
    start(async () => {
      const res = await actie();
      if (!res.ok) setFout(res.fout);
      else router.refresh();
    });
  };

  return (
    <span className="inline-flex flex-col gap-1">
      {bevestigVraag ? (
        <BevestigKnop
          vraag={bevestigVraag}
          bevestigLabel={bevestigLabel}
          onBevestig={voerUit}
          variant={variant}
          size={size}
          label={label}
          disabled={bezig}
        >
          {children}
        </BevestigKnop>
      ) : (
        <Button
          type="button"
          variant={variant}
          size={size}
          aria-label={label}
          title={label}
          disabled={bezig}
          onClick={voerUit}
        >
          {children}
        </Button>
      )}
      {fout && (
        <span role="alert" className="max-w-64 text-sm text-destructive">
          {fout}
        </span>
      )}
    </span>
  );
}
