import "server-only";
import { auth } from "./auth";
import { normaliseerNaam } from "./naam";
import { MIN_WACHTWOORD } from "./wachtwoord";

/**
 * Maakt een gebruiker met wachtwoord via de interne functies van Better Auth (hashing door
 * Better Auth zelf). Alleen voor installatie, seed en tests; uitnodigen volgt in M1.
 */
export async function maakGebruikerMetWachtwoord(invoer: {
  naam: string;
  email: string;
  wachtwoord: string;
}): Promise<string> {
  if (invoer.wachtwoord.length < MIN_WACHTWOORD) throw new Error(`Wachtwoord moet minimaal ${MIN_WACHTWOORD} tekens zijn.`);
  const ctx = await auth.$context;
  const gebruiker = await ctx.internalAdapter.createUser({
    name: invoer.naam,
    email: invoer.email.toLowerCase(),
    username: normaliseerNaam(invoer.naam),
    emailVerified: true,
  }, { method: "admin" });
  await ctx.internalAdapter.linkAccount({
    userId: gebruiker.id,
    providerId: "credential",
    accountId: gebruiker.id,
    password: await ctx.password.hash(invoer.wachtwoord),
  });
  return gebruiker.id;
}
