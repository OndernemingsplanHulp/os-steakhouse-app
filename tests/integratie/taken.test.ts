/**
 * Taken & checklists (M3, SPEC §10.5): afscherming per vestiging (code én RLS), automatisch bewaren
 * per regel zonder elkaar te overschrijven, alleen vandaag, afronden, correctie met reden,
 * beheer van de weeklijst. Testlijsten zijn nep (geen bedrijfsinhoud).
 */
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pool } from "@/kern/db/client";
import { registratie, registratieConcept, registratieFormulierVersie } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import { GeenToegangFout } from "@/kern/rechten";
import { corrigeer, invulGegevens, registratieDetail, vandaag, vestigingFormulieren } from "@/modules/registraties/service";
import { dagIndex, verschuif, type Lijst } from "@/modules/registraties/taken";
import {
  beheerbareLijsten,
  bewaarTaakRegel,
  bewaarTaakToelichting,
  corrigeerTaak,
  importeerLijsten,
  lijstVoorBeheer,
  maakLijst,
  publiceerLijst,
  rondTaakAf,
  takenLijst,
  takenOverzicht,
  takenVestigingen,
  zetLijstInstelling,
  zetLijstVolgorde,
} from "@/modules/registraties/taken-service";
import { maakBasis, type Basis } from "../helpers/database";

const alle = [true, true, true, true, true, true, true];
const leeg = ["", "", "", "", "", "", ""];
const vandaagIdx = () => dagIndex(vandaag());

function def(type: Lijst["type"], regels: { tekst: string; normen?: string[]; dagen?: boolean[] }[], extra: Partial<Lijst> = {}): Lijst {
  return {
    type,
    afdeling: "keuken",
    moment: "sluiting",
    voorMorgen: false,
    instructie: "",
    kolom: "",
    dagen: alle,
    leegJuist: [false, false, false, false, false, false, false],
    regels: regels.map((r, i) => ({ id: `R00${i + 1}`, tekst: r.tekst, normen: r.normen ?? leeg, dagen: r.dagen ?? alle, bron: [`TEST/R00${i + 1}`] })),
    ...extra,
  };
}

const LIJSTEN = (vestiging: string) => ({
  vestiging,
  lijsten: [
    { naam: "Test sluitlijst", volgorde: 10, definitie: def("checklist", [{ tekst: "Test taak 1" }, { tekst: "Test taak 2" }, { tekst: "Test taak 3" }]) },
    {
      naam: "Test bestellijst",
      volgorde: 20,
      definitie: def("bestel", [{ tekst: "Test product", normen: ["5", "5", "5", "5", "5", "5", "5"] }, { tekst: "Test product leeg" }]),
    },
    {
      naam: "Test sauzen",
      volgorde: 30,
      definitie: def("inventaris", [
        { tekst: "Test saus", normen: Array(7).fill("12 kratten") },
        { tekst: "Test saus ruim", normen: Array(7).fill("1 krat ruim vol") },
      ]),
    },
    {
      naam: "Test lege dagkaart",
      volgorde: 40,
      definitie: def("hoeveelheden", [{ tekst: "Test zonder norm" }]),
    },
  ],
});

let b: Basis;
const id: Record<string, string> = {};

async function doel(g: string, code: string, lijstId: string) {
  const d = (await takenLijst(g, code, lijstId))!;
  return { vestigingId: d.vestiging.id, lijstId, versieId: d.lijst.versieId, datum: d.datum };
}

beforeAll(async () => {
  b = await maakBasis();
  expect(await importeerLijsten(b.beheerder, LIJSTEN("HEI"))).toBe(4);
  expect(await importeerLijsten(b.beheerder, LIJSTEN("HEI"))).toBe(0); // idempotent
  expect(await importeerLijsten(b.beheerder, LIJSTEN("HHW"))).toBe(4);
  for (const code of ["HEI", "HHW"]) {
    const o = (await takenOverzicht(b.beheerder, code))!;
    for (const l of o.lijsten) id[`${code} ${l.naam}`] = l.id;
  }
  // Startstand is afvinken uit (SPEC §13.28); deze tests gaan over afvinken, dus aan.
  await zetLijstInstelling(b.beheerder, { ids: Object.values(id), afvinken: true });
});
afterAll(() => pool.end());

