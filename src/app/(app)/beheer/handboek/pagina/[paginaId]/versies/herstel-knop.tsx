"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Foutmelding } from "@/kern/ui/merk";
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
    <div className="inline-flex flex-col gap-2">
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
        {bezig ? (
          "Bezig…"
        ) : (
          <>
            <RotateCcw aria-hidden /> Terugzetten
          </>
        )}
      </BevestigKnop>
      <Foutmelding tekst={fout} />
    </div>
  );
}
