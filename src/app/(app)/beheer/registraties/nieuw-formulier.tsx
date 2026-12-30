"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input, Keuzelijst } from "@/kern/ui/input";
import { Foutmelding } from "@/kern/ui/merk";
import { maakFormulierActie } from "@/app/(app)/registraties/acties";

/** Nieuw registratieformulier (zonder berekening) aanmaken en meteen openen om in te richten. */
export function NieuwFormulier({ bereiken, begin, terug }: { bereiken: { id: string | null; naam: string }[]; /** Vestiging die alvast gekozen is. */ begin?: string; terug: string }) {
  const router = useRouter();
  const [naam, setNaam] = useState("");
  const [bereik, setBereik] = useState(begin ?? bereiken[0]?.id ?? "");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();
  return (
    <form
      className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6"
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
      <h2 className="text-xl font-semibold">Nieuw registratieformulier</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="nieuw-naam" className="mb-2 block">
            Naam
          </label>
          <Input id="nieuw-naam" value={naam} onChange={(e) => setNaam(e.target.value)} maxLength={80} required autoFocus />
        </div>
        <div>
          <label htmlFor="nieuw-bereik" className="mb-2 block">
            Geldt voor
          </label>
          <Keuzelijst
            id="nieuw-bereik"
            value={bereik}
            onChange={(e) => setBereik(e.target.value)}
          >
            {bereiken.map((b) => (
              <option key={b.id ?? "algemeen"} value={b.id ?? ""}>
                {b.naam}
              </option>
            ))}
          </Keuzelijst>
        </div>
      </div>
      <Foutmelding tekst={fout} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" bezig={bezig} disabled={!klaar}>
          Aanmaken
        </Button>
        <Link href={terug} className={buttonVariants({ variant: "ghost" })}>
          Annuleren
        </Link>
      </div>
    </form>
  );
}
