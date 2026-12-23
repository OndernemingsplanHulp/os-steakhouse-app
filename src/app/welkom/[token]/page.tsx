import type { Metadata } from "next";
import { linkGebruiker } from "@/kern/gebruikers/service";
import { Merk } from "@/kern/ui/merk";
import { WachtwoordKiezen } from "./formulier";

// De link is geheim: nooit meesturen als verwijzer.
export const metadata: Metadata = { referrer: "no-referrer" };

/** Eerste keer (of opnieuw) een wachtwoord kiezen via de persoonlijke link van de beheerder. */
export default async function Welkom({ params }: PageProps<"/welkom/[token]">) {
  const { token } = await params;
  const g = await linkGebruiker(token);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-8 p-6">
      <Merk titel={g ? "Wachtwoord kiezen" : "Link werkt niet meer"} />
      {g ? (
        <>
          <p className="text-center">
            Welkom, {g.naam}. Kies een wachtwoord. Daarna log je in met de naam <strong>{g.naam}</strong>.
          </p>
          <WachtwoordKiezen token={token} naam={g.naam} />
        </>
      ) : (
        <p className="text-center text-muted-foreground">Deze link is al gebruikt of verlopen. Vraag een beheerder om een nieuwe link.</p>
      )}
    </main>
  );
}
