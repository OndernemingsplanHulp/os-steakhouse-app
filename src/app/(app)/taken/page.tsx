import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { takenOverzicht, takenVestigingen } from "@/modules/registraties/taken-service";
import { BeheerKnop } from "../beheer-knop";
import { Tegel, Tegels } from "../tegel";
import { Werkbalk } from "../werkbalk";

/** Taken & checklists: beheerder kiest eerst de vestiging; wie er één heeft gaat er direct heen. */
export default async function Taken() {
  const gebruiker = await vereisGebruiker();
  const vestigingen = await takenVestigingen(gebruiker.id);
  if (vestigingen.length === 1) redirect(`/taken/${vestigingen[0]!.code.toLowerCase()}`);
  if (vestigingen.length === 0) {
    return (
      <>
        <Werkbalk terug="/" titel="Taken & checklists" />
        <NietGevonden />
      </>
    );
  }
  const standen = await Promise.all(vestigingen.map((v) => takenOverzicht(gebruiker.id, v.code)));
  return (
    <>
      <Werkbalk terug="/" titel="Taken & checklists" acties={<BeheerKnop href="/beheer/taken" />} />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 pt-6 pb-22 sm:px-12">
        <h1 className="mb-3 ml-1 text-sm font-medium text-muted-foreground">Kies een vestiging</h1>
        <Tegels label="Vestigingen">
          {vestigingen.map((v, i) => {
            const l = standen[i]?.lijsten ?? [];
            return (
              <li key={v.id}>
                <Tegel
                  titel={v.naam}
                  icoon={<Store strokeWidth={1.75} />}
                  href={`/taken/${v.code.toLowerCase()}`}
                  onder={l.length ? `Vandaag ${l.filter((x) => x.stand === "afgerond").length} van ${l.length} afgerond` : "Nog geen lijsten"}
                />
              </li>
            );
          })}
        </Tegels>
      </main>
    </>
  );
}
