"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";
import { HOOFDSTUK_ICONEN, ICOON_LABELS, type HoofdstukIcoon } from "@/modules/handboek/iconen";
import { maakHoofdstukActie, wijzigHoofdstukActie } from "@/app/(app)/handboek/acties";

type Waarden = { naam: string; omschrijving: string; icoon: HoofdstukIcoon };

/** Nieuw hoofdstuk (zonder id) of bestaand hoofdstuk wijzigen (met id). */
export function HoofdstukFormulier({
  id,
  begin,
  onKlaar,
}: {
  id?: string;
  begin?: Waarden;
  onKlaar?: () => void;
}) {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const sleutel = id ?? "nieuw";

  return (
    <form
      className="grid gap-4 sm:grid-cols-[2fr_1fr]"
      action={(fd) =>
        start(async () => {
          setFout(null);
          const invoer = {
            naam: String(fd.get("naam") ?? ""),
            omschrijving: String(fd.get("omschrijving") ?? ""),
            icoon: String(fd.get("icoon")) as HoofdstukIcoon,
          };
          const res = id
            ? await wijzigHoofdstukActie(id, invoer)
            : await maakHoofdstukActie(invoer);
          if (!res.ok) return setFout(res.fout);
          if (!id)
            (document.getElementById(`hoofdstuk-${sleutel}`) as HTMLFormElement | null)?.reset();
          onKlaar?.();
          router.refresh();
        })
      }
      id={`hoofdstuk-${sleutel}`}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={`naam-${sleutel}`}>Naam</Label>
        <Input
          id={`naam-${sleutel}`}
          name="naam"
          required
          maxLength={80}
          defaultValue={begin?.naam}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`icoon-${sleutel}`}>Icoon</Label>
        <select
          id={`icoon-${sleutel}`}
          name="icoon"
          defaultValue={begin?.icoon ?? "boek"}
          className="h-12 rounded-lg border border-input bg-input/30 px-3 text-base"
        >
          {HOOFDSTUK_ICONEN.map((i) => (
            <option key={i} value={i}>
              {ICOON_LABELS[i]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <Label htmlFor={`omschrijving-${sleutel}`}>Korte omschrijving (optioneel)</Label>
        <Input
          id={`omschrijving-${sleutel}`}
          name="omschrijving"
          maxLength={200}
          defaultValue={begin?.omschrijving}
        />
      </div>
      <div className="sm:col-span-2">
        <Foutmelding tekst={fout} />
        <Button type="submit" disabled={bezig} className="mt-2">
          {bezig ? "Bezig…" : id ? "Opslaan" : "Hoofdstuk toevoegen"}
        </Button>
      </div>
    </form>
  );
}
