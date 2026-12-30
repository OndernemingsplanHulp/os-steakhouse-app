/**
 * Registraties (M3): afscherming per vestiging (code én RLS), onveranderbare registraties,
 * correctie met reden, concept → afronden, formulierversies, beheer door beheerder en manager.
 */
import { and, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pool } from "@/kern/db/client";
import { registratie, registratieConcept, registratieFormulier, registratieFormulierVersie } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import { GeenToegangFout } from "@/kern/rechten";
import {
  beheerbareFormulieren,
  corrigeer,
  formulierOverzicht,
  formulierVoorBeheer,
  installeerStandaardFormulieren,
  invulGegevens,
  maakFormulier,
  publiceerFormulier,
  registratieDetail,
  registratieVestigingen,
  registratieVerwijzingen,
  rondAf,
  slaConceptOp,
  vandaag,
  verwijderConcept,
  vestigingFormulieren,
  zetFormulierGearchiveerd,
  zetFormulierVerborgen,
} from "@/modules/registraties/service";
import { maakBasis, type Basis } from "../helpers/database";

let b: Basis;
let fohHei: string;
let kasHei: string;
let fohHhw: string;
let kasHhw: string;

async function formulier(g: string, code: string, naam: string) {
  const r = await vestigingFormulieren(g, code);
  return r!.formulieren.find((f) => f.naam === naam)!.id;
}

async function invoer(g: string, code: string, formulierId: string, waarden: unknown, datum = vandaag()) {
  const d = (await invulGegevens(g, code, formulierId, datum))!;
  return { vestigingId: d.vestiging.id, formulierId, versieId: d.versieId, datum, waarden };
}

