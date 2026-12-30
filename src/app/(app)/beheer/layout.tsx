import type { ReactNode } from "react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Schil } from "../schil";
import { BeheerZijbalk } from "./beheer-zijbalk";
import { beheerOverzicht } from "./overzicht";

/** Titel in het browsertabblad: "Beheer – onderdeel". */
export const metadata = { title: { default: "Beheer", template: "Beheer – %s" } };

/** Beheer: linkerkolom met de onderdelen die je mag beheren + inhoud. Zonder rechten tonen de schermen zelf "niet gevonden". */
export default async function BeheerLayout({ children }: { children: ReactNode }) {
  const gebruiker = await vereisGebruiker();
  const data = await beheerOverzicht(gebruiker.id);
  if (!data) return children;
  return (
    <Schil label="Beheer-navigatie" zijbalk={<BeheerZijbalk onderdelen={data.onderdelen} />}>
      {children}
    </Schil>
  );
}
