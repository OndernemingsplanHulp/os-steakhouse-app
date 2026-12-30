import { redirect } from "next/navigation";

/** Vervallen scherm: een hoofdstuk klap je open in de lijst van het handboek. */
export default function Sectie() {
  redirect("/beheer/handboek");
}