const gisteren = () => {
  const d = new Date(`${vandaag()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

beforeAll(async () => {
  b = await maakBasis();
  expect(await installeerStandaardFormulieren(b.beheerder)).toBe(4);
  expect(await installeerStandaardFormulieren(b.beheerder)).toBe(0); // idempotent
  fohHei = await formulier(b.beheerder, "HEI", "FOH-logboek");
  kasHei = await formulier(b.beheerder, "HEI", "Kastelling");
  fohHhw = await formulier(b.beheerder, "HHW", "FOH-logboek");
  kasHhw = await formulier(b.beheerder, "HHW", "Kastelling");
});
afterAll(() => pool.end());

describe("navigatie en bereik", () => {
  it("beheerder ziet beide vestigingen, manager alleen de eigen", async () => {
    expect((await registratieVestigingen(b.beheerder)).map((v) => v.code).sort()).toEqual(["HEI", "HHW"]);
    expect((await registratieVestigingen(b.managerHhw)).map((v) => v.code)).toEqual(["HHW"]);
    expect(await registratieVestigingen(b.zonderRol)).toEqual([]);
  });
  it("elke vestiging heeft FOH-logboek en Kastelling", async () => {
    const r = await vestigingFormulieren(b.managerHei, "hei");
    expect(r!.formulieren.map((f) => f.naam)).toEqual(["FOH-logboek", "Kastelling"]);
  });
  it("manager HHW kan HEI niet openen (tegels, overzicht, invullen)", async () => {
    expect(await vestigingFormulieren(b.managerHhw, "HEI")).toBeNull();
    expect(await formulierOverzicht(b.managerHhw, "HEI", fohHei)).toBeNull();
    expect(await invulGegevens(b.managerHhw, "HEI", fohHei)).toBeNull();
    // Formulier van HEI via de URL van HHW: ook niet.
    expect(await invulGegevens(b.managerHhw, "HHW", fohHei)).toBeNull();
  });
  it("HHW-voertuigen zijn leeg (niet verzonnen), HEI heeft de vijf van het formulier", async () => {
    const hei = (await invulGegevens(b.managerHei, "HEI", fohHei))!;
    const hhw = (await invulGegevens(b.managerHhw, "HHW", fohHhw))!;
    const autos = (d: typeof hei) => d.definitie.secties[1]!.velden[0]!;
    expect(autos(hei)).toMatchObject({ voertuigen: ["Auto 1", "Auto 2", "Auto 3", "Auto 4", "Peugeot"] });
    expect(autos(hhw)).toMatchObject({ voertuigen: [] });
  });
});

describe("concept en afronden", () => {
  it("concept bewaren mag onvolledig, wordt bijgewerkt en is zichtbaar op de tegel", async () => {
    await slaConceptOp(b.managerHei, await invoer(b.managerHei, "HEI", fohHei, { eters: ["Test Eter A"] }));
    await slaConceptOp(b.managerHei, await invoer(b.managerHei, "HEI", fohHei, { eters: ["Test Eter A", "Test Eter B"] }));
    const d = (await invulGegevens(b.managerHei, "HEI", fohHei))!;
    expect(d.waarden).toEqual({ eters: ["Test Eter A", "Test Eter B"] });
    const tegels = (await vestigingFormulieren(b.managerHei, "HEI"))!;
    expect(tegels.formulieren.find((f) => f.id === fohHei)!.vandaag).toBe("concept");
  });

  it("afronden zonder verplicht veld wordt geweigerd; daarna lukt het en is het concept weg", async () => {
    await expect(rondAf(b.managerHei, await invoer(b.managerHei, "HEI", fohHei, { eters: ["Test Eter A"] }))).rejects.toThrow(/Naam/);
    const { id } = await rondAf(
      b.managerHei,
      await invoer(b.managerHei, "HEI", fohHei, {
        naam: "Test Leidinggevende",
        autos: { "Auto 1": ["Test Bezorger A"] },
        eters: ["Test Eter A"],
        verspilling: [{ naam: "Spareribs", aantal: 2 }],
        notities: [{ soort: "Klacht", tekst: "Testklacht" }],
      }),
    );
    const d = (await invulGegevens(b.managerHei, "HEI", fohHei))!;
    expect(d.afgerondId).toBe(id);
    expect(d.concept).toBeNull();
    expect(d.namen).toEqual(expect.arrayContaining(["Test Bezorger A", "Test Eter A"]));
  });

  it("tweede registratie op dezelfde dag wordt geweigerd", async () => {
    await expect(
      rondAf(b.managerHei, await invoer(b.managerHei, "HEI", fohHei, { naam: "Test Tweede" })),
    ).rejects.toBeInstanceOf(GebruikersFout);
    await expect(slaConceptOp(b.managerHei, await invoer(b.managerHei, "HEI", fohHei, {}))).rejects.toBeInstanceOf(GebruikersFout);
  });

  it("datum in de toekomst wordt geweigerd", async () => {
    const i = await invoer(b.managerHei, "HEI", kasHei, { naam: "X", omzet: 0 });
    await expect(rondAf(b.managerHei, { ...i, datum: "2999-01-01" })).rejects.toThrow(/toekomst/);
  });

  it("manager HHW kan niet invullen voor HEI, ook niet met een direct verzonnen verzoek", async () => {
    const i = await invoer(b.managerHei, "HEI", kasHei, { naam: "X", omzet: 100 }, gisteren());
    await expect(rondAf(b.managerHhw, i)).rejects.toBeInstanceOf(GeenToegangFout);
    await expect(slaConceptOp(b.managerHhw, i)).rejects.toBeInstanceOf(GeenToegangFout);
  });

  it("kastelling: de server rekent zelf en bewaart de uitkomsten", async () => {
    const { id } = await rondAf(
      b.managerHhw,
      await invoer(b.managerHhw, "HHW", kasHhw, {
        naam: "Test Leidinggevende",
        telling: { 5000: 4 },
        startsaldo: 15000,
        omzet: 10000,
        paynl: 1000,
      }),
    );
    const d = (await registratieDetail(b.managerHhw, id))!;
    expect(d.gevraagd.uitkomsten).toMatchObject({ contantGeld: 5000, resultaat: 4000, fooi: 0 });
  });
});

describe("automatisch bewaren", () => {
  const dag = "2020-02-01";
  const concepten = () =>
    withGebruiker(b.beheerder, (tx) =>
      tx.select().from(registratieConcept).where(and(eq(registratieConcept.formulierId, fohHei), eq(registratieConcept.datum, dag))),
    );
  const bewaar = async (g: string, waarden: unknown, basis: Date | null) =>
    slaConceptOp(g, { ...(await invoer(b.managerHei, "HEI", fohHei, waarden, dag)), basis });
  const gelukt = (r: Awaited<ReturnType<typeof slaConceptOp>>) => {
    if (r.botsing) throw new Error("Onverwachte botsing");
    return r;
  };

  it("openen maakt geen concept aan", async () => {
    expect((await invulGegevens(b.managerHei, "HEI", fohHei, dag))!.concept).toBeNull();
    expect(await concepten()).toHaveLength(0);
  });

  it("gelijktijdig voor het eerst bewaren: één concept, de ander krijgt een botsing", async () => {
    const r = await Promise.all([bewaar(b.managerHei, { naam: "Test A" }, null), bewaar(b.beheerder, { naam: "Test B" }, null)]);
    expect(r.filter((x) => x.botsing)).toHaveLength(1);
    const rijen = await concepten();
    expect(rijen).toHaveLength(1);
    expect(r.find((x) => x.botsing)!.botsing!.waarden).toEqual(rijen[0]!.waarden);
  });

  it("voortbouwen op de laatste stand lukt; op een oude stand wordt niets overschreven, ook niet bij afronden", async () => {
    const begin = (await invulGegevens(b.managerHei, "HEI", fohHei, dag))!.concept!.bijgewerktOp;
    await new Promise((r) => setTimeout(r, 5));
    const { bijgewerktOp } = gelukt(await bewaar(b.managerHei, { naam: "Test C" }, begin));
    expect((await bewaar(b.beheerder, { naam: "Test D" }, begin)).botsing).toMatchObject({ waarden: { naam: "Test C" }, bijgewerktOp });
    await expect(
      rondAf(b.beheerder, { ...(await invoer(b.beheerder, "HEI", fohHei, { naam: "Test D" }, dag)), basis: begin }),
    ).rejects.toThrow(/intussen gewijzigd/);
    expect((await concepten()).map((c) => c.waarden)).toEqual([{ naam: "Test C" }]);
  });

  it("manager HHW kan het concept van HEI niet wijzigen of weggooien, ook niet in SQL", async () => {
    const { bijgewerktOp } = (await concepten())[0]!;
    await expect(bewaar(b.managerHhw, { naam: "Gekaapt" }, bijgewerktOp)).rejects.toBeInstanceOf(GeenToegangFout);
    // Formulier van HEI onder de eigen vestiging: ook niet.
    const i = await invoer(b.managerHei, "HEI", fohHei, { naam: "Gekaapt" }, dag);
    await expect(slaConceptOp(b.managerHhw, { ...i, vestigingId: b.hhw, basis: null })).rejects.toBeInstanceOf(GeenToegangFout);
    await expect(verwijderConcept(b.managerHhw, { vestigingId: b.hei, formulierId: fohHei, datum: dag })).rejects.toBeInstanceOf(GeenToegangFout);
    const n = await withGebruiker(b.managerHhw, (tx) => tx.update(registratieConcept).set({ waarden: {} }).where(eq(registratieConcept.formulierId, fohHei)).returning());
    expect(n).toHaveLength(0);
    expect((await concepten())[0]!.waarden).toEqual({ naam: "Test C" });
  });

  it("nieuwe formulierversie: het concept blijft te bewaren, afronden vraagt eerst opnieuw laden", async () => {
    const oud = await invoer(b.managerHei, "HEI", fohHei, { naam: "Test E" }, dag);
    const { bijgewerktOp } = (await concepten())[0]!;
    const f = (await formulierVoorBeheer(b.managerHei, fohHei))!;
    await publiceerFormulier(b.managerHei, fohHei, { naam: "FOH-logboek", definitie: f.definitie, basisVersie: f.versie.nummer });
    const r = gelukt(await slaConceptOp(b.managerHei, { ...oud, basis: bijgewerktOp }));
    expect(r.verouderd).toBe(true);
    expect((await invulGegevens(b.managerHei, "HEI", fohHei, dag))!.waarden).toEqual({ naam: "Test E" });
    await expect(rondAf(b.managerHei, { ...oud, basis: r.bijgewerktOp })).rejects.toThrow(/intussen gewijzigd/);
    // Een versie van een ander formulier of onbekende velden: geweigerd.
    const kas = await invoer(b.managerHei, "HEI", kasHei, {}, dag);
    await expect(slaConceptOp(b.managerHei, { ...oud, versieId: kas.versieId, basis: r.bijgewerktOp })).rejects.toBeInstanceOf(GeenToegangFout);
    await expect(slaConceptOp(b.managerHei, { ...oud, waarden: { onbekend: 1 }, basis: r.bijgewerktOp })).rejects.toThrow();
  });

  it("een afgeronde registratie is niet via de bewaaractie te wijzigen", async () => {
    const basis = (await concepten())[0]!.bijgewerktOp;
    const { id } = await rondAf(b.managerHei, { ...(await invoer(b.managerHei, "HEI", fohHei, { naam: "Test Klaar" }, dag)), basis });
    for (const g of [b.managerHei, b.beheerder]) {
      await expect(bewaar(g, { naam: "Test Later" }, basis)).rejects.toThrow(/al een registratie afgerond/);
      await expect(bewaar(g, { naam: "Test Later" }, null)).rejects.toThrow(/al een registratie afgerond/);
    }
    expect((await registratieDetail(b.managerHei, id))!.gevraagd.waarden).toEqual({ naam: "Test Klaar" });
    expect(await concepten()).toHaveLength(0);
  });
});

describe("terugkijken, correctie en onveranderbaarheid", () => {
  let id: string;
  beforeAll(async () => {
    ({ id } = await rondAf(
      b.managerHei,
      await invoer(b.managerHei, "HEI", kasHei, { naam: "Test Leidinggevende", omzet: 50000, telling: { 5000: 10 } }, gisteren()),
    ));
  });

  it("manager HEI vindt de registratie terug; manager HHW niet", async () => {
    const o = (await formulierOverzicht(b.managerHei, "HEI", kasHei))!;
    expect(o.regels.map((r) => r.id)).toContain(id);
    expect(await registratieDetail(b.managerHhw, id)).toBeNull();
  });

  it("correctie zonder reden wordt geweigerd; met reden komt er een versie bij en blijft het origineel", async () => {
    await expect(corrigeer(b.managerHei, { vorigeId: id, waarden: { naam: "Test", omzet: 50100 }, reden: " " })).rejects.toThrow();
    await expect(
      corrigeer(b.managerHhw, { vorigeId: id, waarden: { naam: "Test", omzet: 50100 }, reden: "Typfout" }),
    ).rejects.toBeInstanceOf(GeenToegangFout);
    const nieuw = await corrigeer(b.managerHei, {
      vorigeId: id,
      waarden: { naam: "Test Leidinggevende", omzet: 50100, telling: { 5000: 10 } },
      reden: "Omzet verkeerd overgenomen",
    });
    const d = (await registratieDetail(b.managerHei, nieuw.id))!;
    expect(d.versies).toHaveLength(2);
    expect(d.versies[0]!.wijzigingen).toEqual([{ label: expect.stringMatching(/omzet/), oud: "€ 500,00", nieuw: "€ 501,00" }]);
    expect(d.versies[1]!.waarden).toMatchObject({ omzet: 50000 });
    // Een oude versie opnieuw corrigeren kan niet (geen vertakkingen).
    await expect(
      corrigeer(b.managerHei, { vorigeId: id, waarden: { naam: "X", omzet: 1 }, reden: "Nog een" }),
    ).rejects.toBeInstanceOf(GebruikersFout);
    const o = (await formulierOverzicht(b.managerHei, "HEI", kasHei))!;
    expect(o.regels.filter((r) => r.origineelId === id)).toHaveLength(1);
    expect(o.regels.find((r) => r.origineelId === id)!.gecorrigeerd).toBe(true);
  });

  it("UPDATE en DELETE op registraties falen voor de app-rol, ook als beheerder", async () => {
    await expect(
      withGebruiker(b.beheerder, (tx) => tx.update(registratie).set({ waarden: {} }).where(sql`true`)),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(withGebruiker(b.beheerder, (tx) => tx.delete(registratie))).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(
      withGebruiker(b.beheerder, (tx) => tx.update(registratieFormulierVersie).set({ naam: "x" }).where(sql`true`)),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
  });

  it("RLS: manager HHW ziet in SQL geen registraties van HEI", async () => {
    const rijen = await withGebruiker(b.managerHhw, (tx) => tx.select({ v: registratie.vestigingId }).from(registratie));
    expect(rijen.length).toBeGreaterThan(0);
    expect(rijen.every((r) => r.v === b.hhw)).toBe(true);
  });

  it("RLS: manager HHW kan in SQL geen registratie voor HEI toevoegen", async () => {
    const [v] = await withGebruiker(b.beheerder, (tx) =>
      tx.select().from(registratieFormulierVersie).where(sql`formulier_id = ${kasHei}`),
    );
    const nieuw = crypto.randomUUID();
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(registratie).values({
          id: nieuw,
          origineelId: nieuw,
          formulierId: kasHei,
          formulierVersieId: v!.id,
          vestigingId: b.hei,
          datum: "2020-01-01",
          waarden: {},
          ingevuldDoor: b.managerHhw,
        }),
      ),
    ).rejects.toThrow();
  });
});

describe("formulieren beheren", () => {
  it("manager ziet alleen formulieren van de eigen vestiging in beheer", async () => {
    const r = await beheerbareFormulieren(b.managerHhw);
    expect(r.regels.map((x) => x.id).sort()).toEqual([fohHhw, kasHhw].sort());
    expect(r.magAlgemeen).toBe(false);
    expect(await formulierVoorBeheer(b.managerHhw, fohHei)).toBeNull();
  });

  it("manager past het eigen FOH-logboek aan; oude registraties houden hun versie", async () => {
    const { id: reg } = await rondAf(
      b.managerHhw,
      await invoer(b.managerHhw, "HHW", fohHhw, { naam: "Test Leidinggevende" }, gisteren()),
    );
    const f = (await formulierVoorBeheer(b.managerHhw, fohHhw))!;
    const def = structuredClone(f.definitie);
    const autos = def.secties[1]!.velden[0]!;
    if (autos.type === "voertuigen") autos.voertuigen = ["Test Auto 1"];
    def.secties[0]!.velden.push({ sleutel: "weer", type: "tekst", label: "Weer", verplicht: false });
    await publiceerFormulier(b.managerHhw, fohHhw, { naam: "FOH-logboek", definitie: def, basisVersie: f.versie.nummer });
    // Tegelijk publiceren op dezelfde basis: geweigerd.
    await expect(
      publiceerFormulier(b.managerHhw, fohHhw, { naam: "FOH-logboek", definitie: def, basisVersie: f.versie.nummer }),
    ).rejects.toBeInstanceOf(GebruikersFout);
    const nu = (await invulGegevens(b.managerHhw, "HHW", fohHhw))!;
    expect(nu.definitie.secties[0]!.velden.map((v) => v.label)).toContain("Weer");
    const oud = (await registratieDetail(b.managerHhw, reg))!;
    expect(oud.gevraagd.formulierVersie.nummer).toBe(1);
    expect(oud.gevraagd.definitie.secties[0]!.velden.map((v) => v.label)).not.toContain("Weer");
  });

  it("manager HHW kan HEI-formulieren niet aanpassen, ook niet direct in SQL", async () => {
    const f = (await formulierVoorBeheer(b.beheerder, fohHei))!;
    await expect(
      publiceerFormulier(b.managerHhw, fohHei, { naam: "Gekaapt", definitie: f.definitie, basisVersie: f.versie.nummer }),
    ).rejects.toBeInstanceOf(GeenToegangFout);
    await expect(zetFormulierGearchiveerd(b.managerHhw, fohHei, true)).rejects.toBeInstanceOf(GeenToegangFout);
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(registratieFormulierVersie).values({
          formulierId: fohHei,
          versienummer: 99,
          naam: "Gekaapt",
          definitie: f.definitie,
          gepubliceerdDoor: b.managerHhw,
        }),
      ),
    ).rejects.toThrow();
    const n = await withGebruiker(b.managerHhw, (tx) =>
      tx.update(registratieFormulier).set({ naam: "Gekaapt" }).where(sql`id = ${fohHei}`).returning(),
    );
    expect(n).toHaveLength(0);
  });

  it("algemeen formulier: alleen de beheerder maakt het; managers zien het wel bij hun vestiging", async () => {
    await expect(maakFormulier(b.managerHhw, { naam: "Test algemeen", vestigingId: null })).rejects.toBeInstanceOf(GeenToegangFout);
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(registratieFormulier).values({ naam: "x", vestigingId: null, aangemaaktDoor: b.managerHhw }),
      ),
    ).rejects.toThrow();
    const { id } = await maakFormulier(b.beheerder, { naam: "Test algemeen", vestigingId: null });
    expect((await vestigingFormulieren(b.managerHhw, "HHW"))!.formulieren.map((f) => f.id)).toContain(id);
    expect(await formulierVoorBeheer(b.managerHhw, id)).toBeNull();
    // Manager maakt wel een formulier voor de eigen vestiging, niet voor een andere.
    await expect(maakFormulier(b.managerHhw, { naam: "Test HEI", vestigingId: b.hei })).rejects.toBeInstanceOf(GeenToegangFout);
    const eigen = await maakFormulier(b.managerHhw, { naam: "Test HHW eigen", vestigingId: b.hhw });
    await zetFormulierGearchiveerd(b.managerHhw, eigen.id, true);
    expect((await vestigingFormulieren(b.managerHhw, "HHW"))!.formulieren.map((f) => f.id)).not.toContain(eigen.id);
  });

  it("rekenvelden van een kastelling kunnen niet weg, ook niet door de beheerder", async () => {
    const f = (await formulierVoorBeheer(b.beheerder, kasHei))!;
    const def = structuredClone(f.definitie);
    def.secties[3]!.velden = def.secties[3]!.velden.filter((v) => v.sleutel !== "omzet");
    await expect(
      publiceerFormulier(b.beheerder, kasHei, { naam: "Kastelling", definitie: def, basisVersie: f.versie.nummer }),
    ).rejects.toThrow(/kan niet weg/);
  });

  it("een nieuw formulier kan geen berekend veld krijgen", async () => {
    const { id } = await maakFormulier(b.beheerder, { naam: "Test zonder berekening", vestigingId: b.hei });
    const f = (await formulierVoorBeheer(b.beheerder, id))!;
    const def = structuredClone(f.definitie);
    def.secties[0]!.velden.push({ sleutel: "x", type: "berekend", label: "Fooi", uitkomst: "fooi" });
    await expect(
      publiceerFormulier(b.beheerder, id, { naam: "Test zonder berekening", definitie: def, basisVersie: 1 }),
    ).rejects.toThrow(/ontwikkelstap/);
  });
});

describe("verwijzingen vanuit het handboek", () => {
  it("bevatten de oude namen en alleen vestigingen binnen bereik; hernoemen behoudt de oude naam", async () => {
    const f = (await formulierVoorBeheer(b.beheerder, kasHhw))!;
    await publiceerFormulier(b.beheerder, kasHhw, { naam: "Kasopmaak", definitie: f.definitie, basisVersie: f.versie.nummer });
    const v = await registratieVerwijzingen(b.managerHhw);
    const kas = v.find((x) => x.url.endsWith(kasHhw))!;
    expect(kas.namen).toEqual(expect.arrayContaining(["Kasopmaak", "Kastelling", "Kastellingsformulier"]));
    expect(v.some((x) => x.url.includes("/hei/"))).toBe(false);
  });
});

describe("verbergen van formulieren (SPEC §13.28)", () => {
  it("verborgen formulier: manager ziet het niet en kan niet invullen, terugkijken of corrigeren; beheerder wel", async () => {
    const i = await invoer(b.managerHhw, "HHW", fohHhw, {});
    const [eerder] = await withGebruiker(b.beheerder, (tx) => tx.select().from(registratie).where(eq(registratie.formulierId, fohHhw)).limit(1));
    await zetFormulierVerborgen(b.beheerder, { ids: [fohHhw], verborgen: true });
    try {
      expect((await vestigingFormulieren(b.managerHhw, "HHW"))!.formulieren.map((f) => f.id)).not.toContain(fohHhw);
      expect(await invulGegevens(b.managerHhw, "HHW", fohHhw)).toBeNull();
      expect(await formulierOverzicht(b.managerHhw, "HHW", fohHhw)).toBeNull();
      await expect(slaConceptOp(b.managerHhw, i)).rejects.toThrow(GeenToegangFout);
      expect((await registratieVerwijzingen(b.managerHhw)).some((v) => v.url.endsWith(fohHhw))).toBe(false);
      if (eerder) expect(await registratieDetail(b.managerHhw, eerder.id)).toBeNull();
      expect((await vestigingFormulieren(b.beheerder, "HHW"))!.formulieren.map((f) => f.id)).toContain(fohHhw);
      expect(await invulGegevens(b.beheerder, "HHW", fohHhw)).not.toBeNull();
      expect((await beheerbareFormulieren(b.managerHhw)).regels.find((r) => r.id === fohHhw)?.verborgen).toBe(true);
    } finally {
      await zetFormulierVerborgen(b.managerHhw, { ids: [fohHhw], verborgen: false });
    }
    expect(await invulGegevens(b.managerHhw, "HHW", fohHhw)).not.toBeNull();
  });
  it("manager mag alleen formulieren van de eigen vestiging verbergen, ook niet in SQL", async () => {
    await expect(zetFormulierVerborgen(b.managerHhw, { ids: [fohHei], verborgen: true })).rejects.toThrow(GeenToegangFout);
    await expect(zetFormulierVerborgen(b.zonderRol, { ids: [fohHhw], verborgen: true })).rejects.toThrow(GeenToegangFout);
    const n = await withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update registratie_formulier set verborgen = true where id = ${fohHei}`));
    expect(n.rowCount).toBe(0);
    expect(await invulGegevens(b.managerHei, "HEI", fohHei)).not.toBeNull();
  });
});
