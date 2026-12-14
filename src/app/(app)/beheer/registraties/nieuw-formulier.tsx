"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input } from "@/kern/ui/input";
import { maakFormulierActie } from "@/app/(app)/registraties/acties";

/** Nieuw registratieformulier (zonder berekening) aanmaken en meteen openen om in te richten. */
export function NieuwFormulier({ bereiken }: { bereiken: { id: string | null; naam: string }[] }) {
  const router = useRouter();
  const [naam, setNaam] = useState("");
  const [bereik, setBereik] = useState(bereiken[0]?.id ?? "");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setFout(null);
          const r = await maakFormulierActie({ naam, vestigingId: bereik === "" ? null : bereik });
          if (!r.ok) return setFout(r.fout);
          router.push(`/beheer/registraties/${r.data.id}`);
        });
      }}
    >
      <h2 className="text-[17px] font-semibold">Nieuw formulier</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="nieuw-naam" className="mb-1.5 block">
            Naam
          </label>
          <Input id="nieuw-naam" value={naam} onChange={(e) => setNaam(e.target.value)} maxLength={80} required />
        </div>
        <div>
          <label htmlFor="nieuw-bereik" className="mb-1.5 block">
            Geldt voor
          </label>
          <select
            id="nieuw-bereik"
            value={bereik}
            onChange={(e) => setBereik(e.target.value)}
            className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base"
          >
            {bereiken.map((b) => (
              <option key={b.id ?? "algemeen"} value={b.id ?? ""}>
                {b.naam}
              </option>
            ))}
          </select>
        </div>
      </div>
      {fout && (
        <p role="alert" className="text-destructive">
          {fout}
        </p>
      )}
      <Button type="submit" disabled={bezig || !klaar} className="self-start">
        Aanmaken en inrichten
      </Button>
    </form>
  );
}
