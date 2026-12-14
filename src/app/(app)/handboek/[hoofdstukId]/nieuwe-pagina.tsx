"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";
import { maakPaginaActie } from "../acties";

export function NieuwePagina({
  hoofdstukId,
  bereik,
}: {
  hoofdstukId: string;
  /** Algemeen alleen voor de beheerder; vestigingen waarvoor je pagina's mag maken. */
  bereik: { algemeen: boolean; vestigingen: { id: string; naam: string }[] };
}) {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
      action={(fd) =>
        start(async () => {
          setFout(null);
          const bereik = String(fd.get("bereik") ?? "");
          const res = await maakPaginaActie({
            hoofdstukId,
            vestigingId: bereik === "algemeen" ? null : bereik,
            titel: String(fd.get("titel") ?? ""),
          });
          if (!res.ok) return setFout(res.fout);
          router.push(`/handboek/pagina/${res.data.id}/bewerken`);
        })
      }
    >
      <h2 className="text-lg font-semibold">Nieuwe pagina</h2>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-2">
          <Label htmlFor="titel">Titel</Label>
          <Input id="titel" name="titel" required maxLength={150} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="bereik">Geldt voor</Label>
          <select
            id="bereik"
            name="bereik"
            defaultValue={bereik.algemeen ? "algemeen" : bereik.vestigingen[0]?.id}
            className="h-12 rounded-lg border border-input bg-input/30 px-3 text-base"
          >
            {bereik.algemeen && <option value="algemeen">Algemeen (alle vestigingen)</option>}
            {bereik.vestigingen.map((v) => (
              <option key={v.id} value={v.id}>
                Alleen {v.naam}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Foutmelding tekst={fout} />
      <div>
        <Button type="submit" disabled={bezig}>
          {bezig ? "Bezig…" : "Aanmaken en bewerken"}
        </Button>
      </div>
    </form>
  );
}
