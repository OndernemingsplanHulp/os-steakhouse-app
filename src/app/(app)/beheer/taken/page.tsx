import Link from "next/link";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { cn } from "@/kern/ui/utils";
import { AFDELING_NAAM, AFDELINGEN, DAGEN, MOMENT_NAAM, TYPE_NAAM } from "@/modules/registraties/taken";
import { beheerbareLijsten } from "@/modules/registraties/taken-service";
import { BeheerLijst, type BeheerGroep } from "../beheer-lijst";
import { Werkbalk } from "../../werkbalk";
import { NieuweLijst } from "./nieuwe-lijst";

/** Beheer van Taken & checklists: beheerder alle vestigingen, manager alleen de eigen. */
export default async function TakenBeheer({ searchParams }: PageProps<"/beheer/taken">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging, toon: gevraagd } = await searchParams;
  const toon = typeof gevraagd === "string" ? gevraagd : undefined;
  const data = await beheerbareLijsten(gebruiker.id);
  if (data.vestigingen.length === 0) {
    return (
      <>
        <Werkbalk terug="/beheer" titel="Beheer taken & checklists" />
        <NietGevonden />
      </>
    );
  }
  // Beheerder: per vestiging (tabblad); manager ziet alleen de eigen vestiging(en).
  const keuze = data.vestigingen.find((v) => v.code.toLowerCase() === vestiging) ?? data.vestigingen[0]!;
  const hier = data.regels.filter((r) => r.vestigingId === keuze.id);
  const groepen: BeheerGroep[] = AFDELINGEN.map((a) => ({
    titel: AFDELING_NAAM[a],
    rijen: hier
      .filter((r) => r.afdeling === a)
      .map((r) => ({
        id: r.id,
        soort: "lijst" as const,
        naam: r.naam,
        sub: `${r.type ? TYPE_NAAM[r.type] : ""}${r.moment ? ` · ${MOMENT_NAAM[r.moment]}` : ""} · versie ${r.versienummer}`,
        gearchiveerd: r.gearchiveerd,
        waarschuwing: !r.gearchiveerd && r.meldingOp.length ? `Normen ontbreken op ${r.meldingOp.map((d) => DAGEN[d]).join(", ")}` : undefined,
        href: `/beheer/taken/${r.id}`,
        verborgen: r.verborgen,
        afvinken: r.gearchiveerd ? undefined : r.afvinken,
        magVerbergen: !r.gearchiveerd,
      })),
  }));
  return (
    <>
      <Werkbalk terug="/beheer" titel="Beheer taken & checklists" />
      <Inhoudsvlak smal>
        <Paginakop
          titel="Taken & checklists"
          onder={
            <p className="text-muted-foreground">
              Verbergen en afvinken gelden meteen. Regels en normen pas je aan via de pijl; die gelden na Publiceren voor nieuwe lijsten.
            </p>
          }
        />
        {data.vestigingen.length > 1 && (
          <nav aria-label="Vestiging" className="flex gap-1 self-start rounded-2xl bg-card p-1">
            {data.vestigingen.map((v) => (
              <Link
                key={v.id}
                href={`/beheer/taken?vestiging=${v.code.toLowerCase()}`}
                aria-current={v.id === keuze.id ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-xl px-4 text-[15px] text-muted-foreground",
                  v.id === keuze.id && "bg-secondary font-semibold text-foreground shadow-[inset_0_-2px_0_var(--messing)]",
                )}
              >
                {v.naam}
              </Link>
            ))}
          </nav>
        )}
        <BeheerLijst key={`${keuze.id}:${toon}`} toon={toon} groepen={groepen} volgorde leeg="Er zijn nog geen lijsten voor deze vestiging." />
        {/* De vestiging die je bekijkt staat voorgekozen. */}
        <NieuweLijst key={keuze.id} vestigingen={[keuze, ...data.vestigingen.filter((v) => v.id !== keuze.id)]} />
      </Inhoudsvlak>
    </>
  );
}
