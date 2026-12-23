import "server-only";
import { createHash } from "node:crypto";
import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { eq, sql } from "drizzle-orm";
import { db } from "@/kern/db/client";
import { gebruiker, inlogPoging } from "@/kern/db/schema";
import { normaliseerNaam } from "./naam";

/** Een sessie duurt nooit langer dan een werkdag; daarna opnieuw inloggen (SPEC §6.4). */
export const SESSIE_SECONDEN = 8 * 60 * 60;
/** Op een computer (gedeeld scherm): uitgelogd na zo lang niets doen. */
export const INACTIEF_MS = 30 * 60_000;
const MAX_POGINGEN = 5;

/**
 * Tweestapsverificatie verplicht voor iedereen? Staat uit tot besluit van de eigenaar (SPEC §13.30).
 * Wie hem al heeft ingesteld, houdt de code bij het inloggen.
 */
export const tweeStapsVerplicht = () => process.env.TWEESTAPS_VERPLICHT === "ja";

const pogingSleutel = (naam: string) => createHash("sha256").update(normaliseerNaam(naam)).digest("hex");
const venster = sql`now() - interval '15 minutes'`;

/** Telt de poging vóór de wachtwoordcontrole, zodat ook gelijktijdige pogingen meetellen. */
async function telPoging(naam: string): Promise<number> {
  await db.delete(inlogPoging).where(sql`${inlogPoging.sinds} < ${venster}`);
  const [rij] = await db
    .insert(inlogPoging)
    .values({ sleutel: pogingSleutel(naam), aantal: 1 })
    .onConflictDoUpdate({ target: inlogPoging.sleutel, set: { aantal: sql`${inlogPoging.aantal} + 1` } })
    .returning({ aantal: inlogPoging.aantal });
  return rij!.aantal;
}

export async function wisPogingen(naam: string): Promise<void> {
  await db.delete(inlogPoging).where(eq(inlogPoging.sleutel, pogingSleutel(naam)));
}

export async function isGeblokkeerd(naam: string): Promise<boolean> {
  const [rij] = await db
    .select({ aantal: inlogPoging.aantal })
    .from(inlogPoging)
    .where(sql`${inlogPoging.sleutel} = ${pogingSleutel(naam)} and ${inlogPoging.sinds} >= ${venster}`);
  return (rij?.aantal ?? 0) >= MAX_POGINGEN;
}

/** Blokkering per account: na 5 foute wachtwoorden een kwartier dicht, ook met het juiste wachtwoord. */
export function accountBlokkade() {
  const naamUit = (body: unknown) => {
    const naam = (body as { username?: unknown } | undefined)?.username;
    return typeof naam === "string" && naam.trim() ? naam : null;
  };
  const matcher = (ctx: { path?: string }) => ctx.path === "/sign-in/username";
  return {
    id: "account-blokkade",
    hooks: {
      before: [
        {
          matcher,
          handler: createAuthMiddleware(async (ctx) => {
            const naam = naamUit(ctx.body);
            if (naam && (await telPoging(naam)) > MAX_POGINGEN) {
              throw new APIError("TOO_MANY_REQUESTS", { message: "Te veel pogingen." });
            }
          }),
        },
      ],
      after: [
        {
          matcher,
          handler: createAuthMiddleware(async (ctx) => {
            const naam = naamUit(ctx.body);
            if (naam && !(ctx.context.returned instanceof Error)) await wisPogingen(naam);
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}

/**
 * Bij elke nieuwe sessie: een uitgezet account komt er nooit in (zelfde melding als een fout wachtwoord),
 * en de sessie duurt hooguit 8 uur. "Niet onthouden" (gedeeld scherm) herkent Better Auth aan een
 * looptijd van een dag; dat wordt hier een sessie die na 30 minuten niets doen stopt.
 */
export async function voorNieuweSessie(sessie: { userId: string; expiresAt: Date }) {
  const [g] = await db.select({ uit: gebruiker.uitgezetOp }).from(gebruiker).where(eq(gebruiker.id, sessie.userId));
  if (!g || g.uit) {
    throw new APIError("UNAUTHORIZED", { code: "INVALID_USERNAME_OR_PASSWORD", message: "Invalid username or password" });
  }
  const einde = Date.now() + SESSIE_SECONDEN * 1000;
  const eigenApparaat = sessie.expiresAt.getTime() <= einde + 60_000;
  return { data: { eigenApparaat, laatstActief: new Date(), expiresAt: new Date(einde) } };
}
