import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { geldigeBreedte, ZIJBALK_BREEDTE_COOKIE, ZIJBALK_COOKIE } from "./zijbalk-breedte";
import { ZijbalkSchil } from "./zijbalk-schil";

/**
 * Scherm met een linkerkolom, voor een layout of een losse pagina. `children` is de
 * <Werkbalk links={<ZijbalkKnop />} …> met de inhoud eronder; de balk loopt over de volle breedte.
 */
export async function Schil({ label, zijbalk, children }: { label: string; zijbalk: ReactNode; children: ReactNode }) {
  const koekjes = await cookies();
  return (
    <ZijbalkSchil
      label={label}
      startOpen={koekjes.get(ZIJBALK_COOKIE)?.value !== "dicht"}
      startBreedte={geldigeBreedte(koekjes.get(ZIJBALK_BREEDTE_COOKIE)?.value)}
      zijbalk={zijbalk}
    >
      {children}
    </ZijbalkSchil>
  );
}
