import Link from "next/link";
import { buttonVariants } from "@/kern/ui/button";

/** Melding voor een pagina die niet bestaat of waar je geen toegang toe hebt (bewust niet te onderscheiden). */
export function NietGevonden() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <p className="text-sm font-medium tracking-widest text-primary">404</p>
      <h1 className="text-2xl font-semibold">Pagina niet gevonden</h1>
      <p className="max-w-md text-muted-foreground">
        Deze pagina bestaat niet (meer) of je hebt er geen toegang toe.
      </p>
      <Link href="/" className={buttonVariants()}>
        Naar het startscherm
      </Link>
    </main>
  );
}
