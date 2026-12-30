"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/kern/auth/client";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";

export function Inlogformulier() {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function inloggen(formData: FormData) {
    setBezig(true);
    setFout(null);
    const { data, error } = await authClient.signIn.username({
      username: String(formData.get("naam") ?? ""),
      password: String(formData.get("wachtwoord") ?? ""),
      // iPad of telefoon (aanraakscherm) = eigen apparaat: 8 uur ingelogd. Computer = gedeeld scherm in
      // de zaak: uitgelogd na 30 minuten niets doen en bij het sluiten van de browser.
      rememberMe: window.matchMedia("(pointer: coarse)").matches,
    });
    setBezig(false);
    if (error) {
      setFout(
        error.status === 429
          ? "Te veel pogingen. Probeer het over een kwartier opnieuw."
          : "Naam of wachtwoord onjuist.",
      );
      return;
    }
    const tweeStaps = data && "twoFactorRedirect" in data && data.twoFactorRedirect;
    router.replace(tweeStaps ? "/inloggen/tweestaps" : "/");
    router.refresh();
  }

  return (
    <form action={inloggen} className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="naam">Naam</Label>
        <Input id="naam" name="naam" autoComplete="username" autoCapitalize="none" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="wachtwoord">Wachtwoord</Label>
        <Input id="wachtwoord" name="wachtwoord" type="password" autoComplete="current-password" required />
      </div>
      <Foutmelding tekst={fout} />
      <Button type="submit" variant="laatste" size="lg" disabled={bezig}>
        {bezig ? "Bezig…" : "Inloggen"}
      </Button>
    </form>
  );
}
