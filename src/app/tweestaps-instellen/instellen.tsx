"use client";
import QRCode from "qrcode";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/kern/auth/client";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";

/**
 * Tweestapsverificatie instellen. De QR-code en herstelcodes worden éénmalig en alleen
 * aan de accounthouder zelf getoond; ze worden nergens gelogd of opgeslagen in de browser.
 */
export function TweeStapsInstellen() {
  const router = useRouter();
  const [stap, setStap] = useState<"wachtwoord" | "scannen">("wachtwoord");
  const [qr, setQr] = useState<string | null>(null);
  const [herstelcodes, setHerstelcodes] = useState<string[]>([]);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function start(formData: FormData) {
    setBezig(true);
    setFout(null);
    const { data, error } = await authClient.twoFactor.enable({
      password: String(formData.get("wachtwoord") ?? ""),
    });
    setBezig(false);
    if (error || !data || !("totpURI" in data)) {
      setFout("Wachtwoord onjuist.");
      return;
    }
    setQr(await QRCode.toDataURL(data.totpURI, { margin: 1, width: 240 }));
    setHerstelcodes(data.backupCodes);
    setStap("scannen");
  }

  async function bevestig(formData: FormData) {
    setBezig(true);
    setFout(null);
    const { error } = await authClient.twoFactor.verifyTotp({ code: String(formData.get("code") ?? "") });
    setBezig(false);
    if (error) {
      setFout("Code onjuist. Controleer de tijd op je telefoon en probeer opnieuw.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  if (stap === "wachtwoord") {
    return (
      <form action={start} className="flex w-full flex-col gap-4">
        <p className="text-muted-foreground">
          Voor jou is tweestapsverificatie verplicht. Bevestig eerst je wachtwoord.
        </p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="wachtwoord">Wachtwoord</Label>
          <Input id="wachtwoord" name="wachtwoord" type="password" autoComplete="current-password" required />
        </div>
        <Foutmelding tekst={fout} />
        <Button type="submit" size="lg" disabled={bezig}>
          Verder
        </Button>
      </form>
    );
  }

  return (
    <form action={bevestig} className="flex w-full flex-col gap-4">
      <p className="text-muted-foreground">
        Scan de QR-code met een authenticator-app (bijv. Microsoft Authenticator of Google Authenticator).
      </p>
      {qr && (
        // eslint-disable-next-line @next/next/no-img-element -- data-URL, geen optimalisatie nodig
        <img src={qr} alt="QR-code voor je authenticator-app" className="mx-auto rounded-lg bg-white p-2" width={240} height={240} />
      )}
      <div className="rounded-lg border border-border bg-card p-3">
        <p className="mb-2 font-medium">Herstelcodes — bewaar ze op een veilige plek</p>
        <ul className="grid grid-cols-2 gap-1 font-mono text-sm" data-testid="herstelcodes">
          {herstelcodes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">Code uit je authenticator-app</Label>
        <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
      </div>
      <Foutmelding tekst={fout} />
      <Button type="submit" variant="laatste" size="lg" disabled={bezig}>
        Bevestigen
      </Button>
    </form>
  );
}
