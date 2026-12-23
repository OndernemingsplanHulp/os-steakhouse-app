import { vereisGebruiker } from "@/kern/auth/sessie";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { metNummer } from "@/modules/handboek/nummering";
import { hoofdstukken } from "@/modules/handboek/service";
import { BeheerKnop } from "../beheer-knop";
import { Tegel, Tegels } from "../tegel";
import { HandboekWerkbalk } from "./handboek-werkbalk";
import { HoofdstukIcoon } from "./icoon";
import { ImportKnop } from "./import-knop";

/** Handboek: secties als tegels (ontwerp A). Verwijderde secties staan alleen in Beheer → Handboek → Hoofdstukken. */
export default async function Handboek() {
  const gebruiker = await vereisGebruiker();
  const { beheerder, hoofdstukken: alle } = await hoofdstukken(gebruiker.id);
  const lijst = alle.filter((h) => !h.gearchiveerd);

  return (
    <>
      <HandboekWerkbalk
        terug="/"
        acties={
          <>
            {beheerder && <ImportKnop />}
            <BeheerKnop href="/beheer/handboek" />
          </>
        }
      />
      <Inhoudsvlak>
        <Paginakop titel="Handboek" />
        {lijst.length === 0 ? (
          <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground">
            {beheerder
              ? "Er zijn nog geen hoofdstukken. Maak ze aan via Beheer rechtsboven."
              : "Het handboek wordt nog gevuld."}
          </p>
        ) : (
          <Tegels label="Hoofdstukken">
            {lijst.map((h) => (
              <li key={h.id} className={h.verborgen ? "opacity-50" : undefined}>
                <Tegel
                  titel={`${metNummer(h.nummer, h.naam)}${h.verborgen ? " (verborgen)" : ""}`}
                  icoon={<HoofdstukIcoon naam={h.icoon} />}
                  href={`/handboek/${h.id}`}
                />
              </li>
            ))}
          </Tegels>
        )}
      </Inhoudsvlak>
    </>
  );
}
