import { vereisGebruiker } from "@/kern/auth/sessie";
import { gebruikersOverzicht } from "@/kern/gebruikers/service";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "../../../werkbalk";
import { GebruikerBeheer } from "../formulier";
import { StatusLabel } from "../status";

export const metadata = { title: "Gebruikers" };

export default async function Gebruiker({ params }: PageProps<"/beheer/gebruikers/[gebruikerId]">) {
  const [{ gebruikerId }, ik] = await Promise.all([params, vereisGebruiker()]);
  const data = await gebruikersOverzicht(ik.id);
  const g = data?.gebruikers.find((x) => x.id === gebruikerId);
  return (
    <>
      <Werkbalk app="/" terug="/beheer/gebruikers" titel={g?.naam ?? "Gebruikers"} />
      {!data || !g ? (
        <NietGevonden />
      ) : (
        <Inhoudsvlak>
          <Paginakop titel={g.naam} acties={<StatusLabel status={g.status} linkTot={g.linkTot} />} />
          <GebruikerBeheer
            key={g.id}
            gebruiker={{
              id: g.id,
              naam: g.naam,
              email: g.email,
              rol: g.rol === "org_beheerder" ? "org_beheerder" : "vestigingsmanager",
              vestigingId: g.vestigingId,
              status: g.status,
              tweeStaps: g.tweeStaps,
              ikzelf: g.ikzelf,
            }}
            vestigingen={data.vestigingen}
          />
        </Inhoudsvlak>
      )}
    </>
  );
}
