"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input } from "@/kern/ui/input";
import { AFDELING_NAAM, AFDELINGEN, LIJSTTYPES, MOMENT_NAAM, MOMENTEN, TYPE_NAAM } from "@/modules/registraties/taken";
import { maakLijstActie } from "@/app/(app)/taken/acties";

const kies = "h-12 w-full rounded-lg border border-input bg-background px-3 text-base";

/** Nieuwe lijst voor een vestiging aanmaken en meteen openen in de weeklijst-editor. */
export function NieuweLijst({ vestigingen }: { vestigingen: { id: string; naam: string }[] }) {
  const router = useRouter();
  const [v, setV] = useState({ naam: "", vestigingId: vestigingen[0]?.id ?? "", type: "checklist", afdeling: "foh", moment: "opening" });
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();
  const zet = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl bg-card p-5"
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
      <h2 className="text-[17px] font-semibold">Nieuwe lijst</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="nl-naam" className="mb-1.5 block">Naam</label>
          <Input id="nl-naam" value={v.naam} onChange={zet("naam")} maxLength={80} required />
        </div>
        <div>
          <label htmlFor="nl-vestiging" className="mb-1.5 block">Vestiging</label>
          <select id="nl-vestiging" value={v.vestigingId} onChange={zet("vestigingId")} className={kies}>
            {vestigingen.map((x) => <option key={x.id} value={x.id}>{x.naam}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="nl-type" className="mb-1.5 block">Soort lijst</label>
          <select id="nl-type" value={v.type} onChange={zet("type")} className={kies}>
            {LIJSTTYPES.map((x) => <option key={x} value={x}>{TYPE_NAAM[x]}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="nl-afdeling" className="mb-1.5 block">Afdeling</label>
            <select id="nl-afdeling" value={v.afdeling} onChange={zet("afdeling")} className={kies}>
              {AFDELINGEN.map((x) => <option key={x} value={x}>{AFDELING_NAAM[x]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="nl-moment" className="mb-1.5 block">Moment</label>
            <select id="nl-moment" value={v.moment} onChange={zet("moment")} className={kies}>
              {MOMENTEN.map((x) => <option key={x} value={x}>{MOMENT_NAAM[x]}</option>)}
            </select>
          </div>
        </div>
      </div>
      {fout && <p role="alert" className="text-destructive">{fout}</p>}
      <Button type="submit" disabled={bezig || !klaar} className="self-start">Lijst aanmaken</Button>
    </form>
  );
}
