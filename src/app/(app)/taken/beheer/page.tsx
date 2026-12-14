import Link from "next/link";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { cn } from "@/kern/ui/utils";
import { AFDELING_NAAM, AFDELINGEN, DAGEN, MOMENT_NAAM, TYPE_NAAM } from "@/modules/registraties/taken";
import { beheerbareLijsten } from "@/modules/registraties/taken-service";
import { BeheerLijst, type BeheerGroep } from "../../beheer/beheer-lijst";
import { Werkbalk } from "../../werkbalk";
import { NieuweLijst } from "./nieuwe-lijst";

/** Beheer van Taken & checklists: beheerder alle vestigingen, manager alleen de eigen. */
export default async function TakenBeheer({ searchParams }: PageProps<"/taken/beheer">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging } = await searchParams;
  const terug = typeof vestiging === "string" && /^[a-z]{2,10}$/.test(vestiging) ? `/taken/${vestiging}` : "/taken";
  const data = await beheerbareLijsten(gebruiker.id);
  if (data.vestigingen.length === 0) {
    return (
      <>
        <Werkbalk terug="/" titel="Beheer taken & checklists" />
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
        label: r.gearchiveerd ? "Gearchiveerd" : undefined,
        waarschuwing: r.meldingOp.length ? `Normen ontbreken op ${r.meldingOp.map((d) => DAGEN[d]).join(", ")}` : undefined,
        href: `/taken/beheer/${r.id}`,
        verborgen: r.verborgen,
        afvinken: r.afvinken,
        magVerbergen: true,
      })),
  }));
  return (
    <>
      <Werkbalk terug={terug} titel="Beheer taken & checklists" />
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
                href={`/taken/beheer?vestiging=${v.code.toLowerCase()}`}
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
        <BeheerLijst key={keuze.id} groepen={groepen} leeg="Er zijn nog geen lijsten voor deze vestiging." />
        <NieuweLijst vestigingen={data.vestigingen} />
      </Inhoudsvlak>
    </>
  );
}
