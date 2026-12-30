import Image from "next/image";
import { Melding } from "./melding";

/** Logo + titel voor de inlogschermen. */
export function Merk({ titel }: { titel: string }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <Image src="/os-steakhouse-logo.png" alt="OS Steakhouse" width={120} height={120} priority />
      <h1 className="text-xl font-semibold tracking-wide uppercase">{titel}</h1>
    </div>
  );
}

export function Foutmelding({ tekst }: { tekst: string | null }) {
  if (!tekst) return null;
  return <Melding soort="fout">{tekst}</Melding>;
}
