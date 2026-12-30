import { vereisGebruiker } from "@/kern/auth/sessie";
import { gebruikersOverzicht } from "@/kern/gebruikers/service";
import { Inhoudsvlak } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "../../werkbalk";
import { NieuweGebruiker } from "./formulier";
import { GebruikersLijst, type GebruikerGroep } from "./lijst";

type Data = NonNullable<Awaited<ReturnType<typeof gebruikersOverzicht>>>;

/** Beheerders bovenaan, daarna per vestiging managers en medewerkers; wie nergens past staat onderaan. */
function indelen({ gebruikers, vestigingen }: Data): GebruikerGroep[] {
  const op = [...gebruikers].sort((a, b) => Number(a.status === "uitgezet") - Number(b.status === "uitgezet"));
  const geplaatst = new Set<string>();
  // Alleen wat de lijst toont gaat naar de browser (geen e-mailadres).
  const rijen = (lijst: Data["gebruikers"]) => lijst.map(({ id, naam, status, linkTot, ikzelf }) => (geplaatst.add(id), { id, naam, status, linkTot, ikzelf }));
  const met = (rol: Data["gebruikers"][number]["rollen"][number]["rol"], vestigingId?: string) =>
    rijen(op.filter((g) => g.rollen.some((r) => r.rol === rol && (!vestigingId || r.vestigingId === vestigingId))));
  const groepen: GebruikerGroep[] = [
    { id: "beheerders", naam: "Beheerders", blokken: [{ gebruikers: met("org_beheerder") }] },
    ...vestigingen.map((v) => ({
      id: v.id,
      naam: v.naam,
      blokken: [
        { naam: "Managers", gebruikers: met("vestigingsmanager", v.id) },
        { naam: "Medewerkers", gebruikers: met("medewerker", v.id) },
      ],
    })),
  ];
  const zonder = rijen(op.filter((g) => !geplaatst.has(g.id)));
  return zonder.length > 0 ? [...groepen, { id: "zonder", naam: "Zonder vestiging", blokken: [{ gebruikers: zonder }] }] : groepen;
}

export const metadata = { title: "Gebruikers" };

/** Accounts beheren (alleen beheerder). */
export default async function Gebruikers({ searchParams }: PageProps<"/beheer/gebruikers">) {
  const [{ nieuw }, ik] = await Promise.all([searchParams, vereisGebruiker()]);
  const data = await gebruikersOverzicht(ik.id);
  if (!data) {
    return (
      <>
        <Werkbalk app="/" terug="/beheer" titel="Gebruikers" />
        <NietGevonden />
      </>
    );
  }
  return (
    <>
      <Werkbalk app="/" terug="/beheer" titel="Gebruikers" />
      <Inhoudsvlak>
        <NieuweGebruiker beginOpen={nieuw === "1"} vestigingen={data.vestigingen} />
        <GebruikersLijst groepen={indelen(data)} />
      </Inhoudsvlak>
    </>
  );
}
