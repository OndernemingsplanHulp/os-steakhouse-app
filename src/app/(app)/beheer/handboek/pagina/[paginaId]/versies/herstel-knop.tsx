"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { herstelActie } from "../../../acties";

/** Herstellen = nieuwe conceptversie met deze inhoud; daarna publiceren op de pagina. */
export function HerstelKnop({
  paginaId,
  versieId,
  versienummer,
}: {
  paginaId: string;
  versieId: string;
  versienummer: number;
}) {
  const router = useRouter();
  const [bezig, start] = useTransition();
  const [fout, setFout] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <BevestigKnop
        vraag={`Versie ${versienummer} terugzetten als nieuw concept?`}
        bevestigLabel="Ja, terugzetten"
        disabled={bezig}
        onBevestig={() =>
          start(async () => {
            const res = await herstelActie(paginaId, versieId);
            if (!res.ok) return setFout(res.fout);
            router.push(`/beheer/handboek/pagina/${paginaId}`);
            router.refresh();
          })
        }
      >
        <RotateCcw aria-hidden /> Terugzetten
      </BevestigKnop>
      {fout && (
        <span role="alert" className="text-sm text-destructive">
          {fout}
        </span>
      )}
    </span>
  );
}
