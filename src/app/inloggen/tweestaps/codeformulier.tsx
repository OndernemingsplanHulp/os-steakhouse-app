"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/kern/auth/client";
import { Button } from "@/kern/ui/button";
import { Input } from "@/kern/ui/input";
import { Label } from "@/kern/ui/label";
import { Foutmelding } from "@/kern/ui/merk";

export function Codeformulier() {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function controleer(formData: FormData) {
    setBezig(true);
    setFout(null);
    const { error } = await authClient.twoFactor.verifyTotp({ code: String(formData.get("code") ?? "") });
    setBezig(false);
    if (error) {
      setFout(
        error.status === 429 || error.status === 423
          ? "Te veel foute codes. Probeer het over een kwartier opnieuw."
          : "Code onjuist of verlopen. Log opnieuw in als dit blijft gebeuren.",
      );
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form action={controleer} className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">Code uit je authenticator-app</Label>
        <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
      </div>
      <Foutmelding tekst={fout} />
      <Button type="submit" variant="laatste" size="lg" disabled={bezig}>
        {bezig ? "Bezig…" : "Bevestigen"}
      </Button>
    </form>
  );
}
