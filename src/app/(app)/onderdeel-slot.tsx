import type { ReactNode } from "react";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { magOnderdeel, type Tegel } from "@/kern/tegels";
import { NietGevonden } from "@/kern/ui/niet-gevonden";
import { Werkbalk } from "./werkbalk";

/** Verborgen onderdeel (SPEC §13.29): voor die rol ook via een directe link niet te openen. */
export async function OnderdeelSlot({ tegel, inBeheer, children }: { tegel: Tegel; inBeheer?: boolean; children: ReactNode }) {
  const gebruiker = await vereisGebruiker();
  if (await magOnderdeel(gebruiker.id, tegel)) return children;
  return (
    <>
      <Werkbalk terug={inBeheer ? "/beheer" : "/"} app={inBeheer ? "/" : undefined} />
      <NietGevonden />
    </>
  );
}
