/** Accounts beheren: wat een beheerder mag en vooral wat niet mag (SPEC §3, §4.3, §6.4). */
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/kern/auth/auth";
import { apiGebruiker } from "@/kern/auth/sessie";
import { db, pool } from "@/kern/db/client";
import { gebruiker, gebruikerRol, logboek, sessie, verificatie } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import * as g from "@/kern/gebruikers/service";
import { GeenToegangFout } from "@/kern/rechten";
import { POST } from "@/app/api/auth/[...all]/route";
import { maakBasis, type Basis } from "../helpers/database";
import { TEST_WACHTWOORD } from "../helpers/testdata";

let b: Basis;
beforeEach(async () => {
  b = await maakBasis();
});
afterAll(() => pool.end());

const NIEUW = () => ({ naam: "Test Nieuw Account", email: "nieuw@voorbeeld.invalid", rol: "vestigingsmanager" as const, vestigingId: b.hhw });
const tokenUit = (link: string) => link.split("/").pop()!;

async function inloggen(naam: string, wachtwoord = TEST_WACHTWOORD, rememberMe = false) {
  const { headers } = await auth.api.signInUsername({ body: { username: naam, password: wachtwoord, rememberMe }, returnHeaders: true });
  const cookie = headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return new Request("http://localhost/", { headers: { cookie } });
}
const binnen = async (r: Request) => "gebruiker" in (await apiGebruiker(r));
async function actiefAccount(invoer = NIEUW()) {
  const n = await g.maakGebruiker(b.beheerder, invoer);
  await g.kiesWachtwoord(tokenUit(n.link), TEST_WACHTWOORD);
  return n;
}
const status = async (id: string) => (await g.gebruikersOverzicht(b.beheerder))!.gebruikers.find((x) => x.id === id)!.status;

describe("aanmaken en wachtwoord kiezen", () => {
  it("beheerder maakt manager; die kiest zelf een wachtwoord en logt in", async () => {
    const n = await g.maakGebruiker(b.beheerder, NIEUW());
    expect(await status(n.id)).toBe("wacht");
    await expect(inloggen(n.naam)).rejects.toThrow();
    expect(await g.linkGebruiker(tokenUit(n.link))).toEqual({ id: n.id, naam: n.naam });
    await g.kiesWachtwoord(tokenUit(n.link), TEST_WACHTWOORD);
    expect(await status(n.id)).toBe("actief");
    expect(await binnen(await inloggen(n.naam))).toBe(true);
  });

  it("link werkt één keer, verloopt, en een nieuwe link maakt de oude ongeldig", async () => {
    const n = await g.maakGebruiker(b.beheerder, NIEUW());
    const tweede = await g.maakWachtwoordLink(b.beheerder, n.id);
    await expect(g.kiesWachtwoord(tokenUit(n.link), TEST_WACHTWOORD)).rejects.toThrow(/werkt niet meer/);
    await g.kiesWachtwoord(tokenUit(tweede.link), TEST_WACHTWOORD);
    await expect(g.kiesWachtwoord(tokenUit(tweede.link), "Ander-wachtwoord-123")).rejects.toThrow(/werkt niet meer/);
    const derde = await g.maakWachtwoordLink(b.beheerder, n.id);
    await db.update(verificatie).set({ expiresAt: new Date(Date.now() - 1000) });
    await expect(g.kiesWachtwoord(tokenUit(derde.link), "Ander-wachtwoord-123")).rejects.toThrow(/werkt niet meer/);
  });

  it("de link staat alleen als hash in de database; te kort of eigen naam wordt geweigerd", async () => {
    const n = await g.maakGebruiker(b.beheerder, NIEUW());
    const token = tokenUit(n.link);
    expect(JSON.stringify(await db.select().from(verificatie))).not.toContain(token);
    await expect(g.kiesWachtwoord(token, "kort")).rejects.toThrow(/8 tekens/);
    await expect(g.kiesWachtwoord(token, "Welkom2026")).rejects.toThrow(/makkelijk/);
    await expect(g.kiesWachtwoord(token, "test nieuw account 1")).rejects.toThrow(/eigen naam/);
    expect(await g.linkGebruiker(token)).not.toBeNull();
  });

  it("nieuw wachtwoord beëindigt bestaande sessies", async () => {
    const n = await actiefAccount();
    const oud = await inloggen(n.naam);
    await g.kiesWachtwoord(tokenUit((await g.maakWachtwoordLink(b.beheerder, n.id)).link), "Ander-wachtwoord-123");
    expect(await binnen(oud)).toBe(false);
  });

  it("dubbele naam (ook andere schrijfwijze), dubbel e-mailadres en manager zonder vestiging geweigerd", async () => {
    await g.maakGebruiker(b.beheerder, NIEUW());
    await expect(g.maakGebruiker(b.beheerder, { ...NIEUW(), naam: "TEST  nieuw áccount", email: "x@voorbeeld.invalid" })).rejects.toThrow(/naam bestaat al/);
    await expect(g.maakGebruiker(b.beheerder, { ...NIEUW(), naam: "Test Anders" })).rejects.toThrow(/e-mailadres/);
    await expect(g.maakGebruiker(b.beheerder, { ...NIEUW(), vestigingId: null })).rejects.toThrow();
    await expect(g.maakGebruiker(b.beheerder, { ...NIEUW(), rol: "medewerker" as never })).rejects.toThrow();
  });
});

