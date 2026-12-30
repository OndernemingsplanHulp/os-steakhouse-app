import { redirect } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { Leeg } from "@/kern/ui/melding";
import { isLeeswijzer } from "@/modules/handboek/nummering";
import { HandboekWerkbalk } from "./handboek-werkbalk";
import { haalNavigatie } from "./navigatie";
import { sectieLink } from "./secties";

/** Het handboek opent op de Leeswijzer; is die er niet, dan op de eerste zichtbare sectie. */
export default async function Handboek() {
  const gebruiker = await vereisGebruiker();
  const secties = await haalNavigatie(gebruiker.id);
  const begin = secties.find((s) => isLeeswijzer(s.naam)) ?? secties[0];
  if (begin) redirect(sectieLink(begin));

  return (
    <>
      <HandboekWerkbalk terug="/" titel="Handboek" />
      <Inhoudsvlak>
        <Paginakop titel="Handboek" />
        <Leeg>Het handboek wordt nog gevuld.</Leeg>
      </Inhoudsvlak>
    </>
  );
}
