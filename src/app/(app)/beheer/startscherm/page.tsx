import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { tegelBeheer } from "@/kern/tegels";
import { Werkbalk } from "../../werkbalk";
import { InklokLinks, TegelInstellingen } from "./instellingen";

/** Beheer van het startscherm (alleen beheerder, SPEC §13.29): tegels per rol en de Nostradamus-links. */
export default async function StartschermBeheer() {
  const gebruiker = await vereisGebruiker();
  const data = await tegelBeheer(gebruiker.id);
  if (!data) {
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
      <Inhoudsvlak smal>
        <Paginakop titel="Startscherm" onder={<p className="text-muted-foreground">Kies per rol welke tegels zichtbaar zijn en waar Inklokken naartoe gaat.</p>} />
        <TegelInstellingen tegels={data.tegels} />
        <InklokLinks vestigingen={data.vestigingen} />
      </Inhoudsvlak>
    </>
  );
}