describe("navigatie en bereik", () => {
  it("beheerder ziet beide vestigingen, manager alleen de eigen, zonder rol niets", async () => {
    expect((await takenVestigingen(b.beheerder)).map((v) => v.code).sort()).toEqual(["HEI", "HHW"]);
    expect((await takenVestigingen(b.managerHei)).map((v) => v.code)).toEqual(["HEI"]);
    expect(await takenVestigingen(b.zonderRol)).toEqual([]);
  });
  it("manager HHW kan HEI niet openen: overzicht, lijst, en een HEI-lijst via de HHW-url", async () => {
    expect(await takenOverzicht(b.managerHhw, "HEI")).toBeNull();
    expect(await takenLijst(b.managerHhw, "HEI", id["HEI Test sluitlijst"]!)).toBeNull();
    expect(await takenLijst(b.managerHhw, "HHW", id["HEI Test sluitlijst"]!)).toBeNull();
    expect(await takenOverzicht(b.zonderRol, "HEI")).toBeNull();
  });
  it("lijsten verschijnen niet bij Registraties en zijn daar niet te openen", async () => {
    const r = await vestigingFormulieren(b.managerHei, "HEI");
    expect(r!.formulieren).toEqual([]);
    expect(await invulGegevens(b.managerHei, "HEI", id["HEI Test sluitlijst"]!)).toBeNull();
  });
  it("lege dagkaart geeft een melding, de andere lijsten niet", async () => {
    const o = (await takenOverzicht(b.managerHei, "HEI"))!;
    expect(o.lijsten.find((l) => l.naam === "Test lege dagkaart")!.melding).toEqual({ soort: "leeg" });
    expect(o.lijsten.find((l) => l.naam === "Test bestellijst")!.melding).toEqual({ soort: "ontbreekt", aantal: 1 });
    expect(o.lijsten.find((l) => l.naam === "Test sluitlijst")!.melding).toBeNull();
  });
});

