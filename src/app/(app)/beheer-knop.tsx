import Link from "next/link";
import { vereisGebruiker } from "@/kern/auth/sessie";
import { magIetsBeheren } from "@/kern/rechten";
import { mijnToewijzingen } from "@/kern/rechten/eigen";
import { buttonVariants } from "@/kern/ui/button";

/**
 * "Beheer" rechtsboven, overal hetzelfde: op het startscherm naar alle onderdelen, op een
 * overzicht direct naar het beheer van dat onderdeel. Alleen voor wie iets mag beheren; de
 * beheerschermen controleren hun rechten zelf.
 */
export async function BeheerKnop({ href = "/beheer" }: { href?: string }) {
  const gebruiker = await vereisGebruiker();
  if (!magIetsBeheren(await mijnToewijzingen(gebruiker.id))) return null;
  return (
    <Link href={href} className={buttonVariants({ variant: "tekst" })}>
      Beheer
    </Link>
  );
}
