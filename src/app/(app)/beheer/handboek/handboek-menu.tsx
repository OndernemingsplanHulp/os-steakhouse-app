"use client";
import { useRouter } from "next/navigation";
import { FileInput, FolderPlus } from "lucide-react";
import { RijMenu } from "../rij-menu";

/** Drie puntjes naast de titel met wat alleen de beheerder doet en niet vaak nodig is. */
export function HandboekMenu() {
  const router = useRouter();
  return (
    <RijMenu
      naam="het handboek"
      keuzes={[
        { tekst: "Nieuw hoofdstuk", icoon: FolderPlus, doe: () => router.push("/beheer/handboek?nieuw=hoofdstuk") },
        { tekst: "Importeren uit Word", icoon: FileInput, doe: () => router.push("/beheer/handboek/importeren") },
      ]}
    />
  );
}