describe("automatisch bewaren", () => {
  it("twee mensen vinken elk een andere regel af: beide blijven bewaard, met wie het deed", async () => {
    const d = await doel(b.managerHei, "HEI", id["HEI Test sluitlijst"]!);
    await bewaarTaakRegel(b.managerHei, { ...d, regelId: "R001", waarde: { klaar: true } });
    await bewaarTaakRegel(b.beheerder, { ...d, regelId: "R002", waarde: { klaar: true } });
    await bewaarTaakToelichting(b.managerHei, { ...d, toelichting: "Test toelichting" });
    const l = (await takenLijst(b.managerHei, "HEI", d.lijstId))!;
    expect(l.waarden.regels.R001).toMatchObject({ klaar: true, door: b.managerHei });
    expect(l.waarden.regels.R002).toMatchObject({ klaar: true, door: b.beheerder });
    expect(l.waarden.toelichting).toBe("Test toelichting");
    expect(l.bewerkbaar).toBe(true);
    const o = (await takenOverzicht(b.managerHei, "HEI"))!;
    expect(o.lijsten.find((x) => x.id === d.lijstId)).toMatchObject({ stand: "bezig", klaar: 2, totaal: 3 });
  });
  it("vinkje uitzetten werkt", async () => {
    const d = await doel(b.managerHei, "HEI", id["HEI Test sluitlijst"]!);
    await bewaarTaakRegel(b.managerHei, { ...d, regelId: "R002", waarde: { klaar: false } });
    expect((await takenLijst(b.managerHei, "HEI", d.lijstId))!.waarden.regels.R002).toBeUndefined();
  });
  it("alleen vandaag, alleen bestaande regels, alleen de actuele versie", async () => {
    const d = await doel(b.managerHei, "HEI", id["HEI Test sluitlijst"]!);
    await expect(bewaarTaakRegel(b.managerHei, { ...d, datum: verschuif(d.datum, -1), regelId: "R001", waarde: { klaar: true } })).rejects.toThrow(GebruikersFout);
    await expect(bewaarTaakRegel(b.managerHei, { ...d, regelId: "R999", waarde: { klaar: true } })).rejects.toThrow(GebruikersFout);
    const andere = await doel(b.managerHei, "HEI", id["HEI Test bestellijst"]!);
    await expect(bewaarTaakRegel(b.managerHei, { ...d, versieId: andere.versieId, regelId: "R001", waarde: { klaar: true } })).rejects.toThrow(GebruikersFout);
    // Ongeldige invoer (verkeerd type) wordt door Zod geweigerd.
    await expect(bewaarTaakRegel(b.managerHei, { ...d, regelId: "R001", waarde: { klaar: "ja" } })).rejects.toThrow();
  });
  it("manager HHW kan niet bewaren in een HEI-lijst, ook niet met een verzonnen verzoek", async () => {
    const d = await doel(b.managerHei, "HEI", id["HEI Test sluitlijst"]!);
    await expect(bewaarTaakRegel(b.managerHhw, { ...d, regelId: "R003", waarde: { klaar: true } })).rejects.toThrow(GeenToegangFout);
    const hhw = (await takenVestigingen(b.managerHhw))[0]!;
    await expect(bewaarTaakRegel(b.managerHhw, { ...d, vestigingId: hhw.id, regelId: "R003", waarde: { klaar: true } })).rejects.toThrow(GeenToegangFout);
    await expect(bewaarTaakRegel(b.zonderRol, { ...d, regelId: "R003", waarde: { klaar: true } })).rejects.toThrow(GeenToegangFout);
  });
  it("RLS: manager HHW ziet in SQL geen concepten van HEI en kan er geen maken", async () => {
    const d = await doel(b.managerHei, "HEI", id["HEI Test sluitlijst"]!);
    const alleRijen = await withGebruiker(b.beheerder, (tx) => tx.select().from(registratieConcept));
    expect(alleRijen.some((r) => r.vestigingId === d.vestigingId)).toBe(true);
    const rijen = await withGebruiker(b.managerHhw, (tx) => tx.select().from(registratieConcept));
    expect(rijen.some((r) => r.vestigingId === d.vestigingId)).toBe(false);
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(registratieConcept).values({
          formulierId: id["HEI Test bestellijst"]!,
          formulierVersieId: d.versieId,
          vestigingId: d.vestigingId,
          datum: d.datum,
          waarden: {},
          bijgewerktDoor: b.managerHhw,
        }),
      ),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
  });
});

