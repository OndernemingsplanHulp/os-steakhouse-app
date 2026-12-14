"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { publiceerImportActie } from "@/app/(app)/handboek/acties";

/** "Publiceer de import": alle geïmporteerde, niet-lege concepten in één keer (besluit 2026-12-07). */
export function PubliceerImport({ aantal }: { aantal: number }) {
  const router = useRouter();
  const [bezig, start] = useTransition();
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-messing/50 bg-card p-5"
      aria-label="Import publiceren"
      action={(fd) =>
        start(async () => {
          setMelding(null);
          const res = await publiceerImportActie(fd.get("goedgekeurd") === "ja");
          if (!res.ok) setMelding({ ok: false, tekst: res.fout });
          else {
            setMelding({ ok: true, tekst: `${res.data} pagina's gepubliceerd.` });
            router.refresh();
          }
        })
      }
    >
      <h2 className="text-lg font-semibold">
        {aantal === 1 ? "1 geïmporteerde pagina wacht" : `${aantal} geïmporteerde pagina's wachten`}{" "}
        op publicatie
      </h2>
      <p className="text-muted-foreground">
        Lege pagina&apos;s en pagina&apos;s die na de import in de app zijn gewijzigd worden niet
        meegenomen. Controleer de concepten in het handboek voordat je publiceert.
      </p>
      <label className="flex min-h-12 items-center gap-3">
        <input
          type="checkbox"
          name="goedgekeurd"
          value="ja"
          required
          className="size-6 accent-[var(--messing)]"
        />
        Ja, deze teksten zijn goedgekeurd door Os en mogen zichtbaar worden voor de vestigingen.
      </label>
      <div>
        <Button type="submit" disabled={bezig}>
          {bezig ? "Bezig…" : "Publiceer de import"}
        </Button>
      </div>
      {melding && (
        <p
          role={melding.ok ? "status" : "alert"}
          className={melding.ok ? "text-succes" : "text-destructive"}
        >
          {melding.tekst}
        </p>
      )}
    </form>
  );
}
