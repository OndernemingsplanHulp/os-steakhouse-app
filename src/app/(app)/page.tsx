import Image from "next/image";
import Link from "next/link";
import { BarChart3, BookOpen, ClipboardList, Clock, ListChecks, Settings } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { isBeheerder, magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { buttonVariants } from "@/kern/ui/button";
import { cn } from "@/kern/ui/utils";
import { Snelkoppeling, Startkaart } from "./startkaart";
import { Werkbalk } from "./werkbalk";

const lijn = { strokeWidth: 1.75 } as const;

/**
 * Startscherm (SPEC §10.4, docs/ontwerp/startpagina-voorstel.html): de vier hoofdonderdelen als
 * kaarten (2×2, manager 3 naast elkaar, telefoon een lijst), snelkoppelingen als lage strook eronder
 * en Beheer als tandwiel rechtsboven. Onderdelen die nog niet gebouwd zijn: "Binnenkort".
 */
export default async function Startscherm() {
  const gebruiker = await vereisGebruiker();
  const toewijzingen = await mijnToewijzingen(gebruiker.id);
  const beheerder = isBeheerder(toewijzingen);

  return (
    <>
      <Werkbalk
        links={
          <Image
            src="/os-steakhouse-logo.png"
            alt="OS Steakhouse"
            width={56}
            height={56}
            priority
            className="ml-1"
          />
        }
        acties={
          magIetsBeheren(toewijzingen) && (
            <Link
              href="/beheer"
              aria-label="Beheer"
              title="Beheer"
              className={cn(buttonVariants({ variant: "werkbalk", size: "icon" }), "text-muted-foreground")}
            >
              <Settings aria-hidden className="size-6" {...lijn} />
            </Link>
          )
        }
      />
      {/* Op tablet en desktop midden op het scherm (pb compenseert de werkbalk), op de telefoon bovenaan. */}
      <main className="flex w-full flex-1 flex-col px-4 pt-2 pb-6 sm:justify-center sm:px-12 sm:pt-6 sm:pb-22">
        <h1 className="sr-only">Welkom, {gebruiker.naam}</h1>
        <div
          data-testid="startvak"
          className={cn("mx-auto flex w-full flex-col gap-5 sm:gap-8", beheerder ? "max-w-[880px]" : "max-w-[960px]")}
        >
          <nav aria-label="Onderdelen">
            <ul className={cn("grid gap-2.5 sm:grid-cols-2 sm:gap-4", !beheerder && "md:grid-cols-3")}>
              <li>
                <Startkaart
                  titel="Handboek"
                  uitleg="Werkinstructies en afspraken opzoeken"
                  icoon={<BookOpen {...lijn} />}
                  href="/handboek"
                />
              </li>
              <li>
                <Startkaart
                  titel="Taken & checklists"
                  uitleg="Openings- en sluitlijsten afvinken"
                  icoon={<ListChecks {...lijn} />}
                />
              </li>
              <li>
                <Startkaart
                  titel="Registraties"
                  uitleg="FOH-logboek en kastelling invullen"
                  icoon={<ClipboardList {...lijn} />}
                  href="/registraties"
                />
              </li>
              {beheerder && (
                <li>
                  <Startkaart
                    titel="Financieel dashboard"
                    uitleg="Cijfers per vestiging bekijken"
                    icoon={<BarChart3 {...lijn} />}
                  />
                </li>
              )}
            </ul>
          </nav>
          <nav aria-labelledby="snelkoppelingen">
            <h2 id="snelkoppelingen" className="mb-2 ml-1 text-[13px] text-muted-foreground">
              Snelkoppelingen
            </h2>
            <ul>
              <li>
                <Snelkoppeling titel="Nostradamus" uitleg="Rooster en inklokken" icoon={<Clock {...lijn} />} />
              </li>
            </ul>
          </nav>
        </div>
      </main>
    </>
  );
}