describe("afronden, correctie en onveranderbaarheid", () => {
  let afgerondId: string;
  it("sauzen: de server rekent Te pompen zelf; handmatig alleen bij een niet-eenduidige norm", async () => {
    const d = await doel(b.managerHei, "HEI", id["HEI Test sauzen"]!);
    await bewaarTaakRegel(b.managerHei, { ...d, regelId: "R001", waarde: { voorraad: 5, tePompen: 99 } });
    await bewaarTaakRegel(b.managerHei, { ...d, regelId: "R002", waarde: { voorraad: 0, tePompen: 1 } });
    const { id: rid } = await rondTaakAf(b.managerHei, d);
    const [r] = await withGebruiker(b.beheerder, (tx) => tx.select().from(registratie).where(eq(registratie.id, rid)));
    expect(r!.uitkomsten).toMatchObject({ tePompen: { R001: 7 } });
    expect((r!.waarden as { regels: Record<string, unknown> }).regels.R001).not.toHaveProperty("tePompen");
    expect((r!.waarden as { regels: Record<string, unknown> }).regels.R002).toMatchObject({ tePompen: 1 });
  });
  it("afronden met open regels mag; concept is weg; daarna is de lijst niet meer bewerkbaar", async () => {
    const d = await doel(b.managerHei, "HEI", id["HEI Test sluitlijst"]!);
    ({ id: afgerondId } = await rondTaakAf(b.managerHei, { ...d, toelichting: "Test reden open" }));
    const l = (await takenLijst(b.managerHei, "HEI", d.lijstId))!;
    expect(l.bewerkbaar).toBe(false);
    expect(l.afgerond?.id).toBe(afgerondId);
    expect(l.waarden).toMatchObject({ regels: { R001: { klaar: true } }, toelichting: "Test reden open" });
    const concepten = await withGebruiker(b.beheerder, (tx) => tx.select().from(registratieConcept).where(eq(registratieConcept.formulierId, d.lijstId)));
    expect(concepten).toEqual([]);
    await expect(rondTaakAf(b.managerHei, d)).rejects.toThrow(GebruikersFout);
    await expect(bewaarTaakRegel(b.managerHei, { ...d, regelId: "R003", waarde: { klaar: true } })).rejects.toThrow(GebruikersFout);
    const o = (await takenOverzicht(b.managerHei, "HEI"))!;
    expect(o.lijsten.find((x) => x.id === d.lijstId)).toMatchObject({ stand: "afgerond", klaar: 1, totaal: 3 });
  });
  it("UPDATE en DELETE op registraties falen voor de app-rol, ook als beheerder", async () => {
    await expect(
      withGebruiker(b.beheerder, (tx) => tx.update(registratie).set({ waarden: {} }).where(eq(registratie.id, afgerondId))),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    await expect(withGebruiker(b.beheerder, (tx) => tx.delete(registratie).where(eq(registratie.id, afgerondId)))).rejects.toMatchObject({
      cause: { code: "42501" },
    });
  });
  it("correctie: reden verplicht; manager HHW mag niet; via Registraties ook niet", async () => {
    await expect(corrigeerTaak(b.managerHei, { vorigeId: afgerondId, regels: {}, reden: " " })).rejects.toThrow();
    await expect(corrigeerTaak(b.managerHhw, { vorigeId: afgerondId, regels: {}, reden: "Test" })).rejects.toThrow(GeenToegangFout);
    await expect(corrigeer(b.managerHei, { vorigeId: afgerondId, waarden: {}, reden: "Test" })).rejects.toThrow(GeenToegangFout);
    expect(await registratieDetail(b.managerHei, afgerondId)).toBeNull();
  });
  it("correctie maakt een nieuwe versie; gewijzigde regels krijgen de corrector, ongewijzigde houden hun uitvoerder", async () => {
    const { id: nieuw } = await corrigeerTaak(b.beheerder, {
      vorigeId: afgerondId,
      regels: { R001: { klaar: true }, R003: { klaar: true } },
      toelichting: "Test reden open",
      reden: "Test correctie",
    });
    const l = (await takenLijst(b.managerHei, "HEI", id["HEI Test sluitlijst"]!))!;
    expect(l.afgerond).toMatchObject({ id: nieuw, gecorrigeerd: { reden: "Test correctie" } });
    expect(l.waarden.regels.R001!.door).toBe(b.managerHei);
    expect(l.waarden.regels.R003!.door).toBe(b.beheerder);
    // Het origineel bestaat nog.
    const rijen = await withGebruiker(b.beheerder, (tx) => tx.select().from(registratie).where(eq(registratie.origineelId, afgerondId)));
    expect(rijen).toHaveLength(2);
    await expect(corrigeerTaak(b.beheerder, { vorigeId: afgerondId, regels: {}, reden: "Test" })).rejects.toThrow(GebruikersFout);
  });
  it("RLS: manager HHW ziet in SQL geen afgeronde lijsten van HEI", async () => {
    const rijen = await withGebruiker(b.managerHhw, (tx) => tx.select({ id: registratie.id }).from(registratie).where(eq(registratie.id, afgerondId)));
    expect(rijen).toEqual([]);
  });
  it("een andere dag is alleen te bekijken", async () => {
    const l = (await takenLijst(b.managerHei, "HEI", id["HEI Test sluitlijst"]!, verschuif(vandaag(), 1)))!;
    expect(l.bewerkbaar).toBe(false);
    expect(l.afgerond).toBeNull();
  });
});

describe("weeklijst beheren", () => {
  it("manager ziet in beheer alleen de lijsten van de eigen vestiging", async () => {
    const r = await beheerbareLijsten(b.managerHhw);
    expect(r.regels.every((x) => x.vestigingNaam === "Heerhugowaard")).toBe(true);
    expect(r.regels).toHaveLength(4);
    expect(await lijstVoorBeheer(b.managerHhw, id["HEI Test sluitlijst"]!)).toBeNull();
  });
  it("manager HEI publiceert; afgeronde lijsten houden hun versie; Leeg is juist haalt de melding weg", async () => {
    const lijstId = id["HEI Test lege dagkaart"]!;
    const huidig = (await lijstVoorBeheer(b.managerHei, lijstId))!;
    const leegJuist = alle.map((_, d) => d === vandaagIdx());
    const definitie = { ...huidig.definitie, leegJuist, regels: huidig.definitie.regels.map((r) => ({ ...r, bron: [] })) };
    expect(await publiceerLijst(b.managerHei, lijstId, { naam: "Test lege dagkaart", definitie, basisVersie: 1 })).toEqual({ versienummer: 2 });
    const opnieuw = (await lijstVoorBeheer(b.managerHei, lijstId))!;
    expect(opnieuw.definitie.regels[0]!.bron).toEqual(["TEST/R001"]); // bron-ID's blijven bewaard
    const o = (await takenOverzicht(b.managerHei, "HEI"))!;
    expect(o.lijsten.find((l) => l.id === lijstId)!.melding).toBeNull();
    // Gelijktijdig bewerken: verouderde basisversie wordt geweigerd.
    await expect(publiceerLijst(b.managerHei, lijstId, { naam: "x", definitie, basisVersie: 1 })).rejects.toThrow(GebruikersFout);
  });
  it("manager HHW kan HEI-lijsten niet aanpassen, ook niet direct in SQL", async () => {
    const lijstId = id["HEI Test sluitlijst"]!;
    const huidig = (await lijstVoorBeheer(b.beheerder, lijstId))!;
    await expect(publiceerLijst(b.managerHhw, lijstId, { naam: "x", definitie: huidig.definitie, basisVersie: huidig.versie.nummer })).rejects.toThrow(
      GeenToegangFout,
    );
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(registratieFormulierVersie).values({ formulierId: lijstId, versienummer: 99, naam: "x", definitie: huidig.definitie, gepubliceerdDoor: b.managerHhw }),
      ),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    const n = await withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update registratie_formulier set naam = 'x' where id = ${lijstId}`));
    expect(n.rowCount).toBe(0);
  });
  it("alleen de beheerder mag importeren", async () => {
    await expect(importeerLijsten(b.managerHei, LIJSTEN("HEI"))).rejects.toThrow(GeenToegangFout);
  });
});

describe("afvinken aan/uit (SPEC §13.28)", () => {
  it("een nieuwe lijst start met afvinken uit", async () => {
    const { id: nieuw } = await maakLijst(b.managerHhw, { naam: "Test nieuw", vestigingId: b.hhw, type: "checklist", afdeling: "foh", moment: "opening" });
    const r = (await beheerbareLijsten(b.managerHhw)).regels.find((x) => x.id === nieuw)!;
    expect(r.afvinken).toBe(false);
    expect(r.verborgen).toBe(false);
  });
  it("uit: vinkjes worden niet bewaard, invulvelden wel; afronden kan niet", async () => {
    const sluit = id["HHW Test sluitlijst"]!;
    const bestel = id["HHW Test bestellijst"]!;
    await zetLijstInstelling(b.managerHhw, { ids: [sluit, bestel], afvinken: false });
    try {
      await bewaarTaakRegel(b.managerHhw, { ...(await doel(b.managerHhw, "HHW", sluit)), regelId: "R002", waarde: { klaar: true } });
      expect((await takenLijst(b.managerHhw, "HHW", sluit))!.waarden.regels.R002).toBeUndefined();
      await bewaarTaakRegel(b.managerHhw, { ...(await doel(b.managerHhw, "HHW", bestel)), regelId: "R001", waarde: { bestel: "3 dozen" } });
      const l = (await takenLijst(b.managerHhw, "HHW", bestel))!;
      expect(l.waarden.regels.R001?.bestel).toBe("3 dozen");
      expect(l.lijst.afvinken).toBe(false);
      await expect(rondTaakAf(b.managerHhw, await doel(b.managerHhw, "HHW", bestel))).rejects.toThrow(GebruikersFout);
      const o = (await takenOverzicht(b.managerHhw, "HHW"))!;
      expect(o.lijsten.find((x) => x.id === sluit)?.afvinken).toBe(false);
    } finally {
      await zetLijstInstelling(b.beheerder, { ids: [sluit, bestel], afvinken: true });
    }
  });
  it("manager mag alleen lijsten van de eigen vestiging omzetten, ook niet in SQL", async () => {
    const hei = id["HEI Test sluitlijst"]!;
    await expect(zetLijstInstelling(b.managerHhw, { ids: [hei], afvinken: false })).rejects.toThrow(GeenToegangFout);
    await expect(zetLijstInstelling(b.managerHhw, { ids: [id["HHW Test sluitlijst"]!, hei], verborgen: true })).rejects.toThrow(GeenToegangFout);
    await expect(zetLijstInstelling(b.zonderRol, { ids: [hei], afvinken: false })).rejects.toThrow(GeenToegangFout);
    const n = await withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update registratie_formulier set afvinken = false, verborgen = true where id = ${hei}`));
    expect(n.rowCount).toBe(0);
    expect((await takenLijst(b.beheerder, "HEI", hei))!.lijst).toMatchObject({ afvinken: true, verborgen: false });
  });
});

