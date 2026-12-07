import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { BereikLabel, StatusLabel } from "@/kern/ui/labels";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { beheerbareFormulieren } from "@/modules/registraties/service";
import { Werkbalk } from "../../werkbalk";
import { NieuwFormulier } from "./nieuw-formulier";

/** Beheer van registratieformulieren: beheerder alles, manager de formulieren van de eigen vestiging. */
export default async function RegistratieBeheer({ searchParams }: PageProps<"/registraties/beheer">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging } = await searchParams;
  const terug = typeof vestiging === "string" && /^[a-z]{2,10}$/.test(vestiging) ? `/registraties/${vestiging}` : "/registraties";
  const data = await beheerbareFormulieren(gebruiker.id);
  if (!data.magAlgemeen && data.vestigingen.length === 0) {
    return (
      <>
        <Werkbalk terug="/registraties" titel="Beheer registraties" />
        <NietGevonden />
      </>
    );
  }
  const bereiken = [
    ...(data.magAlgemeen ? [{ id: null as string | null, naam: "Algemeen (alle vestigingen)" }] : []),
    ...data.vestigingen.map((v) => ({ id: v.id as string | null, naam: `Alleen ${v.naam}` })),
  ];

  return (
    <>
      <Werkbalk terug={terug} titel="Beheer registraties" />
      <Inhoudsvlak smal>
        <Paginakop
          titel="Formulieren"
          onder={
            <p className="text-muted-foreground">
              Pas velden, namen en lijsten aan. Wijzigingen gelden voor nieuwe registraties; eerder ingevulde blijven ongewijzigd.
            </p>
          }
        />
        <ul className="overflow-hidden rounded-2xl bg-card">
          {data.regels.map((r) => (
            <li key={r.id} className="border-t border-border first:border-t-0">
              <Link
                href={`/registraties/beheer/${r.id}`}
                className="flex min-h-16 items-center gap-3 px-5 py-2 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{r.naam}</span>
                  <span className="text-sm text-muted-foreground">
                    Versie {r.versienummer}
                    {r.rekenmodel && (
                      <>
                        {" "}
                        · <Lock aria-hidden className="inline size-3.5" /> met vaste berekening
                      </>
                    )}
                  </span>
                </span>
                {r.gearchiveerd && <StatusLabel status="gearchiveerd" />}
                <BereikLabel vestigingNaam={r.vestigingNaam} />
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
        <NieuwFormulier bereiken={bereiken} />
      </Inhoudsvlak>
    </>
  );
}
