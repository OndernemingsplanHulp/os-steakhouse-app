"use client";
import { useActionState } from "react";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";
import { maakProefItemActie, type ActieResultaat } from "./acties";

export function NieuwItem({ vestigingen }: { vestigingen: { id: string; naam: string }[] }) {
  const [staat, actie, bezig] = useActionState<ActieResultaat, FormData>(maakProefItemActie, { fout: null });
  return (
    <form action={actie} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <h2 className="text-lg font-semibold">Nieuw proefitem</h2>
      <div className="flex flex-col gap-2">
        <Label htmlFor="vestigingId">Vestiging</Label>
        <select
          id="vestigingId"
          name="vestigingId"
          required
          className="h-12 rounded-lg border border-input bg-background px-3 text-base"
        >
          {vestigingen.map((v) => (
            <option key={v.id} value={v.id}>
              {v.naam}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="titel">Titel</Label>
        <Input id="titel" name="titel" required maxLength={200} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="bestand">Bijlage (optioneel: pdf, png, jpg, webp; max. 20 MB)</Label>
        <Input id="bestand" name="bestand" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" />
      </div>
      <Foutmelding tekst={staat.fout} />
      <Button type="submit" disabled={bezig}>
        {bezig ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}
