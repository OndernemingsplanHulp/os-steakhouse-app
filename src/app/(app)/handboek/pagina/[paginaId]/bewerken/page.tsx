import { redirect } from "next/navigation";

/** Oude link: wijzigen staat in Beheer (die controleert de rechten). */
export default async function Doorverwijzing({ params }: PageProps<"/handboek/pagina/[paginaId]/bewerken">) {
  redirect(`/beheer/handboek/pagina/${encodeURIComponent((await params).paginaId)}/bewerken`);
}
