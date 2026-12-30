"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { MIN_WACHTWOORD } from "@/kern/auth/wachtwoord";
import { Button } from "@/kern/ui/button";
import { useGehydrateerd } from "@/kern/ui/gehydrateerd";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";
import { kiesWachtwoordActie } from "./acties";

export function WachtwoordKiezen({ token, naam }: { token: string; naam: string }) {
  const router = useRouter();
  const klaar = useGehydrateerd();
  const [toon, setToon] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();
  const soort = toon ? "text" : "password";
  return (
    <form
      method="post"
      className="flex w-full flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const wachtwoord = String(f.get("nieuw") ?? "");
        if (wachtwoord !== f.get("herhaal")) return setFout("De twee wachtwoorden zijn niet gelijk.");
        start(async () => {
          const u = await kiesWachtwoordActie(token, wachtwoord);
          if (!u.ok) return setFout(u.fout);
          router.replace("/inloggen?wachtwoord=ingesteld");
        });
      }}
    >
      {/* Voor wachtwoordbeheerders: bij welke naam hoort dit wachtwoord. */}
      <input type="text" name="naam" autoComplete="username" value={naam} readOnly hidden />
      <div className="flex flex-col gap-2">
        <Label htmlFor="nieuw">Nieuw wachtwoord</Label>
        <Input id="nieuw" name="nieuw" type={soort} autoComplete="new-password" maxLength={128} required aria-describedby="uitleg" />
        <ul id="uitleg" className="list-disc pl-5 text-sm text-muted-foreground">
          <li>Minstens {MIN_WACHTWOORD} tekens.</li>
          <li>Tip: zet twee woorden achter elkaar die niets met elkaar te maken hebben.</li>
          <li>Niet goed: je eigen naam, alleen cijfers, of één bekend woord zoals een maand of “welkom”, ook niet met een cijfer erachter.</li>
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="herhaal">Herhaal het wachtwoord</Label>
        <Input id="herhaal" name="herhaal" type={soort} autoComplete="new-password" maxLength={128} required />
      </div>
      <label className="flex min-h-12 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={toon} onChange={(e) => setToon(e.target.checked)} className="size-6 accent-messing" />
        Wachtwoord tonen
      </label>
      <Foutmelding tekst={fout} />
      <Button type="submit" size="lg" disabled={bezig || !klaar}>{bezig ? "Bezig…" : "Wachtwoord instellen"}</Button>
    </form>
  );
}
