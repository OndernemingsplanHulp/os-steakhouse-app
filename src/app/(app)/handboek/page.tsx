import Link from "next/link";
import { Settings2 } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { buttonVariants } from "@/kern/ui/button";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { metNummer } from "@/modules/handboek/nummering";
import { hoofdstukken } from "@/modules/handboek/service";
import { Tegel, Tegels } from "../tegel";
import { HandboekWerkbalk } from "./handboek-werkbalk";
import { HoofdstukIcoon } from "./icoon";
import { ImportKnop } from "./import-knop";

/** Handboek: secties als tegels (ontwerp A). Beheerder ziet ook gearchiveerde secties, gedimd. */
export default async function Handboek() {
  const gebruiker = await vereisGebruiker();
  const { beheerder, hoofdstukken: lijst } = await hoofdstukken(gebruiker.id);

  return (
    <>
      <HandboekWerkbalk
        terug="/"
        acties={
          beheerder && (
            <>
              <ImportKnop />
              <Link
                href="/beheer/handboek/hoofdstukken"
                aria-label="Hoofdstukken beheren"
                title="Hoofdstukken beheren"
                className={buttonVariants({ variant: "werkbalk", size: "icon" })}
              >
                <Settings2 aria-hidden className="size-6" strokeWidth={1.75} />
              </Link>
            </>
          )
        }
      />
      <Inhoudsvlak>
        <Paginakop titel="Handboek" />
        {lijst.length === 0 ? (
          <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground">
            {beheerder
              ? "Er zijn nog geen hoofdstukken. Maak ze aan via het tandwiel rechtsboven."
              : "Het handboek wordt nog gevuld."}
          </p>
        ) : (
          <Tegels label="Hoofdstukken">
            {lijst.map((h) => (
              <li key={h.id} className={h.gearchiveerd || h.verborgen ? "opacity-50" : undefined}>
                <Tegel
                  titel={`${metNummer(h.nummer, h.naam)}${h.gearchiveerd ? " (gearchiveerd)" : h.verborgen ? " (verborgen)" : ""}`}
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
