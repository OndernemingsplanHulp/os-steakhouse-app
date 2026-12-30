import { redirect } from "next/navigation";

/** Vervallen scherm: hoofdstukken beheer je in de lijst van het handboek. */
export default function Hoofdstukken() {
  redirect("/beheer/handboek");
}
