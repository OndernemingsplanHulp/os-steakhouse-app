import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { StatusLabel } from "@/kern/ui/labels";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { AFDELING_NAAM, DAGEN, TYPE_NAAM } from "@/modules/registraties/taken";
import { beheerbareLijsten } from "@/modules/registraties/taken-service";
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
  const groepen = [...new Set(data.regels.map((r) => r.vestigingNaam ?? "Algemeen"))];
  return (
    <>
      <Werkbalk terug={terug} titel="Beheer taken & checklists" />
      <Inhoudsvlak smal>
        <Paginakop
          titel="Taken & checklists"
          onder={
            <p className="text-muted-foreground">
              Pas regels en normen per dag aan. Wijzigingen gelden na Publiceren voor nieuwe lijsten; eerder ingevulde blijven ongewijzigd.
            </p>
          }
        />
        {groepen.map((g) => (
          <section key={g} aria-labelledby={`groep-${g}`}>
            <h2 id={`groep-${g}`} className="mb-2 ml-1 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
              {g}
            </h2>
            <ul className="overflow-hidden rounded-2xl bg-card">
              {data.regels
                .filter((r) => (r.vestigingNaam ?? "Algemeen") === g)
                .map((r) => (
                  <li key={r.id} className="border-t border-border first:border-t-0">
                    <Link
                      href={`/taken/beheer/${r.id}`}
                      className="flex min-h-16 items-center gap-3 px-5 py-2 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-semibold">{r.naam}</span>
                        <span className="text-sm text-muted-foreground">
                          {r.type ? TYPE_NAAM[r.type] : ""} · {r.afdeling ? AFDELING_NAAM[r.afdeling] : ""} · versie {r.versienummer}
                        </span>
                      </span>
                      {r.meldingOp.length > 0 && (
                        <span className="rounded-full border border-waarschuwing/50 px-2.5 py-1 text-sm text-waarschuwing">
                          Normen ontbreken op {r.meldingOp.map((d) => DAGEN[d]).join(", ")}
                        </span>
                      )}
                      {r.gearchiveerd && <StatusLabel status="gearchiveerd" />}
                      <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
        {data.regels.length === 0 && <p className="text-muted-foreground">Er zijn nog geen lijsten.</p>}
        <NieuweLijst vestigingen={data.vestigingen} />
      </Inhoudsvlak>
    </>
  );
}
