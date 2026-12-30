"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BookX, History, Pencil, Send, Settings2, Trash2 } from "lucide-react";
import { verwijderHandboekActie } from "@/app/(app)/beheer/acties";
import { Bevestiging } from "@/kern/ui/bevestig-knop";
import { Button, buttonVariants } from "@/kern/ui/button";
import { Keuzelijst, Vinkje } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { StatusLabel } from "@/kern/ui/labels";
import { Foutmelding } from "@/kern/ui/merk";
import {
  publiceerActie,
  trekInActie,
  wijzigPaginaInstellingenActie,
} from "../../acties";
import { RijMenu } from "../../../rij-menu";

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
 * Zichtbaar: status, publiceren en wijzigen; de minder gebruikte acties onder de drie puntjes.
 */
export function Beheerbalk(p: Props) {
  const router = useRouter();
  const [paneel, setPaneel] = useState<"publiceren" | "instellingen" | "intrekken" | "verwijderen" | null>(null);
  const [goedgekeurd, setGoedgekeurd] = useState(false);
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
      <div className="flex items-start gap-3">
        <div className="flex min-h-12 min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
          <StatusLabel status={status} />
          <span className="text-sm text-muted-foreground">
            {p.isConcept
              ? p.gepubliceerd
                ? `Je ziet versie ${p.versienummer} (concept). Lezers zien nog de gepubliceerde versie.`
                : `Versie ${p.versienummer} — nog niet gepubliceerd. Lezers zien deze pagina nog niet.`
              : `Versie ${p.versienummer} is gepubliceerd.`}
          </span>
        </div>
        <RijMenu
          naam="deze pagina"
          keuzes={[
            { tekst: "Versies", icoon: History, doe: () => router.push(`/beheer/handboek/pagina/${p.paginaId}/versies`) },
            { tekst: "Instellingen", icoon: Settings2, doe: () => setPaneel("instellingen") },
            ...(p.gepubliceerd ? [{ tekst: "Publicatie intrekken", icoon: BookX, doe: () => setPaneel("intrekken") }] : []),
            ...(p.bereik.algemeen && !p.gearchiveerd ? [{ tekst: "Verwijderen", icoon: Trash2, doe: () => setPaneel("verwijderen") }] : []),
          ]}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {p.isConcept && !p.gearchiveerd && (
          <Button
            // Staat de vraag open, dan is alleen "Ja, publiceren" rood.
            variant={paneel === "publiceren" ? "outline" : "laatste"}
            onClick={() => {
              setGoedgekeurd(false);
              setPaneel("publiceren");
            }}
          >
            <Send aria-hidden /> Publiceren
          </Button>
        )}
        <Link
          href={`/beheer/handboek/pagina/${p.paginaId}/bewerken`}
          className={buttonVariants({ variant: status === "concept" ? "outline" : "default" })}
        >
          <Pencil aria-hidden /> Wijzigen
        </Link>
      </div>

      {paneel === "intrekken" && (
        <Bevestiging
          vraag="Publicatie intrekken? Lezers zien de pagina dan niet meer."
          bevestigLabel="Ja, intrekken"
          bezig={bezig}
          onBevestig={() => voer(() => trekInActie(p.paginaId))}
          onAnnuleer={() => setPaneel(null)}
        />
      )}

      {paneel === "verwijderen" && (
        <Bevestiging
          vraag="Pagina verwijderen? Hij verdwijnt voor iedereen; de versies blijven bewaard."
          bevestigLabel="Ja, verwijderen"
          soort="destructive"
          bezig={bezig}
          onBevestig={() =>
            voer(
              () => verwijderHandboekActie([{ soort: "pagina", id: p.paginaId }]),
              () => router.push("/beheer/handboek"),
            )
          }
          onAnnuleer={() => setPaneel(null)}
        />
      )}

      {paneel === "publiceren" && (
        <Bevestiging
          vraag="Weet je zeker dat je dit wilt publiceren? Het is meteen zichtbaar voor managers."
          bevestigLabel="Ja, publiceren"
          soort="laatste"
          bezig={bezig}
          uit={!goedgekeurd}
          onBevestig={() => voer(() => publiceerActie(p.paginaId, p.versieId, goedgekeurd))}
          onAnnuleer={() => setPaneel(null)}
        >
          <label className="flex min-h-12 items-center gap-3">
            <Vinkje checked={goedgekeurd} onChange={(e) => setGoedgekeurd(e.target.checked)} />
            Ja, deze tekst is goedgekeurd door Os.
          </label>
        </Bevestiging>
      )}

      {paneel === "instellingen" && (
        <form
          className="grid gap-4 rounded-xl bg-background/60 p-4 lg:grid-cols-2"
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
            <Keuzelijst
              id="hoofdstukId"
              autoFocus
              name="hoofdstukId"
              defaultValue={p.hoofdstukId}
            >
              {p.hoofdstukken.map((h) => (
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
              defaultValue={p.vestigingId ?? "algemeen"}
            >
              {p.bereik.algemeen && <option value="algemeen">Algemeen (alle vestigingen)</option>}
              {p.bereik.vestigingen.map((v) => (
                <option key={v.id} value={v.id}>
                  Alleen {v.naam}
                </option>
              ))}
            </Keuzelijst>
          </div>
          <div className="flex gap-2 lg:col-span-2">
            <Button type="submit" bezig={bezig}>
              Bewaren
            </Button>
            <Button variant="ghost" onClick={() => setPaneel(null)}>
              Annuleren
            </Button>
          </div>
        </form>
      )}
      <Foutmelding tekst={fout} />
    </section>
  );
}
