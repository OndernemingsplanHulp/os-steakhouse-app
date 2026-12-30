import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { tegelBeheer, volgordeBeheer } from "@/kern/tegels";
import { Werkbalk } from "../../werkbalk";
import { VestigingKeuze } from "../../navigatie";
import { InklokLinks, TegelInstellingen } from "./instellingen";
import { TegelVolgorde } from "./volgorde";

export const metadata = { title: "Startscherm" };

/** Beheer van het startscherm (SPEC §13.29): volgorde van de tegels (manager: eigen vestiging); alleen beheerder: tegels per rol en de Nostradamus-links. */
export default async function StartschermBeheer({ searchParams }: PageProps<"/beheer/startscherm">) {
  const [{ vestiging }, gebruiker] = await Promise.all([searchParams, vereisGebruiker()]);
  const [data, volgordes] = await Promise.all([tegelBeheer(gebruiker.id), volgordeBeheer(gebruiker.id)]);
  if (volgordes.length === 0) {
    return (
      <>
        <Werkbalk app="/" terug="/beheer" titel="Startscherm" />
        <NietGevonden />
      </>
    );
  }
  const keuze = volgordes.find((v) => v.code.toLowerCase() === vestiging) ?? volgordes[0]!;
  return (
    <>
      <Werkbalk app="/" terug="/beheer" titel="Startscherm" />
      <Inhoudsvlak>
        <Paginakop titel="Startscherm" />
        <TegelVolgorde key={keuze.code} v={keuze}>
          <VestigingKeuze inBeheer basis="/beheer/startscherm" vestigingen={volgordes} huidig={keuze.code} />
        </TegelVolgorde>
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
