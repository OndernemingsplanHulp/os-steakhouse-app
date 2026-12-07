import { notFound } from "next/navigation";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { hoofdstukken } from "@/modules/handboek/service";
import { HandboekWerkbalk } from "../handboek-werkbalk";
import { HoofdstukFormulier } from "./hoofdstuk-formulier";
import { HoofdstukRegel } from "./hoofdstuk-regel";

export default async function HoofdstukkenBeheren() {
  const gebruiker = await vereisGebruiker();
  const { beheerder, hoofdstukken: lijst } = await hoofdstukken(gebruiker.id);
  if (!beheerder) notFound();
  const actief = lijst.filter((h) => !h.gearchiveerd);

  return (
    <>
      <HandboekWerkbalk terug="/handboek" titel="Hoofdstukken beheren" />
      <Inhoudsvlak smal>
        <Paginakop
          titel="Hoofdstukken"
          onder={
            <p className="text-muted-foreground">
              De volgorde hier is de volgorde van de tegels in het handboek.
            </p>
          }
        />
        {lijst.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Hoofdstukken">
            {lijst.map((h) => (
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
      </Inhoudsvlak>
    </>
  );
}
