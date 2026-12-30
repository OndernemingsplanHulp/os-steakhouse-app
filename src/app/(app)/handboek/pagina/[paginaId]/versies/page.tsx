import { redirect } from "next/navigation";

/** Oude link: versies staan in Beheer (die controleert de rechten). */
export default async function Doorverwijzing({ params }: PageProps<"/handboek/pagina/[paginaId]/versies">) {
  redirect(`/beheer/handboek/pagina/${encodeURIComponent((await params).paginaId)}/versies`);
}
