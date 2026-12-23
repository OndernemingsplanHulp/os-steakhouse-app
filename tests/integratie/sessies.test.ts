/**
 * Validatie Better Auth (M0): database-sessies van hooguit 8 uur, intrekken werkt direct,
 * TOTP verplicht vóór er een sessie is.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/kern/auth/auth";
import { maakGebruikerMetWachtwoord } from "@/kern/auth/aanmaken";
import { pool } from "@/kern/db/client";
import { TEST_WACHTWOORD } from "../helpers/testdata";
import { geheimUitUri, totpCode } from "../helpers/totp";
import { legeDatabase } from "../helpers/database";

const NAAM = "Test Sessie Manager";
let gebruikerId: string;

async function inloggen() {
  const { headers, response } = await auth.api.signInUsername({
    body: { username: NAAM, password: TEST_WACHTWOORD },
    returnHeaders: true,
  });
  const cookie = headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return { cookie: new Headers({ cookie }), response };
}

beforeAll(async () => {
  await legeDatabase();
  gebruikerId = await maakGebruikerMetWachtwoord({
    naam: NAAM,
    email: "sessie@voorbeeld.invalid",
    wachtwoord: TEST_WACHTWOORD,
  });
});
afterAll(() => pool.end());

describe("Better Auth-sessies", () => {
  it("weigert een wachtwoord korter dan 8 tekens bij aanmaken", async () => {
    await expect(
      maakGebruikerMetWachtwoord({ naam: "Test Kort", email: "kort@voorbeeld.invalid", wachtwoord: "kort" }),
    ).rejects.toThrow();
  });

  it("sessie duurt 8 uur (stoppen na 30 minuten niets doen: zie gebruikers.test.ts)", async () => {
    const { cookie } = await inloggen();
    const sessie = await auth.api.getSession({ headers: cookie });
    expect(sessie?.user.id).toBe(gebruikerId);
    const resterend = sessie!.session.expiresAt.getTime() - Date.now();
    expect(resterend).toBeGreaterThan(479 * 60_000);
    expect(resterend).toBeLessThanOrEqual(480 * 60_000);
  });

  it("alle sessies van een gebruiker intrekken werkt direct", async () => {
    const { cookie } = await inloggen();
    expect(await auth.api.getSession({ headers: cookie })).not.toBeNull();
    const ctx = await auth.$context;
    await ctx.internalAdapter.deleteUserSessions(gebruikerId);
    expect(await auth.api.getSession({ headers: cookie })).toBeNull();
  });

  it("met TOTP aan geeft wachtwoord alleen geen sessie", async () => {
    const { cookie } = await inloggen();
    const res = await auth.api.enableTwoFactor({ body: { password: TEST_WACHTWOORD }, headers: cookie });
    if (!("totpURI" in res)) throw new Error("Geen TOTP-URI.");
    await auth.api.verifyTOTP({ body: { code: totpCode(geheimUitUri(res.totpURI)) }, headers: cookie });

    const tweede = await inloggen();
    expect(tweede.response).toMatchObject({ twoFactorRedirect: true });
    expect(await auth.api.getSession({ headers: tweede.cookie })).toBeNull();
  });
});