describe("mag niet", () => {
  it("manager en gebruiker zonder rol kunnen niets met accounts", async () => {
    for (const wie of [b.managerHhw, b.zonderRol]) {
      expect(await g.gebruikersOverzicht(wie)).toBeNull();
      for (const poging of [
        () => g.maakGebruiker(wie, NIEUW()),
        () => g.wijzigGebruiker(wie, wie, { ...NIEUW(), rol: "org_beheerder", vestigingId: null }),
        () => g.maakWachtwoordLink(wie, b.beheerder),
        () => g.zetGebruikerAan(wie, b.managerHei, false),
        () => g.hefBlokkadeOp(wie, b.managerHei),
        () => g.resetTweeStaps(wie, b.beheerder),
      ]) {
        await expect(poging()).rejects.toThrow(GeenToegangFout);
      }
    }
    expect(await db.select().from(verificatie)).toHaveLength(0);
  });

  it("database: manager kan zichzelf geen rol geven", async () => {
    await expect(
      withGebruiker(b.managerHhw, (tx) => tx.insert(gebruikerRol).values({ gebruikerId: b.managerHhw, rol: "org_beheerder" })),
    ).rejects.toThrow();
  });

  it("eigen rol wijzigen of eigen account uitzetten kan niet; eigen naam wel", async () => {
    const zelf = { naam: "Test Beheerder Nieuw", email: "b@voorbeeld.invalid", rol: "org_beheerder" as const, vestigingId: null };
    await expect(g.wijzigGebruiker(b.beheerder, b.beheerder, { ...zelf, rol: "vestigingsmanager", vestigingId: b.hhw })).rejects.toThrow(/eigen rol/);
    await expect(g.zetGebruikerAan(b.beheerder, b.beheerder, false)).rejects.toThrow(/jezelf niet uitzetten/);
    await g.wijzigGebruiker(b.beheerder, b.beheerder, zelf);
  });

  it("twee beheerders die elkaar tegelijk uitzetten: er blijft er altijd één over", async () => {
    const twee = await actiefAccount({ ...NIEUW(), rol: "org_beheerder" as never, vestigingId: null as never });
    const uitkomst = await Promise.allSettled([g.zetGebruikerAan(b.beheerder, twee.id, false), g.zetGebruikerAan(twee.id, b.beheerder, false)]);
    expect(uitkomst.filter((u) => u.status === "fulfilled")).toHaveLength(1);
    const over = await db.select().from(gebruiker).where(sql`${gebruiker.id} in (${b.beheerder}, ${twee.id}) and ${gebruiker.uitgezetOp} is null`);
    expect(over).toHaveLength(1);
  });

  it("van buiten zijn alleen de gebruikte inlogroutes bereikbaar", async () => {
    for (const pad of ["update-user", "sign-in/email", "reset-password", "change-password", "is-username-available", "two-factor/disable", "sign-up/email"]) {
      const r = await POST(new Request(`http://localhost:3000/api/auth/${pad}`, { method: "POST", body: "{}" }));
      expect(r.status, pad).toBe(404);
    }
  });
});

describe("uitzetten en wijzigen", () => {
  it("uitgezet: meteen uitgelogd, niet meer inloggen, geen link; weer aanzetten kan", async () => {
    const n = await actiefAccount();
    const req = await inloggen(n.naam);
    const { link } = await g.maakWachtwoordLink(b.beheerder, n.id);
    await g.zetGebruikerAan(b.beheerder, n.id, false);
    expect(await binnen(req)).toBe(false);
    await expect(inloggen(n.naam)).rejects.toMatchObject({ body: { code: "INVALID_USERNAME_OR_PASSWORD" } });
    expect(await g.linkGebruiker(tokenUit(link))).toBeNull();
    await expect(g.maakWachtwoordLink(b.beheerder, n.id)).rejects.toThrow(/staat uit/);
    await g.zetGebruikerAan(b.beheerder, n.id, true);
    expect(await binnen(await inloggen(n.naam))).toBe(true);
  });

  it("andere vestiging geldt meteen", async () => {
    const n = await actiefAccount();
    await g.wijzigGebruiker(b.beheerder, n.id, { ...NIEUW(), vestigingId: b.hei });
    const rollen = await withGebruiker(n.id, (tx) => tx.select({ v: gebruikerRol.vestigingId }).from(gebruikerRol).where(eq(gebruikerRol.gebruikerId, n.id)));
    expect(rollen).toEqual([{ v: b.hei }]);
  });
});

