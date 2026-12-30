"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input, Keuzelijst } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";
import { maakPaginaActie } from "./acties";

/** Blok boven de lijst; na het aanmaken opent de pagina om te schrijven. De service controleert de rechten. */
export function NieuwePagina({
  hoofdstukken,
  gekozen,
  bereik,
}: {
  hoofdstukken: { id: string; naam: string }[];
  /** Hoofdstuk dat alvast gekozen is. */
  gekozen?: string;
  /** Algemeen alleen voor de beheerder; vestigingen waarvoor je pagina's mag maken. */
  bereik: { algemeen: boolean; vestigingen: { id: string; naam: string }[] };
}) {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const klaar = useGehydrateerd();

  return (
    <form
      className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6"
      action={(fd) =>
        start(async () => {
          setFout(null);
          const bereik = String(fd.get("bereik") ?? "");
          const res = await maakPaginaActie({
            hoofdstukId: String(fd.get("hoofdstukId") ?? ""),
            vestigingId: bereik === "algemeen" ? null : bereik,
            titel: String(fd.get("titel") ?? ""),
          });
          if (!res.ok) return setFout(res.fout);
          router.push(`/beheer/handboek/pagina/${res.data.id}/bewerken`);
        })
      }
    >
      <h2 className="text-xl font-semibold">Nieuwe pagina</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-2 lg:col-span-2">
          <Label htmlFor="titel">Titel</Label>
          <Input id="titel" name="titel" autoFocus required maxLength={150} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor="hoofdstukId">Hoofdstuk</Label>
          <Keuzelijst
            id="hoofdstukId"
            name="hoofdstukId"
            defaultValue={gekozen}
          >
            {hoofdstukken.map((h) => (
              <option key={h.id} value={h.id}>
                {h.naam}
              </option>
            ))}
          </Keuzelijst>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="bereik">Geldt voor</Label>
          <Keuzelijst
            id="bereik"
            name="bereik"
            defaultValue={bereik.algemeen ? "algemeen" : bereik.vestigingen[0]?.id}
          >
            {bereik.algemeen && <option value="algemeen">Algemeen (alle vestigingen)</option>}
            {bereik.vestigingen.map((v) => (
              <option key={v.id} value={v.id}>
                Alleen {v.naam}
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
        <Link href="/beheer/handboek" className={buttonVariants({ variant: "ghost" })}>
          Annuleren
        </Link>
      </div>
    </form>
  );
}
