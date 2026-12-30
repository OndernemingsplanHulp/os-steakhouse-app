import Image from "next/image";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { isBeheerder } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { begroeting } from "@/kern/ui/datum";
import { TITEL } from "@/kern/ui/kop";
import { startscherm } from "@/kern/tegels";
import { cn } from "@/kern/ui/utils";
import { InklokKnop, Startkaart } from "./startkaart";
import { TegelIcoon } from "./tegel-icoon";
import { Werkbalk } from "./werkbalk";

/**
 * Startscherm (SPEC §10.4, variant 3 in docs/ontwerp/startpagina-voorstel-2.html): op één middenas
 * logo, begroeting, Inklokken, "Wat wil je doen?" en de hoofdonderdelen 2×2 (manager: drie, de
 * laatste over de volle breedte). Beheer staat rechtsboven. Niet-gebouwd: "Binnenkort".
 */
export default async function Startscherm() {
  const gebruiker = await vereisGebruiker();
  const toewijzingen = await mijnToewijzingen(gebruiker.id);
  const beheerder = isBeheerder(toewijzingen);
  // Tegels die voor de rol verborgen zijn, staan er niet (SPEC §13.29).
  const { tegels, inklokken, volgorde } = await startscherm(gebruiker.id);
  const alle = [
    tegels.has("handboek") && { sleutel: "handboek", titel: "Handboek", uitleg: "Werkinstructies en afspraken opzoeken", icoon: <TegelIcoon sleutel="handboek" />, href: "/handboek" },
    tegels.has("taken") && { sleutel: "taken", titel: "Taken & checklists", uitleg: "Openings- en sluitlijsten afvinken", icoon: <TegelIcoon sleutel="taken" />, href: "/taken" },
    tegels.has("registraties") && { sleutel: "registraties", titel: "Registraties", uitleg: "FOH-logboek en kastelling invullen", icoon: <TegelIcoon sleutel="registraties" />, href: "/registraties" },
    beheerder && { sleutel: "financieel", titel: "Financieel dashboard", uitleg: "Cijfers per vestiging bekijken", icoon: <TegelIcoon sleutel="financieel" />, href: undefined },
  ].filter((k) => !!k);
  // Volgorde per vestiging, ingesteld in Beheer → Startscherm.
  const kaarten = volgorde.flatMap((s) => alle.find((k) => k.sleutel === s) ?? []);

  const [groet, naam] = begroeting(gebruiker.naam).split(" ");
  return (
    <>
      <Werkbalk />
      {/* Op tablet en desktop midden op het scherm (pb compenseert de werkbalk), op de telefoon bovenaan. */}
      <main className="flex w-full flex-1 flex-col px-4 pt-2 pb-6 sm:justify-center sm:px-8 sm:pt-0 sm:pb-(--balk)">
        <div data-testid="startvak" className="mx-auto flex w-full max-w-[820px] flex-col">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/os-steakhouse-logo-breed.png"
              alt="OS Steakhouse"
              width={347}
              height={159}
              priority
              className="mb-4 h-12 w-auto sm:h-14"
            />
            <h1 className={TITEL}>
              {/* De groet in goud, de naam in wit. */}
              {groet} {naam && <span className="text-foreground">{naam}</span>}
            </h1>
            {tegels.has("inklokken") && (
              <div className="mt-4 flex w-full flex-wrap justify-center gap-3 sm:w-auto">
                {inklokken.length === 0 ? (
                  <InklokKnop />
                ) : (
                  inklokken.map((v) => <InklokKnop key={v.url + v.naam} href={v.url} vestiging={inklokken.length > 1 ? v.naam : undefined} />)
                )}
              </div>
            )}
          </div>
          <nav aria-labelledby="wat-wil-je-doen" className="mt-6 sm:mt-8">
            <h2
              id="wat-wil-je-doen"
              className="mb-3 text-center font-medium text-muted-foreground sm:text-lg"
            >
              Wat wil je doen?
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4">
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
