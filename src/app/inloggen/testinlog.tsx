"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TESTINLOG_NAMEN } from "@/kern/auth/testinlog-namen";
import { Button } from "@/kern/ui/button";
import { Foutmelding } from "@/kern/ui/merk";

/** TIJDELIJK (testfase): met één klik inloggen als testaccount. Weghalen vóór livegang (M5). */
export function TestInlog() {
  const router = useRouter();
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  async function inloggen(naam: string) {
    setBezig(true);
    setFout(null);
    const res = await fetch("/api/auth/testfase/inloggen", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ naam }),
    });
    setBezig(false);
    if (!res.ok) {
      setFout("Testinlog lukt niet. Draai eerst pnpm db:seed.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <section className="flex w-full flex-col gap-3 rounded-xl border border-dashed border-messing/60 p-4">
      <h2 className="text-sm font-medium text-messing">Testfase: inloggen zonder wachtwoord</h2>
      {TESTINLOG_NAMEN.map((naam) => (
        <Button key={naam} type="button" variant="outline" disabled={bezig} onClick={() => inloggen(naam)}>
          Inloggen als {naam}
        </Button>
      ))}
      <Foutmelding tekst={fout} />
    </section>
  );
}