describe("blokkade per account", () => {
  it("na 5 foute wachtwoorden dicht, ook met het juiste; beheerder heft op", async () => {
    const n = await actiefAccount();
    for (let i = 0; i < 5; i++) await expect(inloggen(n.naam, `Fout-wachtwoord-${i}`)).rejects.toMatchObject({ status: "UNAUTHORIZED" });
    await expect(inloggen(" test NIEUW account")).rejects.toMatchObject({ status: "TOO_MANY_REQUESTS" });
    expect(await status(n.id)).toBe("geblokkeerd");
    await g.hefBlokkadeOp(b.beheerder, n.id);
    expect(await binnen(await inloggen(n.naam))).toBe(true);
  });

  it("goed inloggen zet de teller op nul; een onbekende naam gedraagt zich hetzelfde", async () => {
    const n = await actiefAccount();
    for (let ronde = 0; ronde < 2; ronde++) {
      for (let i = 0; i < 4; i++) await expect(inloggen(n.naam, "Fout-wachtwoord-x")).rejects.toThrow();
      await inloggen(n.naam);
    }
    for (let i = 0; i < 5; i++) await expect(inloggen("Test Bestaat Niet")).rejects.toMatchObject({ status: "UNAUTHORIZED" });
    await expect(inloggen("Test Bestaat Niet")).rejects.toMatchObject({ status: "TOO_MANY_REQUESTS" });
  });
});

describe("hoe lang ingelogd", () => {
  const zetStil = (minuten: number) => db.update(sessie).set({ laatstActief: new Date(Date.now() - minuten * 60_000) });

  it("gedeeld scherm: na 30 minuten niets doen uitgelogd, bij gebruik niet", async () => {
    const n = await actiefAccount();
    const req = await inloggen(n.naam);
    await zetStil(29);
    expect(await binnen(req)).toBe(true);
    await zetStil(31);
    expect(await binnen(req)).toBe(false);
    expect(await db.select().from(sessie)).toHaveLength(0);
  });

  it("eigen apparaat: blijft ingelogd, maar nooit langer dan 8 uur", async () => {
    const n = await actiefAccount();
    const req = await inloggen(n.naam, TEST_WACHTWOORD, true);
    await zetStil(120);
    expect(await binnen(req)).toBe(true);
    const [s] = await db.select().from(sessie);
    expect(s!.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(8 * 3_600_000);
    await db.update(sessie).set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await binnen(req)).toBe(false);
  });
});

describe("tweestapsverificatie", () => {
  it("staat standaard uit en is met één instelling verplicht te maken", async () => {
    const n = await actiefAccount();
    const req = await inloggen(n.naam);
    expect(await binnen(req)).toBe(true);
    vi.stubEnv("TWEESTAPS_VERPLICHT", "ja");
    const res = await apiGebruiker(req);
    vi.unstubAllEnvs();
    expect("antwoord" in res && res.antwoord.status).toBe(403);
  });
});

describe("logboek", () => {
  it("legt wijzigingen vast zonder geheimen; alleen beheerder leest; niemand wijzigt", async () => {
    const n = await actiefAccount();
    const lees = (wie: string) => withGebruiker(wie, (tx) => tx.select().from(logboek));
    const regels = await lees(b.beheerder);
    expect(regels.map((r) => r.actie).sort()).toEqual(["account aangemaakt", "wachtwoord ingesteld"]);
    expect(JSON.stringify(regels)).not.toContain(tokenUit(n.link));
    expect(await lees(b.managerHhw)).toHaveLength(0);
    await expect(withGebruiker(b.beheerder, (tx) => tx.update(logboek).set({ actie: "x" }))).rejects.toThrow();
    await expect(withGebruiker(b.beheerder, (tx) => tx.delete(logboek))).rejects.toThrow();
    await expect(withGebruiker(b.managerHhw, (tx) => tx.insert(logboek).values({ door: b.beheerder, actie: "x" }))).rejects.toThrow();
  });
});
