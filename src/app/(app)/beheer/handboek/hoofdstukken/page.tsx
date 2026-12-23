import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { hoofdstukken } from "@/modules/handboek/service";
import { Werkbalk } from "../../../werkbalk";
import { HoofdstukFormulier } from "./hoofdstuk-formulier";
import { HoofdstukRegel } from "./hoofdstuk-regel";

export default async function HoofdstukkenBeheren() {
  const gebruiker = await vereisGebruiker();
  const { beheerder, hoofdstukken: lijst } = await hoofdstukken(gebruiker.id);
  if (!beheerder) notFound();
  const actief = lijst.filter((h) => !h.gearchiveerd);
  const verwijderd = lijst.filter((h) => h.gearchiveerd);

  return (
    <>
      <Werkbalk terug="/beheer/handboek" titel="Hoofdstukken beheren" />
      <Inhoudsvlak smal>
        <Paginakop
          titel="Hoofdstukken"
          onder={
            <p className="text-muted-foreground">
              De volgorde hier is de volgorde van de tegels in het handboek.
            </p>
          }
        />
        {actief.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Hoofdstukken">
            {actief.map((h) => (
              <HoofdstukRegel
                key={h.id}
                h={h}
                eerste={h.id === actief[0]?.id}
                laatste={h.id === actief[actief.length - 1]?.id}
              />
            ))}
          </ul>
        )}
        <section className="flex flex-col gap-4 rounded-2xl bg-card p-5">
          <h2 className="text-lg font-semibold">Nieuw hoofdstuk</h2>
          <HoofdstukFormulier />
        </section>
        {verwijderd.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="ml-1 text-sm font-semibold text-muted-foreground">Verwijderd</h2>
            <ul className="flex flex-col gap-2" aria-label="Verwijderde hoofdstukken">
              {verwijderd.map((h) => (
                <HoofdstukRegel key={h.id} h={h} eerste={false} laatste={false} />
              ))}
            </ul>
          </section>
        )}
      </Inhoudsvlak>
    </>
  );
}
