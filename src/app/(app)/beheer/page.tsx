import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { isBeheerder, magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { Inhoudsvlak, Paginakop } from "@/kern/ui/kop";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "../werkbalk";

/**
 * Beheer (tandwiel op het startscherm): per rol alleen de beheerschermen die je mag gebruiken.
 * De schermen zelf controleren hun rechten opnieuw; dit is alleen de ingang.
 */
export default async function Beheer() {
  const gebruiker = await vereisGebruiker();
  const toewijzingen = await mijnToewijzingen(gebruiker.id);
  if (!magIetsBeheren(toewijzingen)) {
    return (
      <>
        <Werkbalk terug="/" titel="Beheer" />
        <NietGevonden />
      </>
    );
  }
  const beheerder = isBeheerder(toewijzingen);
  const regels = [
    {
      titel: "Formulieren",
      uitleg: beheerder
        ? "Velden, namen en lijsten van de registraties aanpassen"
        : "Velden, namen en lijsten van de registraties van je vestiging aanpassen",
      href: "/registraties/beheer",
    },
    {
      titel: "Taken & checklists",
      uitleg: beheerder ? "Lijsten, regels en normen per dag aanpassen" : "Lijsten, regels en normen per dag van je vestiging aanpassen",
      href: "/taken/beheer",
    },
    ...(beheerder
      ? [
          { titel: "Hoofdstukken", uitleg: "Indeling en volgorde van het handboek", href: "/handboek/hoofdstukken" },
          { titel: "Handboek importeren", uitleg: "Een Word-document inlezen", href: "/handboek/importeren" },
        ]
      : []),
  ];

  return (
    <>
      <Werkbalk terug="/" titel="Beheer" />
      <Inhoudsvlak smal>
        <Paginakop titel="Beheer" />
        <ul className="overflow-hidden rounded-2xl bg-card" aria-label="Beheeronderdelen">
          {regels.map((r) => (
            <li key={r.href} className="border-t border-border first:border-t-0">
              <Link
                href={r.href}
                className="flex min-h-16 items-center gap-3 px-5 py-2 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{r.titel}</span>
                  <span className="text-sm text-muted-foreground">{r.uitleg}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Inhoudsvlak>
    </>
  );
}
