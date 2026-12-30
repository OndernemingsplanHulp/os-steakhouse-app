"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { Input, Keuzelijst, Tekstvak } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";
import { cn } from "@/kern/ui/utils";
import { HOOFDSTUK_ICONEN, ICOON_LABELS, type HoofdstukIcoon } from "@/modules/handboek/iconen";
import { maakHoofdstukActie, wijzigHoofdstukActie } from "./acties";

export type HoofdstukWaarden = { naam: string; omschrijving: string; icoon: HoofdstukIcoon };

/** Nieuw hoofdstuk (zonder id: een eigen blok boven de lijst) of bestaand hoofdstuk wijzigen (met id). */
export function HoofdstukFormulier({
  id,
  begin,
  onKlaar = () => {},
}: {
  id?: string;
  begin?: HoofdstukWaarden;
  /** Na bewaren en bij annuleren. */
  onKlaar?: () => void;
}) {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const sleutel = id ?? "nieuw";
  const sluit = () => {
    onKlaar();
    if (!id) router.push("/beheer/handboek");
  };

  return (
    <form
      aria-label={id ? undefined : "Nieuw hoofdstuk"}
      className={cn("grid gap-4 lg:grid-cols-[2fr_1fr]", !id && "rounded-2xl bg-card p-4 sm:p-6")}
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
          sluit();
          router.refresh();
        })
      }
    >
      {!id && <h2 className="text-xl font-semibold lg:col-span-2">Nieuw hoofdstuk</h2>}
      <div className="flex flex-col gap-2">
        <Label htmlFor={`naam-${sleutel}`}>Naam</Label>
        <Input
          id={`naam-${sleutel}`}
          name="naam"
          required
          autoFocus
          maxLength={80}
          defaultValue={begin?.naam}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`icoon-${sleutel}`}>Icoon</Label>
        <Keuzelijst
          id={`icoon-${sleutel}`}
          name="icoon"
          defaultValue={begin?.icoon ?? "boek"}
        >
          {HOOFDSTUK_ICONEN.map((i) => (
            <option key={i} value={i}>
              {ICOON_LABELS[i]}
            </option>
          ))}
        </Keuzelijst>
      </div>
      <div className="flex flex-col gap-2 lg:col-span-2">
        <Label htmlFor={`omschrijving-${sleutel}`}>Inleiding (optioneel)</Label>
        <Tekstvak
          id={`omschrijving-${sleutel}`}
          name="omschrijving"
          rows={5}
          maxLength={1000}
          aria-describedby={`uitleg-${sleutel}`}
          defaultValue={begin?.omschrijving}
        />
        <p id={`uitleg-${sleutel}`} className="text-sm text-muted-foreground">
          Staat boven aan dit hoofdstuk in het handboek. Houd het kort: drie tot vijf zinnen. Een wijziging is
          meteen zichtbaar voor lezers.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:col-span-2">
        <Foutmelding tekst={fout} />
        <Button type="submit" bezig={bezig}>
          {id ? "Bewaren" : "Aanmaken"}
        </Button>
        <Button type="button" variant="ghost" onClick={sluit}>
          Annuleren
        </Button>
      </div>
    </form>
  );
}
