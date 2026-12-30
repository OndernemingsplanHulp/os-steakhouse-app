import type { ReactNode } from "react";
import { registratieVestigingen, vestigingFormulieren } from "@/modules/registraties/service";
import { Schil } from "../schil";
import { Werkbalk } from "../werkbalk";
import { ZijbalkKnop } from "../zijbalk-schil";
import { RegistratiesZijbalk } from "./registraties-zijbalk";

/** Scherm van één formulier: linkerkolom, bovenbalk en rechts de inhoud. De pagina controleert zelf de toegang tot de inhoud. */
export async function RegistratiesSchil({
  gebruikerId,
  code,
  formulier,
  actief,
  terug,
  acties,
  children,
}: {
  gebruikerId: string;
  code: string;
  formulier: { id: string; naam: string };
  actief?: "vandaag" | "eerder";
  terug: string;
  acties?: ReactNode;
  children: ReactNode;
}) {
  const [data, vestigingen] = await Promise.all([vestigingFormulieren(gebruikerId, code), registratieVestigingen(gebruikerId)]);
  if (!data) return null;
  return (
    <Schil
      label="Registraties"
      zijbalk={
        <RegistratiesZijbalk
          key={`${data.vestiging.code}-${formulier.id}`}
          vestigingen={vestigingen}
          code={data.vestiging.code}
          formulieren={data.formulieren}
          magBekijken={data.magBekijken}
          formulierId={formulier.id}
          actief={actief}
        />
      }
    >
      <Werkbalk
        links={<ZijbalkKnop />}
        terug={terug}
        titel={`Registraties – ${formulier.naam}`}
        beheer={data.magBeheren ? `/beheer/registraties?vestiging=${data.vestiging.code.toLowerCase()}` : undefined}
        acties={acties}
      />
      {children}
    </Schil>
  );
}
