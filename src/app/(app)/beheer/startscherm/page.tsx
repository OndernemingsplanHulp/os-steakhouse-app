import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { tegelBeheer, volgordeBeheer } from "@/kern/tegels";
import { Werkbalk } from "../../werkbalk";
import { InklokLinks, TegelInstellingen } from "./instellingen";
import { TegelVolgorde } from "./volgorde";

/** Beheer van het startscherm (SPEC §13.29): volgorde van de tegels (manager: eigen vestiging); alleen beheerder: tegels per rol en de Nostradamus-links. */
export default async function StartschermBeheer() {
  const gebruiker = await vereisGebruiker();
  const [data, volgordes] = await Promise.all([tegelBeheer(gebruiker.id), volgordeBeheer(gebruiker.id)]);
  if (volgordes.length === 0) {
    return (
      <>
        <Werkbalk terug="/beheer" titel="Beheer startscherm" />
        <NietGevonden />
      </>
    );
  }
  return (
    <>
      <Werkbalk terug="/beheer" titel="Beheer startscherm" />
      <Inhoudsvlak>
        <Paginakop titel="Startscherm" />
        <TegelVolgorde volgordes={volgordes} />
        {data && (
          <>
            <TegelInstellingen tegels={data.tegels} />
            <InklokLinks vestigingen={data.vestigingen} />
          </>
        )}
      </Inhoudsvlak>
    </>
  );
}
