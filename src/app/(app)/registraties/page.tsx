import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { registratieVestigingen } from "@/modules/registraties/service";
import { BeheerKnop } from "../beheer-knop";
import { Tegel, Tegels } from "../tegel";
import { Werkbalk } from "../werkbalk";

/**
 * Registraties: wie meerdere vestigingen heeft kiest eerst de vestiging; wie er één heeft gaat
 * direct naar de registraties van die vestiging.
 */
export default async function Registraties() {
  const gebruiker = await vereisGebruiker();
  const vestigingen = await registratieVestigingen(gebruiker.id);
  if (vestigingen.length === 1) redirect(`/registraties/${vestigingen[0]!.code.toLowerCase()}`);
  if (vestigingen.length === 0) {
    return (
      <>
        <Werkbalk terug="/" titel="Registraties" />
        <NietGevonden />
      </>
    );
  }
  return (
    <>
      <Werkbalk terug="/" titel="Registraties" acties={<BeheerKnop href="/beheer/registraties" />} />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 pt-6 pb-22 sm:px-12">
        <h1 className="mb-4 ml-1 text-sm font-medium text-muted-foreground">Kies een vestiging</h1>
        <Tegels label="Vestigingen">
          {vestigingen.map((v) => (
            <li key={v.id}>
              <Tegel titel={v.naam} icoon={<Store strokeWidth={1.75} />} href={`/registraties/${v.code.toLowerCase()}`} />
            </li>
          ))}
        </Tegels>
      </main>
    </>
  );
}
