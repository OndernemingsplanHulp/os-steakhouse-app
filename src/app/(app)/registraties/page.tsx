import { redirect } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { registratieVestigingen } from "@/modules/registraties/service";
import { Werkbalk } from "../werkbalk";

/** Registraties: direct naar de (eerste) vestiging; wisselen kan in de linkerkolom. */
export default async function Registraties() {
  const gebruiker = await vereisGebruiker();
  const [eerste] = await registratieVestigingen(gebruiker.id);
  if (eerste) redirect(`/registraties/${eerste.code.toLowerCase()}`);
  return (
    <>
      <Werkbalk terug="/" titel="Registraties" />
      <NietGevonden />
    </>
  );
}
