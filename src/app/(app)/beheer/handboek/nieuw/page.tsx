import { redirect } from "next/navigation";

/** Vervallen scherm: een nieuwe pagina maak je boven de lijst van het handboek. */
export default async function Nieuw({ searchParams }: PageProps<"/beheer/handboek/nieuw">) {
  const { hoofdstuk } = await searchParams;
  redirect(`/beheer/handboek?nieuw=1${typeof hoofdstuk === "string" ? `&hoofdstuk=${encodeURIComponent(hoofdstuk)}` : ""}`);
}
