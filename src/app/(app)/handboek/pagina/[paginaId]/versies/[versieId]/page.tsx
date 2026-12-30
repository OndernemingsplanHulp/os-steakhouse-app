import { redirect } from "next/navigation";

/** Oude link: versies staan in Beheer (die controleert de rechten). */
export default async function Doorverwijzing({ params }: PageProps<"/handboek/pagina/[paginaId]/versies/[versieId]">) {
  const { paginaId, versieId } = await params;
  redirect(`/beheer/handboek/pagina/${encodeURIComponent(paginaId)}/versies/${encodeURIComponent(versieId)}`);
}
