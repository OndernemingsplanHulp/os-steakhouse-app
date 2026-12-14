import Image from "next/image";
import Link from "next/link";
import { BarChart3, BookOpen, ClipboardList, ListChecks, Settings } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { isBeheerder, magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { buttonVariants } from "@/kern/ui/button";
import { begroeting } from "@/kern/ui/datum";
import { startscherm } from "@/kern/tegels";
import { cn } from "@/kern/ui/utils";
import { InklokKnop, Startkaart } from "./startkaart";
import { Werkbalk } from "./werkbalk";

const lijn = { strokeWidth: 1.75 } as const;

/**
 * Startscherm (SPEC §10.4, variant 3 in docs/ontwerp/startpagina-voorstel-2.html): op één middenas
 * logo, begroeting, Inklokken, "Wat wil je doen?" en de hoofdonderdelen 2×2 (manager: drie, de
 * laatste over de volle breedte). Beheer als tandwiel rechtsboven. Niet-gebouwd: "Binnenkort".
 */
export default async function Startscherm() {
  const gebruiker = await vereisGebruiker();
  const toewijzingen = await mijnToewijzingen(gebruiker.id);
  const beheerder = isBeheerder(toewijzingen);
  // Tegels die voor de rol verborgen zijn, staan er niet (SPEC §13.29).
  const { tegels, inklokken } = await startscherm(gebruiker.id);
  const kaarten = [
    tegels.has("handboek") && { titel: "Handboek", uitleg: "Werkinstructies en afspraken opzoeken", icoon: <BookOpen {...lijn} />, href: "/handboek" },
    tegels.has("taken") && { titel: "Taken & checklists", uitleg: "Openings- en sluitlijsten afvinken", icoon: <ListChecks {...lijn} />, href: "/taken" },
    tegels.has("registraties") && { titel: "Registraties", uitleg: "FOH-logboek en kastelling invullen", icoon: <ClipboardList {...lijn} />, href: "/registraties" },
    beheerder && { titel: "Financieel dashboard", uitleg: "Cijfers per vestiging bekijken", icoon: <BarChart3 {...lijn} />, href: undefined },
  ].filter((k) => !!k);

  return (
    <>
      <Werkbalk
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
      <main className="flex w-full flex-1 flex-col px-4 pb-6 sm:justify-center sm:px-12 sm:pb-16">
        <div data-testid="startvak" className="mx-auto flex w-full max-w-[820px] flex-col">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/os-steakhouse-logo-breed.png"
              alt="OS Steakhouse"
              width={347}
              height={159}
              priority
              className="mb-3.5 h-12 w-auto sm:mb-4 sm:h-14"
            />
            <h1 className="text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]">
              {begroeting(gebruiker.naam)}
            </h1>
            {tegels.has("inklokken") && (
              <div className="mt-3.5 flex w-full flex-wrap justify-center gap-2.5 sm:mt-4 sm:w-auto">
                {inklokken.length === 0 ? (
                  <InklokKnop />
                ) : (
                  inklokken.map((v) => <InklokKnop key={v.url + v.naam} href={v.url} vestiging={inklokken.length > 1 ? v.naam : undefined} />)
                )}
              </div>
            )}
          </div>
          <nav aria-labelledby="wat-wil-je-doen" className="mt-6 sm:mt-9">
            <h2
              id="wat-wil-je-doen"
              className="mb-2.5 text-center font-medium text-muted-foreground sm:mb-3.5 sm:text-[17px]"
            >
              Wat wil je doen?
            </h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {kaarten.map((k, i) => (
                // Oneven aantal: de laatste over de volle breedte.
                <li key={k.titel} className={cn(kaarten.length % 2 === 1 && i === kaarten.length - 1 && "col-span-2")}>
                  <Startkaart titel={k.titel} uitleg={k.uitleg} icoon={k.icoon} href={k.href} />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </main>
    </>
  );
}
