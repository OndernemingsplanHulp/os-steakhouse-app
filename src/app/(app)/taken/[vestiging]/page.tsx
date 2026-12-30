import { vereisGebruiker } from "@/kern/auth/sessie";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { takenOverzicht, takenVestigingen } from "@/modules/registraties/taken-service";
import { DoorNaarEerste } from "../../navigatie";
import { Werkbalk } from "../../werkbalk";
import { opVolgorde } from "../blokken";
import { TakenZijbalk } from "../taken-zijbalk";

type Props = { params: Promise<{ vestiging: string }>; searchParams: Promise<{ datum?: string; afd?: string }> };

/** De lijsten van één vestiging. Telefoon: dit is het keuzescherm; breder: meteen de eerste lijst. */
export default async function TakenOverzicht({ params, searchParams }: Props) {
  const { vestiging: code } = await params;
  const { datum, afd } = await searchParams;
  const gebruiker = await vereisGebruiker();
  const data = await takenOverzicht(gebruiker.id, code, datum);
  if (!data) {
    return (
      <>
        <Werkbalk terug="/" titel="Taken & checklists" />
        <NietGevonden />
      </>
    );
  }
  const vestigingen = await takenVestigingen(gebruiker.id);
  const zoek = data.datum === data.vandaag ? "" : `?datum=${data.datum}`;
  const afdeling = afd === "foh" || afd === "keuken" ? afd : undefined;
  const volgorde = opVolgorde(data.lijsten);
  const eerste = volgorde.find((l) => l.afdeling === afdeling) ?? volgorde[0];
  return (
    <>
      <Werkbalk terug="/" titel="Taken & checklists" beheer={data.magBeheren ? `/beheer/taken?vestiging=${code.toLowerCase()}` : undefined} />
      <DoorNaarEerste href={eerste && `/taken/${code.toLowerCase()}/${eerste.id}${zoek}`} />
      <main className={eerste ? "flex flex-1 flex-col md:hidden" : "flex flex-1 flex-col"}>
        <h1 className="sr-only">Taken & checklists {data.vestiging.naam}</h1>
        <TakenZijbalk vestigingen={vestigingen} code={data.vestiging.code} lijsten={data.lijsten} afdeling={eerste?.afdeling} zoek={zoek} />
      </main>
    </>
  );
}
