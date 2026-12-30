import { redirect } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { takenVestigingen } from "@/modules/registraties/taken-service";
import { Werkbalk } from "../werkbalk";

/** Taken & checklists: direct naar de (eerste) vestiging; wisselen kan in de linkerkolom. */
export default async function Taken() {
  const gebruiker = await vereisGebruiker();
  const [eerste] = await takenVestigingen(gebruiker.id);
  if (eerste) redirect(`/taken/${eerste.code.toLowerCase()}`);
  return (
    <>
      <Werkbalk terug="/" titel="Taken & checklists" />
      <NietGevonden />
    </>
  );
}
