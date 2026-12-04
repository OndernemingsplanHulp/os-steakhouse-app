import { BarChart3, BookOpen, ClipboardList, Clock, FlaskConical, Settings } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { isBeheerder } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { Tegel, type TegelGegevens } from "./tegel";

/**
 * Startscherm (SPEC §10.4): grote tegels naar de onderdelen waar de gebruiker recht op heeft.
 * Onderdelen die nog niet gebouwd zijn staan er als "binnenkort" (besluit 2026-12-04).
 */
export default async function Startscherm() {
  const gebruiker = await vereisGebruiker();
  const beheerder = isBeheerder(await mijnToewijzingen(gebruiker.id));

  const tegels: TegelGegevens[] = [
    { titel: "Handboek", omschrijving: "Werkwijzen, recepten en afspraken", icoon: BookOpen, href: "/handboek" },
    { titel: "Registraties", omschrijving: "Formulieren invullen en terugzien", icoon: ClipboardList },
    ...(beheerder
      ? [
          { titel: "Dashboard", omschrijving: "Financieel overzicht per vestiging", icoon: BarChart3 },
          { titel: "Beheer", omschrijving: "Gebruikers, vestigingen en instellingen", icoon: Settings },
        ]
      : []),
    { titel: "Nostradamus", omschrijving: "Rooster en inklokken", icoon: Clock },
    {
      titel: "Proefitems",
      omschrijving: "Autorisatieproef (verdwijnt bij het handboek)",
      icoon: FlaskConical,
      href: "/proef",
      tijdelijk: true,
    },
  ];

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Welkom, {gebruiker.naam}</h1>
      <nav aria-label="Onderdelen">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {tegels.map((t) => (
            <li key={t.titel}>
              <Tegel {...t} />
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
