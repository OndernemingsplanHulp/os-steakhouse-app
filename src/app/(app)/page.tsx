import Image from "next/image";
import { BarChart3, BookOpen, ClipboardList, Clock, ListChecks, Settings } from "lucide-react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { isBeheerder } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { Tegel, Tegels } from "./tegel";
import { Werkbalk } from "./werkbalk";

const lijn = { strokeWidth: 1.75 } as const;

/**
 * Startscherm (SPEC §10.4, ontwerp A): alleen tegels met icoon en titel. Onderdelen die nog niet
 * gebouwd zijn staan gedimd, ook het financieel dashboard (alleen beheerders, vervolguitbreiding).
 */
export default async function Startscherm() {
  const gebruiker = await vereisGebruiker();
  const beheerder = isBeheerder(await mijnToewijzingen(gebruiker.id));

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
      />
      {/* Tegels in het midden van het scherm: pb compenseert de werkbalk (h-16) + pt, zodat het
          midden van de tegels samenvalt met het midden van het scherm, niet van het vlak eronder. */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 pt-6 pb-22 sm:px-12">
        <h1 className="sr-only">Welkom, {gebruiker.naam}</h1>
        <Tegels label="Onderdelen">
          <li>
            <Tegel titel="Handboek" icoon={<BookOpen {...lijn} />} href="/handboek" />
          </li>
          <li>
            <Tegel titel="Taken & checklists" icoon={<ListChecks {...lijn} />} />
          </li>
          <li>
            <Tegel titel="Registraties" icoon={<ClipboardList {...lijn} />} href="/registraties" />
          </li>
          {beheerder && (
            <>
              <li>
                <Tegel titel="Financieel dashboard" icoon={<BarChart3 {...lijn} />} />
              </li>
              <li>
                <Tegel titel="Beheer" icoon={<Settings {...lijn} />} />
              </li>
            </>
          )}
          <li>
            <Tegel titel="Nostradamus" icoon={<Clock {...lijn} />} />
          </li>
        </Tegels>
      </main>
    </>
  );
}
