import { vereisGebruiker } from "@/kern/auth/sessie";
import { OnderdeelSlot } from "../onderdeel-slot";
import { Schil } from "../schil";
import { haalNavigatie } from "./navigatie";
import { Zijbalk } from "./zijbalk";

/** Handboek (leesscherm): zijbalk met secties en gepubliceerde pagina's binnen bereik + inhoud. */
export default async function HandboekLayout({ children }: LayoutProps<"/handboek">) {
  const gebruiker = await vereisGebruiker();
  return (
    <OnderdeelSlot tegel="handboek">
      <Schil label="Handboek-navigatie" zijbalk={<Zijbalk secties={await haalNavigatie(gebruiker.id)} />}>
        {children}
      </Schil>
    </OnderdeelSlot>
  );
}
