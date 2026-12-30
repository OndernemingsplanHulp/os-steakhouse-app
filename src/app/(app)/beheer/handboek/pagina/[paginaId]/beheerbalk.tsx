"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EyeOff, History, Pencil, Send, Settings2, Trash2 } from "lucide-react";
import { verwijderHandboekActie } from "@/app/(app)/beheer/acties";
import { BevestigKnop } from "@/kern/ui/bevestig-knop";
import { Button, buttonVariants } from "@/kern/ui/button";
import { Label } from "@/kern/ui/label";
import { StatusLabel } from "@/kern/ui/labels";
import { Foutmelding } from "@/kern/ui/merk";
import {
  publiceerActie,
  trekInActie,
  wijzigPaginaInstellingenActie,
} from "../../acties";

type Props = {
  paginaId: string;
  versieId: string;
  versienummer: number;
  isConcept: boolean;
  gepubliceerd: boolean;
  gearchiveerd: boolean;
  hoofdstukId: string;
  vestigingId: string | null;
  hoofdstukken: { id: string; naam: string }[];
  /** Te kiezen bereik: algemeen alleen voor de beheerder; vestigingen waarvoor je mag wijzigen. */
  bereik: { algemeen: boolean; vestigingen: { id: string; naam: string }[] };
};

/**
 * Beheerbalk boven een handboekpagina (wie de pagina mag wijzigen; acties worden server-side opnieuw gecontroleerd).
 * Status, wijzigen, versies, publiceren en de minder gebruikte acties.
 */
export function Beheerbalk(p: Props) {
  const router = useRouter();
  const [paneel, setPaneel] = useState<"publiceren" | "instellingen" | null>(null);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();

  const voer = (fn: () => Promise<{ ok: boolean; fout?: string }>, daarna?: () => void) =>
    start(async () => {
      setFout(null);
      const res = await fn();
      if (!res.ok) return setFout(res.fout ?? "Er ging iets mis.");
      setPaneel(null);
      daarna?.();
      router.refresh();
    });

  const status = p.gearchiveerd ? "gearchiveerd" : p.isConcept ? "concept" : "gepubliceerd";

  return (
    <section
      aria-label="Beheer van deze pagina"
      className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <StatusLabel status={status} />
        <span className="text-sm text-muted-foreground">
          {p.isConcept
            ? p.gepubliceerd
              ? `Je ziet versie ${p.versienummer} (concept). Lezers zien nog de gepubliceerde versie.`
              : `Versie ${p.versienummer} — nog niet gepubliceerd. Lezers zien deze pagina nog niet.`
            : `Versie ${p.versienummer} is gepubliceerd.`}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {p.isConcept && !p.gearchiveerd && (
          <Button onClick={() => setPaneel(paneel === "publiceren" ? null : "publiceren")}>
            <Send aria-hidden /> Publiceren
          </Button>
        )}
        <Link href={`/beheer/handboek/pagina/${p.paginaId}/bewerken`} className={buttonVariants({ variant: "outline" })}>
          <Pencil aria-hidden /> Wijzig
        </Link>
        <Link href={`/beheer/handboek/pagina/${p.paginaId}/versies`} className={buttonVariants({ variant: "ghost" })}>
          <History aria-hidden /> Versies
        </Link>
        <Button
          variant="ghost"
          onClick={() => setPaneel(paneel === "instellingen" ? null : "instellingen")}
        >
          <Settings2 aria-hidden /> Instellingen
        </Button>
        {p.gepubliceerd && (
          <BevestigKnop
            variant="ghost"
            disabled={bezig}
            vraag="Publicatie intrekken? Lezers zien de pagina dan niet meer."
            bevestigLabel="Ja, intrekken"
            onBevestig={() => voer(() => trekInActie(p.paginaId))}
          >
            <EyeOff aria-hidden /> Intrekken
          </BevestigKnop>
        )}
        {p.bereik.algemeen && !p.gearchiveerd && (
          <BevestigKnop
            variant="ghost"
            disabled={bezig}
            vraag="Pagina verwijderen? Hij verdwijnt voor iedereen; de versies blijven bewaard."
            bevestigLabel="Ja, verwijderen"
            onBevestig={() =>
              voer(
                () => verwijderHandboekActie([{ soort: "pagina", id: p.paginaId }]),
                () => router.push("/beheer/handboek"),
              )
            }
          >
            <Trash2 aria-hidden /> Verwijderen
          </BevestigKnop>
        )}
      </div>

      {paneel === "publiceren" && (
        <form
          className="flex flex-col gap-3 rounded-xl border border-messing/50 p-4"
          action={(fd) =>
            voer(() => publiceerActie(p.paginaId, p.versieId, fd.get("goedgekeurd") === "ja"))
          }
        >
          <p className="font-medium">Is deze tekst goedgekeurd door Os?</p>
          <label className="flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              name="goedgekeurd"
              value="ja"
              required
              className="size-6 accent-[var(--messing)]"
            />
            Ja, deze tekst is goedgekeurd en mag zichtbaar worden voor de vestigingen.
          </label>
          <div>
            <Button type="submit" disabled={bezig}>
              {bezig ? "Bezig…" : `Versie ${p.versienummer} publiceren`}
            </Button>
          </div>
        </form>
      )}

      {paneel === "instellingen" && (
        <form
          className="grid gap-4 rounded-xl bg-background/60 p-4 sm:grid-cols-2"
          action={(fd) =>
            voer(() =>
              wijzigPaginaInstellingenActie(p.paginaId, {
                hoofdstukId: String(fd.get("hoofdstukId")),
                vestigingId: fd.get("bereik") === "algemeen" ? null : String(fd.get("bereik")),
              }),
            )
          }
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="hoofdstukId">Hoofdstuk</Label>
            <select
              id="hoofdstukId"
              name="hoofdstukId"
              defaultValue={p.hoofdstukId}
              className="h-12 rounded-xl border border-input bg-input/30 px-3 text-base"
            >
              {p.hoofdstukken.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.naam}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="bereik">Geldt voor</Label>
            <select
              id="bereik"
              name="bereik"
              defaultValue={p.vestigingId ?? "algemeen"}
              className="h-12 rounded-xl border border-input bg-input/30 px-3 text-base"
            >
              {p.bereik.algemeen && <option value="algemeen">Algemeen (alle vestigingen)</option>}
              {p.bereik.vestigingen.map((v) => (
                <option key={v.id} value={v.id}>
                  Alleen {v.naam}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={bezig}>
              Opslaan
            </Button>
          </div>
        </form>
      )}
      <Foutmelding tekst={fout} />
    </section>
  );
}