describe("verbergen van lijsten (SPEC §13.28)", () => {
  it("verborgen lijst: manager ziet hem niet en kan hem niet openen of invullen; beheerder wel", async () => {
    const lijst = id["HHW Test sauzen"]!;
    const d = await doel(b.managerHhw, "HHW", lijst);
    await zetLijstInstelling(b.beheerder, { ids: [lijst], verborgen: true });
    try {
      expect((await takenOverzicht(b.managerHhw, "HHW"))!.lijsten.map((l) => l.id)).not.toContain(lijst);
      expect(await takenLijst(b.managerHhw, "HHW", lijst)).toBeNull();
      await expect(bewaarTaakRegel(b.managerHhw, { ...d, regelId: "R001", waarde: { voorraad: 2 } })).rejects.toThrow(GeenToegangFout);
      await expect(rondTaakAf(b.managerHhw, d)).rejects.toThrow(GeenToegangFout);
      const beheer = (await takenOverzicht(b.beheerder, "HHW"))!.lijsten.find((l) => l.id === lijst);
      expect(beheer?.verborgen).toBe(true);
      expect((await takenLijst(b.beheerder, "HHW", lijst))!.lijst.verborgen).toBe(true);
      // In beheer blijft hij zichtbaar voor de manager, om terug te zetten.
      expect((await beheerbareLijsten(b.managerHhw)).regels.find((r) => r.id === lijst)?.verborgen).toBe(true);
    } finally {
      await zetLijstInstelling(b.managerHhw, { ids: [lijst], verborgen: false });
    }
    expect(await takenLijst(b.managerHhw, "HHW", lijst)).not.toBeNull();
  });
});

