"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input, Keuzelijst } from "@/kern/ui/input";
import { Foutmelding } from "@/kern/ui/merk";
import { AFDELING_NAAM, AFDELINGEN, LIJSTTYPES, MOMENT_NAAM, MOMENTEN, TYPE_NAAM } from "@/modules/registraties/taken";
import { maakLijstActie } from "@/app/(app)/taken/acties";

/** Nieuwe lijst voor een vestiging aanmaken en meteen openen in de weeklijst-editor. */
export function NieuweLijst({ vestigingen, begin, terug }: { vestigingen: { id: string; naam: string }[]; /** Vestiging die alvast gekozen is. */ begin?: string; terug: string }) {
  const router = useRouter();
  const [v, setV] = useState({ naam: "", vestigingId: begin ?? vestigingen[0]?.id ?? "", type: "checklist", afdeling: "foh", moment: "opening" });
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();
  const zet = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  return (
    <form
      className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setFout(null);
          const r = await maakLijstActie(v);
          if (!r.ok) return setFout(r.fout);
          router.push(`/beheer/taken/${r.data.id}`);
        });
      }}
    >
      <h2 className="text-xl font-semibold">Nieuwe takenlijst</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <label htmlFor="nl-naam" className="mb-2 block">Naam</label>
          <Input id="nl-naam" value={v.naam} onChange={zet("naam")} maxLength={80} required autoFocus />
        </div>
        <div>
          <label htmlFor="nl-vestiging" className="mb-2 block">Vestiging</label>
          <Keuzelijst id="nl-vestiging" value={v.vestigingId} onChange={zet("vestigingId")}>
            {vestigingen.map((x) => <option key={x.id} value={x.id}>{x.naam}</option>)}
          </Keuzelijst>
        </div>
        <div>
          <label htmlFor="nl-type" className="mb-2 block">Soort takenlijst</label>
          <Keuzelijst id="nl-type" value={v.type} onChange={zet("type")}>
            {LIJSTTYPES.map((x) => <option key={x} value={x}>{TYPE_NAAM[x]}</option>)}
          </Keuzelijst>
        </div>
        <div>
          <label htmlFor="nl-afdeling" className="mb-2 block">Afdeling</label>
          <Keuzelijst id="nl-afdeling" value={v.afdeling} onChange={zet("afdeling")}>
            {AFDELINGEN.map((x) => <option key={x} value={x}>{AFDELING_NAAM[x]}</option>)}
          </Keuzelijst>
        </div>
        <div>
          <label htmlFor="nl-moment" className="mb-2 block">Moment</label>
          <Keuzelijst id="nl-moment" value={v.moment} onChange={zet("moment")}>
            {MOMENTEN.map((x) => <option key={x} value={x}>{MOMENT_NAAM[x]}</option>)}
          </Keuzelijst>
        </div>
      </div>
      <Foutmelding tekst={fout} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" bezig={bezig} disabled={!klaar}>Aanmaken</Button>
        <Link href={terug} className={buttonVariants({ variant: "ghost" })}>Annuleren</Link>
      </div>
    </form>
  );
}
