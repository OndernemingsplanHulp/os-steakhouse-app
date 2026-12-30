"use client";
import Link from "next/link";
import type { ErrorInfo } from "next/error";
import { Button, buttonVariants } from "./button";
import { TITEL } from "./kop";

/** Onverwachte fout: opnieuw proberen of terug. Toont nooit de fout zelf, alleen de code uit het serverlogboek. */
export function Foutscherm({ error, retry }: ErrorInfo) {
  const code = (error as { digest?: string } | null)?.digest;
  return (
    <main role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <h1 className={TITEL}>Er ging iets mis</h1>
      <p className="max-w-md text-muted-foreground">
        Dit scherm kon niet worden geladen. Probeer het opnieuw. Blijft het misgaan, controleer dan je internetverbinding of vraag een beheerder.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={retry}>
          Probeer opnieuw
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Naar het startscherm
        </Link>
      </div>
      {code && <p className="text-sm text-muted-foreground">Foutcode: {code}</p>}
    </main>
  );
}
