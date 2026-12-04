import "server-only";
import type { BetterAuthPlugin, User } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod";
import { normaliseerNaam } from "./naam";
import { TESTINLOG_NAMEN } from "./testinlog-namen";

/**
 * TIJDELIJK (testfase, op verzoek): inloggen met één klik als testaccount, zonder wachtwoord
 * en zonder TOTP. Wordt alleen geladen buiten productie (zie auth.ts) en weigert in productie
 * ook zelf. Weghalen vóór de livegang (M5).
 */
export function testInlog() {
  return {
    id: "testinlog",
    endpoints: {
      testInloggen: createAuthEndpoint(
        "/testfase/inloggen",
        { method: "POST", body: z.object({ naam: z.enum(TESTINLOG_NAMEN) }) },
        async (ctx) => {
          if (process.env.NODE_ENV === "production") throw new APIError("NOT_FOUND");
          const user = await ctx.context.adapter.findOne<User>({
            model: "user",
            where: [{ field: "username", value: normaliseerNaam(ctx.body.naam) }],
          });
          if (!user) throw new APIError("NOT_FOUND", { message: "Testaccount ontbreekt. Draai pnpm db:seed." });
          const session = await ctx.context.internalAdapter.createSession(user.id, false, { testInlog: true }, true);
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ ok: true });
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
