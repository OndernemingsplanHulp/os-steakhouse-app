import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { registratieVestigingen, vestigingFormulieren } from "@/modules/registraties/service";
import { DoorNaarEerste } from "../../navigatie";
import { Werkbalk } from "../../werkbalk";
import { RegistratiesZijbalk } from "../registraties-zijbalk";

/** De formulieren van één vestiging. Telefoon: dit is het keuzescherm; breder: meteen het eerste formulier. */
export default async function VestigingRegistraties({ params }: PageProps<"/registraties/[vestiging]">) {
  const gebruiker = await vereisGebruiker();
  const { vestiging } = await params;
  const [data, vestigingen] = await Promise.all([vestigingFormulieren(gebruiker.id, vestiging), registratieVestigingen(gebruiker.id)]);
  if (!data) notFound();
  const code = data.vestiging.code.toLowerCase();
  const eerste = data.formulieren[0];
  return (
    <>
      <Werkbalk terug="/" titel="Registraties" beheer={data.magBeheren ? `/beheer/registraties?vestiging=${code}` : undefined} />
      <DoorNaarEerste href={eerste && `/registraties/${code}/${eerste.id}`} />
      <main className={eerste ? "flex flex-1 flex-col md:hidden" : "flex flex-1 flex-col"}>
        <h1 className="sr-only">Registraties {data.vestiging.naam}</h1>
        <RegistratiesZijbalk vestigingen={vestigingen} code={data.vestiging.code} formulieren={data.formulieren} magBekijken={data.magBekijken} />
      </main>
    </>
  );
}
