import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor, username } from "better-auth/plugins";
import { db } from "@/kern/db/client";
import * as schema from "@/kern/db/schema";
import { isGeldigeNaam, normaliseerNaam } from "./naam";
import { testInlog } from "./testinlog";

/**
 * Inloggen via Better Auth (SPEC §6, §9.8). Zo weinig mogelijk eigen logica:
 * - gebruikersnaam + wachtwoord (min. 12 tekens), geen zelfregistratie;
 * - TOTP als tweede factor, met ingebouwde blokkering na herhaalde foute codes;
 * - ingebouwde limiet op inlogpogingen per IP (opgeslagen in de database); blokkering per
 *   account na foute wachtwoorden (SPEC §6.4) volgt in M1 als kleine eigen hook;
 * - database-sessies met inactiviteit-timeout van 30 minuten (glijdend).
 */
export const auth = betterAuth({
  appName: "OS Steakhouse",
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  telemetry: { enabled: false },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      gebruiker: schema.gebruiker,
      sessie: schema.sessie,
      account: schema.account,
      verificatie: schema.verificatie,
      twee_factor: schema.tweeFactor,
      rate_limit: schema.rateLimit,
    },
  }),
  user: { modelName: "gebruiker" },
  account: { modelName: "account" },
  verification: { modelName: "verificatie" },
  session: {
    modelName: "sessie",
    expiresIn: 60 * 30,
    updateAge: 60 * 5,
    // TIJDELIJK (testfase): markeert sessies van de testinlogknop.
    additionalFields: { testInlog: { type: "boolean", defaultValue: false, input: false } },
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    modelName: "rate_limit",
    customRules: {
      "/sign-in/username": { window: 15 * 60, max: 10 },
      "/two-factor/verify-totp": { window: 15 * 60, max: 10 },
    },
  },
  advanced: {
    cookiePrefix: "os",
    // Header met het echte client-IP; alleen zetten als een vertrouwde proxy die header
    // overschrijft (hostingkeuze M5). Zonder: één gedeelde teller per pad (veilig, strenger).
    ...(process.env.AUTH_IP_HEADER
      ? { ipAddress: { ipAddressHeaders: [process.env.AUTH_IP_HEADER] } }
      : {}),
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 60,
      displayUsername: false,
      usernameValidator: isGeldigeNaam,
      usernameNormalization: normaliseerNaam,
    }),
    twoFactor({
      issuer: "OS Steakhouse",
      schema: { twoFactor: { modelName: "twee_factor" } },
      accountLockout: { enabled: true, maxFailedAttempts: 5, durationSeconds: 15 * 60 },
    }),
    // TIJDELIJK (testfase): inloggen zonder wachtwoord; nooit in een productieversie.
    ...(process.env.NODE_ENV !== "production" ? [testInlog()] : []),
    nextCookies(),
  ],
});

export type Sessie = typeof auth.$Infer.Session;
