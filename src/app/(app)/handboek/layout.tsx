import { cookies } from "next/headers";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { navigatie } from "@/modules/handboek/service";
import { Zijbalk } from "./zijbalk";
import { geldigeBreedte, ZIJBALK_BREEDTE_COOKIE } from "./zijbalk-breedte";
import { ZIJBALK_COOKIE, ZijbalkSchil } from "./zijbalk-schil";

/** Handboek: zijbalk met secties en pagina's (alleen wat de gebruiker mag zien) + inhoud. */
export default async function HandboekLayout({ children }: LayoutProps<"/handboek">) {
  const gebruiker = await vereisGebruiker();
  const [{ secties }, koekjes] = await Promise.all([navigatie(gebruiker.id), cookies()]);
  return (
    <ZijbalkSchil
      startOpen={koekjes.get(ZIJBALK_COOKIE)?.value !== "dicht"}
      startBreedte={geldigeBreedte(koekjes.get(ZIJBALK_BREEDTE_COOKIE)?.value)}
      zijbalk={<Zijbalk secties={secties} />}
    >
      {children}
    </ZijbalkSchil>
  );
}