describe("volgorde en afvinken in bulk (Beheer)", () => {
  it("manager zet lijsten van de eigen vestiging op volgorde; het overzicht volgt", async () => {
    const [a, c] = [id["HHW Test sluitlijst"]!, id["HHW Test sauzen"]!];
    await zetLijstVolgorde(b.managerHhw, [a, c]);
    const volg = (await takenOverzicht(b.managerHhw, "HHW"))!.lijsten.map((l) => l.id);
    expect(volg.indexOf(a)).toBeLessThan(volg.indexOf(c));
    await zetLijstVolgorde(b.managerHhw, [c, a]);
    const terug = (await takenOverzicht(b.managerHhw, "HHW"))!.lijsten.map((l) => l.id);
    expect(terug.indexOf(c)).toBeLessThan(terug.indexOf(a));
  });

  it("mag niet: andere vestiging, gemengde vestigingen of zonder rol", async () => {
    await expect(zetLijstVolgorde(b.managerHhw, [id["HEI Test sluitlijst"]!])).rejects.toThrow(GeenToegangFout);
    await expect(zetLijstVolgorde(b.beheerder, [id["HHW Test sauzen"]!, id["HEI Test sauzen"]!])).rejects.toThrow(GeenToegangFout);
    await expect(zetLijstVolgorde(b.zonderRol, [id["HHW Test sauzen"]!])).rejects.toThrow(GeenToegangFout);
  });

  it("afvinken voor meerdere lijsten tegelijk; manager niet voor een andere vestiging", async () => {
    const ids = [id["HHW Test sauzen"]!, id["HHW Test bestellijst"]!];
    await zetLijstInstelling(b.managerHhw, { ids, afvinken: false });
    const regels = (await beheerbareLijsten(b.managerHhw)).regels.filter((r) => ids.includes(r.id));
    expect(regels.map((r) => r.afvinken)).toEqual([false, false]);
    await zetLijstInstelling(b.managerHhw, { ids, afvinken: true });
    await expect(zetLijstInstelling(b.managerHhw, { ids: [ids[0]!, id["HEI Test sauzen"]!], afvinken: false })).rejects.toThrow(GeenToegangFout);
    expect((await beheerbareLijsten(b.beheerder)).regels.find((r) => r.id === id["HEI Test sauzen"])?.afvinken).toBe(true);
  });

  it("dagkaart: de groep bepaalt wat wordt bewaard; een andere vestiging komt er niet bij", async () => {
    const basis = def("dagkaart", [{ tekst: "Test taak" }, { tekst: "Test product", normen: Array(7).fill("5") }]);
    const definitie: Lijst = {
      ...basis,
      groepen: [
        { id: "TAAK", naam: "Test taken", notitie: "", type: "checklist" },
        { id: "BEST", naam: "Test bestellen", notitie: "", type: "bestel", kant: "rechts" },
      ],
      regels: basis.regels.map((r, i) => ({ ...r, groep: i ? "BEST" : "TAAK" })),
    };
    await importeerLijsten(b.beheerder, { vestiging: "HHW", lijsten: [{ naam: "Test dagkaart", aliassen: ["Test dagkaarten"], volgorde: 50, definitie }] });
    const kaart = (await takenOverzicht(b.managerHhw, "HHW"))!.lijsten.find((l) => l.naam === "Test dagkaart")!;
    await zetLijstInstelling(b.beheerder, { ids: [kaart.id], afvinken: true });
    const d = await doel(b.managerHhw, "HHW", kaart.id);
    await bewaarTaakRegel(b.managerHhw, { ...d, regelId: "R001", waarde: { klaar: true, bestel: "hoort hier niet" } });
    await bewaarTaakRegel(b.managerHhw, { ...d, regelId: "R002", waarde: { klaar: true, bestel: "3 dozen" } });
    const l = (await takenLijst(b.managerHhw, "HHW", kaart.id))!;
    expect(l.waarden.regels.R001).toMatchObject({ klaar: true });
    expect(l.waarden.regels.R001).not.toHaveProperty("bestel");
    expect(l.waarden.regels.R002).toMatchObject({ bestel: "3 dozen" });
    expect(l.waarden.regels.R002).not.toHaveProperty("klaar");
    // Mag niet: manager van een andere vestiging.
    expect(await takenLijst(b.managerHei, "HHW", kaart.id)).toBeNull();
    await expect(bewaarTaakRegel(b.managerHei, { ...d, regelId: "R001", waarde: { klaar: true } })).rejects.toThrow(GeenToegangFout);
  });
});
