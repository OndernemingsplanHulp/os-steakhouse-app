import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { gebruikersOverzicht } from "@/kern/gebruikers/service";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "../../werkbalk";
import { NieuweGebruiker } from "./formulier";
import { StatusLabel } from "./status";

/** Accounts beheren (alleen beheerder). */
export default async function Gebruikers() {
  const ik = await vereisGebruiker();
  const data = await gebruikersOverzicht(ik.id);
  if (!data) {
    return (
      <>
        <Werkbalk terug="/beheer" titel="Beheer gebruikers" />
        <NietGevonden />
      </>
    );
  }
  return (
    <>
      <Werkbalk terug="/beheer" titel="Beheer gebruikers" />
      <Inhoudsvlak smal>
        <Paginakop titel="Gebruikers" onder={<p className="text-muted-foreground">Een manager ziet alleen de eigen vestiging. Een beheerder ziet en wijzigt alles.</p>} />
        <NieuweGebruiker vestigingen={data.vestigingen} />
        <ul aria-label="Gebruikers" className="overflow-hidden rounded-2xl bg-card">
          {[...data.gebruikers].sort((a, b) => Number(a.status === "uitgezet") - Number(b.status === "uitgezet")).map((g) => (
            <li key={g.id} className="border-t border-border first:border-t-0">
              <Link
                href={`/beheer/gebruikers/${g.id}`}
                className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">
                    {g.naam}
                    {g.ikzelf && <span className="font-normal text-muted-foreground"> (jij)</span>}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {g.rol === "org_beheerder" ? "Beheerder" : g.rol === "vestigingsmanager" ? `Manager · ${g.vestigingNaam}` : "Geen rol"}
                  </span>
                </span>
                <StatusLabel status={g.status} linkTot={g.linkTot} />
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Inhoudsvlak>
    </>
  );
}
