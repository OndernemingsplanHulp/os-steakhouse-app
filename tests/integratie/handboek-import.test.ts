/**
 * Handboekimport (M2, SPEC §10.1.1): Word-koppen → hoofdstukken en pagina's, vestiging uit de
 * kop, signaleringen, herimport werkt bij zonder dubbele pagina's, alleen beheerders, en een
 * mislukte import laat het handboek ongewijzigd. Alle inhoud is nep.
 */
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pool } from "@/kern/db/client";
import { handboekHoofdstuk, handboekPagina } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import type { Opslag } from "@/kern/opslag";
import { GeenToegangFout } from "@/kern/rechten";
import {
  bevestigImport,
  importOverzicht,
  importVoorbeeld,
  publiceerImport,
  type ImportKeuzes,
} from "@/modules/handboek/import/service";
import {
  hoofdstukMetPaginas,
  paginaBeheer,
  paginaWeergave,
  publiceer,
  slaPaginaOp,
  versies,
} from "@/modules/handboek/service";
import { maakBasis, type Basis } from "../helpers/database";
import { maakDocx, NEP_PNG, type Blok } from "../helpers/docx";

const opslag: Opslag & { bestanden: Map<string, Uint8Array> } = {
  bestanden: new Map(),
  async bewaar(_tx, s, d) {
    this.bestanden.set(s, d);
  },
  async lees(_tx, s) {
    return this.bestanden.get(s)!;
  },
};

// Testhandboek v1: twee hoofdstukken, algemene en vestigingspagina's, tabel, afbeelding, lijst,
// een kop met twee vestigingen, een redactienotitie en een lege sectie.
const v1: Blok[] = [
  { tekst: "Testhandboek (titelblad)" },
  { kop: 1, tekst: "Testhoofdstuk keuken" },
  { tekst: "Inleiding van het testhoofdstuk." },
  { kop: 2, tekst: "Testpagina bakken" },
  { tekst: "Bak de testfriet drie minuten op testtemperatuur." },
  { kop: 3, tekst: "Testtussenkop" },
  { lijst: ["Testpunt een", "Testpunt twee"] },
  { kop: 3, tekst: "Testinstructie sauzen – Heiloo" },
  { tekst: "Alleen voor de testvestiging Heiloo: vul de testbakjes." },
  { afbeelding: NEP_PNG },
  { kop: 3, tekst: "Afsluiting algemeen" },
  { tekst: "Deze testtekst hoort weer bij de algemene pagina." },
  { kop: 2, tekst: "Testpagina tabel" },
  {
    tabel: [
      ["Testkolom", "Testwaarde"],
      ["Testrij", "42"],
    ],
  },
  { tekst: "<<Nog te beoordelen: testnotitie>>" },
  { kop: 2, tekst: "Testpagina leeg" },
  { kop: 1, tekst: "Testhoofdstuk balie" },
  { kop: 2, tekst: "Testpagina sluiten Heerhugowaard" },
  { tekst: "Sluit de testkassa van de testvestiging Heerhugowaard af met de testprocedure." },
  { kop: 2, tekst: "Testpagina Heiloo en Heerhugowaard" },
  { tekst: "Een kop met twee vestigingen." },
  { kop: 2, tekst: "Testpagina verdwijnt later" },
  { tekst: "Deze testpagina staat niet meer in versie twee van het testdocument." },
  { kop: 2, tekst: "Testpagina wordt hernoemd" },
  {
    tekst:
      "Deze testpagina over het testrooster heeft veel testwoorden zodat de gelijkenis goed werkt bij hernoemen en aanpassen van de testinhoud.",
  },
];

const bestand = (blokken: Blok[], naam = "testhandboek.docx") => ({
  naam,
  data: maakDocx(blokken),
});

let b: Basis;

async function importeer(blokken: Blok[], keuzes: ImportKeuzes = {}) {
  const f = bestand(blokken);
  const voorbeeld = await importVoorbeeld(b.beheerder, f, keuzes);
  const resultaat = await bevestigImport(b.beheerder, f, keuzes, voorbeeld.controlesom, opslag);
  return { voorbeeld, resultaat };
}

/** Telt als beheerder (die ziet alles); zo werkt RLS mee en is "niets veranderd" echt gecontroleerd. */
async function tellingen() {
  return withGebruiker(b.beheerder, async (tx) => {
    const r = await tx.execute(sql`select (select count(*) from handboek_pagina)::int as paginas,
        (select count(*) from handboek_versie)::int as versies,
        (select count(*) from handboek_hoofdstuk)::int as hoofdstukken,
        (select count(*) from handboek_bijlage)::int as bijlagen,
        (select count(*) from handboek_import)::int as importen`);
    return r.rows[0] as {
      paginas: number;
      versies: number;
      hoofdstukken: number;
      bijlagen: number;
      importen: number;
    };
  });
}

async function paginaOpTitel(titel: string) {
  return withGebruiker(b.beheerder, async (tx) => {
    const [p] = await tx.select().from(handboekPagina).where(eq(handboekPagina.titel, titel));
    return p;
  });
}

const tweeVestigingen = (v: Awaited<ReturnType<typeof importVoorbeeld>>) =>
  v.regels.find((r) => r.titel === "Testpagina Heiloo en Heerhugowaard")!.ref;

beforeAll(async () => {
  b = await maakBasis();
});
afterAll(() => pool.end());

describe("voorbeeld", () => {
  it("herkent hoofdstukken, pagina's, vestiging uit de kop en signaleringen", async () => {
    const v = await importVoorbeeld(b.beheerder, bestand(v1));
    expect(v.hoofdstukken.map((h) => [h.naam, h.nieuw])).toEqual([
      ["Testhoofdstuk keuken", true],
      ["Testhoofdstuk balie", true],
    ]);
    expect(v.regels.map((r) => [r.titel, r.vestigingNaam, r.soort])).toEqual([
      ["Testhoofdstuk keuken", null, "nieuw"],
      ["Testpagina bakken", null, "nieuw"],
      ["Testinstructie sauzen – Heiloo", "Heiloo", "nieuw"],
      ["Testpagina tabel", null, "nieuw"],
      ["Testpagina leeg", null, "nieuw"],
      ["Testpagina sluiten Heerhugowaard", "Heerhugowaard", "nieuw"],
      ["Testpagina Heiloo en Heerhugowaard", null, "bereik-kiezen"],
      ["Testpagina verdwijnt later", null, "nieuw"],
      ["Testpagina wordt hernoemd", null, "nieuw"],
    ]);
    const regel = (t: string) => v.regels.find((r) => r.titel === t)!;
    expect(regel("Testpagina tabel").aantalTabellen).toBe(1);
    expect(regel("Testpagina tabel").signaleringen).toContain("Bevat een redactienotitie (<<…>>).");
    expect(regel("Testinstructie sauzen – Heiloo").aantalAfbeeldingen).toBe(1);
    expect(regel("Testpagina leeg").leeg).toBe(true);
    expect(
      regel("Testpagina Heiloo en Heerhugowaard")
        .bereikOpties.map((o) => o.naam)
        .sort(),
    ).toEqual(["Heerhugowaard", "Heiloo"]);
    // De algemene tekst ná de Heiloo-tussenkop blijft op de algemene pagina.
    expect(regel("Testpagina bakken").fragment).toContain("hoort weer bij de algemene pagina");
    expect(regel("Testinstructie sauzen – Heiloo").fragment).not.toContain("algemene pagina");
    expect(v.signaleringen).toContain(
      "Tekst vóór het eerste hoofdstuk (zoals het titelblad) is niet geïmporteerd.",
    );
    expect(v.blokkades).toEqual([
      'Kies voor wie de pagina "Testpagina Heiloo en Heerhugowaard" geldt.',
    ]);
  });

  it("verandert niets in het handboek", async () => {
    const voor = await tellingen();
    await importVoorbeeld(b.beheerder, bestand(v1));
    expect(await tellingen()).toEqual(voor);
  });

  it("weigert een import zolang er een keuze openstaat", async () => {
    const f = bestand(v1);
    const v = await importVoorbeeld(b.beheerder, f);
    await expect(bevestigImport(b.beheerder, f, {}, v.controlesom, opslag)).rejects.toThrow(
      GebruikersFout,
    );
    expect((await tellingen()).paginas).toBe(0);
  });

  it("weigert iets anders dan een Word-bestand", async () => {
    await expect(
      importVoorbeeld(b.beheerder, { naam: "lijst.pdf", data: new Uint8Array([1]) }),
    ).rejects.toThrow();
    await expect(
      importVoorbeeld(b.beheerder, { naam: "kapot.docx", data: new Uint8Array([1, 2, 3]) }),
    ).rejects.toThrow(GebruikersFout);
  });
});

describe("rechten", () => {
  it("alleen een beheerder mag een voorbeeld maken, importeren en publiceren", async () => {
    for (const g of [b.managerHhw, b.managerHei, b.zonderRol]) {
      await expect(importVoorbeeld(g, bestand(v1))).rejects.toThrow(GeenToegangFout);
      await expect(bevestigImport(g, bestand(v1), {}, "0".repeat(64), opslag)).rejects.toThrow(
        GeenToegangFout,
      );
      await expect(publiceerImport(g, true)).rejects.toThrow(GeenToegangFout);
      await expect(importOverzicht(g)).rejects.toThrow(GeenToegangFout);
    }
  });

  it("de database (RLS) laat een manager geen import vastleggen of lezen", async () => {
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.execute(
          sql`insert into handboek_import (bestandsnaam, samenvatting, door) values ('x.docx', '{}', ${b.managerHhw})`,
        ),
      ),
    ).rejects.toThrow();
    const rijen = await withGebruiker(b.managerHhw, (tx) =>
      tx.execute(sql`select * from handboek_import`),
    );
    expect(rijen.rows).toHaveLength(0);
  });
});

describe("eerste import", () => {
  let keuzes: ImportKeuzes;

  it("maakt hoofdstukken en conceptpagina's aan, algemene inhoud één keer", async () => {
    const v = await importVoorbeeld(b.beheerder, bestand(v1));
    keuzes = { bereik: { [tweeVestigingen(v)]: "algemeen" } };
    const { resultaat } = await importeer(v1, keuzes);
    expect(resultaat).toMatchObject({ aangemaakt: 9, bijgewerkt: 0, nieuweHoofdstukken: 2 });

    const algemeen = await paginaOpTitel("Testpagina bakken");
    expect(algemeen!.vestigingId).toBeNull();
    expect(algemeen!.gepubliceerdeVersieId).toBeNull(); // niets automatisch gepubliceerd
    expect((await paginaOpTitel("Testinstructie sauzen – Heiloo"))!.vestigingId).toBe(b.hei);
    expect((await paginaOpTitel("Testpagina sluiten Heerhugowaard"))!.vestigingId).toBe(b.hhw);
    expect((await paginaOpTitel("Testpagina Heiloo en Heerhugowaard"))!.vestigingId).toBeNull();

    // Inhoud: tussenkop (Kop 3 → kop niveau 2), lijst, tabel en afbeelding uit onze opslag.
    const w = await paginaBeheer(b.beheerder, algemeen!.id);
    const json = JSON.stringify(w!.versie.inhoud);
    expect(
      w!.versie.inhoud.content!.some((n) => n.type === "heading" && n.attrs?.level === 2),
    ).toBe(true);
    expect(json).toContain('"bulletList"');
    const tabel = await paginaBeheer(b.beheerder, (await paginaOpTitel("Testpagina tabel"))!.id);
    expect(JSON.stringify(tabel!.versie.inhoud)).toContain('"table"');
    const heiloo = await paginaBeheer(
      b.beheerder,
      (await paginaOpTitel("Testinstructie sauzen – Heiloo"))!.id,
    );
    expect(JSON.stringify(heiloo!.versie.inhoud)).toMatch(
      /"src":"\/api\/handboek\/bestanden\/[0-9a-f-]{36}"/,
    );
    expect(opslag.bestanden.size).toBe(1);
  });

  it("dezelfde import nog eens doet niets en maakt geen dubbele pagina's", async () => {
    const voor = await tellingen();
    // Zonder keuzes: de eerder gekozen vestiging bij de kop met twee vestigingen wordt onthouden.
    const { voorbeeld, resultaat } = await importeer(v1);
    expect(voorbeeld.blokkades).toEqual([]);
    expect(
      voorbeeld.regels.find((r) => r.titel === "Testpagina Heiloo en Heerhugowaard")!.bereikGekozen,
    ).toBe("algemeen");
    expect(new Set(voorbeeld.regels.map((r) => r.soort))).toEqual(new Set(["ongewijzigd"]));
    expect(resultaat).toMatchObject({ aangemaakt: 0, bijgewerkt: 0, ongewijzigd: 9 });
    const na = await tellingen();
    expect({ ...na, importen: 0 }).toEqual({ ...voor, importen: 0 });
  });

  it("managers zien niets zolang de import niet is gepubliceerd; daarna alleen hun bereik", async () => {
    const keuken = await withGebruiker(
      b.beheerder,
      async (tx) =>
        (
          await tx
            .select()
            .from(handboekHoofdstuk)
            .where(eq(handboekHoofdstuk.naam, "Testhoofdstuk keuken"))
        )[0]!,
    );
    // Vóór publicatie: alleen concepten van de eigen vestiging (die mag de manager wijzigen),
    // geen algemene of HEI-pagina's.
    const voor = await hoofdstukMetPaginas(b.managerHhw, keuken.id);
    expect(voor!.paginas.every((p) => p.vestigingId === b.hhw && !p.gepubliceerd)).toBe(true);

    const overzicht = await importOverzicht(b.beheerder);
    expect(overzicht.publiceren).toHaveLength(7); // lege pagina niet
    // Redactienotitie <<…>>: nog niet zeker, blijft concept.
    expect(overzicht.overslaan.map((p) => p.titel)).toEqual(["Testpagina tabel"]);
    await expect(publiceerImport(b.beheerder, false)).rejects.toThrow(GebruikersFout);
    expect(await publiceerImport(b.beheerder, true)).toBe(7);
    expect((await paginaOpTitel("Testpagina tabel"))!.gepubliceerdeVersieId).toBeNull();
    expect((await paginaOpTitel("Testpagina leeg"))!.gepubliceerdeVersieId).toBeNull();

    const hhw = await hoofdstukMetPaginas(b.managerHhw, keuken.id);
    expect(hhw!.paginas.map((p) => p.titel)).toEqual([
      "Testhoofdstuk keuken",
      "Testpagina bakken",
    ]);
    const hei = await hoofdstukMetPaginas(b.managerHei, keuken.id);
    expect(hei!.paginas.map((p) => p.titel)).toContain("Testinstructie sauzen – Heiloo");
  });
});

describe("herimport", () => {
  // v2: bakken gewijzigd, tabel verplaatst naar balie, "verdwijnt later" weg, hernoemd + aangepast,
  // nieuwe pagina, en "sluiten" wordt in de app aangepast vóór de herimport (conflict).
  const v2: Blok[] = v1
    .filter(
      (bl) => !("tekst" in bl && /verdwijnt later|staat niet meer in versie twee/.test(bl.tekst)),
    )
    .map((bl) =>
      "tekst" in bl && bl.tekst === "Bak de testfriet drie minuten op testtemperatuur."
        ? { tekst: "Bak de testfriet vier minuten op testtemperatuur." }
        : "kop" in bl && bl.tekst === "Testpagina wordt hernoemd"
          ? { kop: 2, tekst: "Testpagina is hernoemd" }
          : "tekst" in bl && bl.tekst.startsWith("Deze testpagina over het testrooster")
            ? { tekst: bl.tekst.replace("aanpassen", "wijzigen") }
            : "tekst" in bl && bl.tekst.startsWith("Sluit de testkassa")
              ? { tekst: "Sluit de testkassa af met de nieuwe testprocedure uit Word." }
              : bl,
    );
  // Tabelpagina naar het tweede hoofdstuk verplaatsen + nieuwe pagina toevoegen.
  const tabelStart = v2.findIndex((bl) => "kop" in bl && bl.tekst === "Testpagina tabel");
  const tabelDeel = v2.splice(tabelStart, 3);
  v2.push(...tabelDeel, { kop: 2, tekst: "Testpagina nieuw" }, { tekst: "Een nieuwe testpagina." });

  let keuzes: ImportKeuzes;
  let sluiten: string;

  beforeAll(async () => {
    const p = (await paginaOpTitel("Testpagina sluiten Heerhugowaard"))!;
    sluiten = p.id;
    const w = await paginaBeheer(b.beheerder, p.id);
    await slaPaginaOp(b.beheerder, p.id, {
      titel: p.titel,
      inhoud: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Aangepast in de app." }] }],
      },
      basisVersie: w!.versie.versienummer,
    });
  });

  it("toont nieuw, gewijzigd, verplaatst, twijfel, conflict en verdwenen", async () => {
    const v = await importVoorbeeld(b.beheerder, bestand(v2), { bereik: {} });
    keuzes = { bereik: { [tweeVestigingen(v)]: "algemeen" } };
    const v2Voorbeeld = await importVoorbeeld(b.beheerder, bestand(v2), keuzes);
    const soort = (t: string) => v2Voorbeeld.regels.find((r) => r.titel === t)!;
    expect(soort("Testpagina bakken").soort).toBe("gewijzigd");
    expect(soort("Testpagina tabel")).toMatchObject({
      soort: "ongewijzigd",
      verplaatst: true,
      actie: "alleen-plaats",
    });
    expect(soort("Testpagina nieuw").soort).toBe("nieuw");
    expect(soort("Testpagina is hernoemd").soort).toBe("twijfel");
    expect(soort("Testpagina is hernoemd").kandidaten.map((k) => k.titel)).toEqual([
      "Testpagina wordt hernoemd",
    ]);
    expect(soort("Testpagina sluiten Heerhugowaard")).toMatchObject({
      soort: "conflict",
      actie: "overslaan",
    });
    expect(v2Voorbeeld.verdwenen.map((d) => d.titel)).toEqual(["Testpagina verdwijnt later"]);
    expect(v2Voorbeeld.blokkades).toContain("Maak eerst een keuze bij de pagina's met twijfel.");
  });

  it("weigert als het handboek tussen voorbeeld en bevestigen is gewijzigd", async () => {
    const hernoemd = (await paginaOpTitel("Testpagina wordt hernoemd"))!;
    const v = await importVoorbeeld(b.beheerder, bestand(v2), keuzes);
    const ref = v.regels.find((r) => r.titel === "Testpagina is hernoemd")!.ref;
    keuzes = { ...keuzes, koppelen: { [ref]: hernoemd.id } };
    const klaar = await importVoorbeeld(b.beheerder, bestand(v2), keuzes);

    // Iemand wijzigt intussen een pagina die de import zou bijwerken.
    const bakken = (await paginaOpTitel("Testpagina bakken"))!;
    const w = await paginaBeheer(b.beheerder, bakken.id);
    await slaPaginaOp(b.beheerder, bakken.id, {
      titel: bakken.titel,
      inhoud: w!.versie.inhoud,
      basisVersie: w!.versie.versienummer,
    });

    const voor = await tellingen();
    await expect(
      bevestigImport(b.beheerder, bestand(v2), keuzes, klaar.controlesom, opslag),
    ).rejects.toThrow("Het handboek is intussen gewijzigd");
    expect(await tellingen()).toEqual(voor);
  });

  it("werkt bestaande pagina's bij zonder dubbele pagina's en verwijdert niets", async () => {
    const voor = await tellingen();
    const bakken = (await paginaOpTitel("Testpagina bakken"))!;
    // "bakken" is na de vorige test in de app opgeslagen: nu conflict, en we kiezen bewust bijwerken.
    const v = await importVoorbeeld(b.beheerder, bestand(v2), keuzes);
    const refBakken = v.regels.find((r) => r.titel === "Testpagina bakken")!.ref;
    expect(v.regels.find((r) => r.ref === refBakken)!.soort).toBe("conflict");
    keuzes = { ...keuzes, conflicten: { [refBakken]: "bijwerken" } };

    const { resultaat } = await importeer(v2, keuzes);
    expect(resultaat).toMatchObject({
      aangemaakt: 1,
      bijgewerkt: 2,
      verplaatst: 1,
      overgeslagen: 1,
    });

    const na = await tellingen();
    expect(na.paginas).toBe(voor.paginas + 1); // alleen "Testpagina nieuw"
    // Verdwenen pagina staat er nog, niet gearchiveerd.
    expect((await paginaOpTitel("Testpagina verdwijnt later"))!.gearchiveerd).toBe(false);
    // Gewijzigd = nieuwe conceptversie; de gepubliceerde tekst blijft tot publiceren.
    const lezer = await paginaWeergave(b.managerHhw, bakken.id);
    expect(JSON.stringify(lezer!.versie.inhoud)).toContain("drie minuten");
    const geschiedenis = await versies(b.beheerder, bakken.id);
    expect(geschiedenis.versies[0]!.bron).toBe("import");
    // Conflict overgeslagen: de aanpassing in de app blijft de laatste versie.
    const s = await paginaBeheer(b.beheerder, sluiten);
    expect(JSON.stringify(s!.versie.inhoud)).toContain("Aangepast in de app.");
    // Verplaatst: tabelpagina hangt nu onder het tweede hoofdstuk, zelfde pagina.
    const tabel = (await paginaOpTitel("Testpagina tabel"))!;
    const balie = await withGebruiker(
      b.beheerder,
      async (tx) =>
        (
          await tx
            .select()
            .from(handboekHoofdstuk)
            .where(eq(handboekHoofdstuk.naam, "Testhoofdstuk balie"))
        )[0]!,
    );
    expect(tabel.hoofdstukId).toBe(balie.id);
    // Hernoemd (gekoppeld na twijfel): zelfde pagina, nieuwe versie met nieuwe titel.
    const hernoemd = await paginaOpTitel("Testpagina wordt hernoemd");
    const w = await paginaBeheer(b.beheerder, hernoemd!.id);
    expect(w!.versie.titel).toBe("Testpagina is hernoemd");

    // Publiceren pakt alleen import-concepten; de in-app-wijziging van "sluiten" niet.
    await publiceerImport(b.beheerder, true);
    expect(
      JSON.stringify((await paginaWeergave(b.managerHhw, bakken.id))!.versie.inhoud),
    ).toContain("vier minuten");
    // De manager HHW mag "sluiten" wijzigen en ziet in Beheer dus de laatste versie: nog een concept.
    const s2 = (await paginaBeheer(b.managerHhw, sluiten))!;
    expect(s2.isConcept).toBe(true);
    expect(JSON.stringify(s2.versie.inhoud)).toContain("Aangepast in de app.");

    // Volgorde = Word; pagina's buiten Word (verdwenen, overgeslagen) blijven onder hun vorige buur.
    const volgorde = await withGebruiker(b.beheerder, (tx) =>
      tx
        .select({ titel: handboekPagina.titel, volgorde: handboekPagina.volgorde })
        .from(handboekPagina)
        .where(eq(handboekPagina.hoofdstukId, balie.id))
        .orderBy(handboekPagina.volgorde),
    );
    expect(volgorde.map((p) => p.titel)).toEqual([
      "Testpagina sluiten Heerhugowaard",
      "Testpagina Heiloo en Heerhugowaard",
      "Testpagina verdwijnt later",
      "Testpagina is hernoemd",
      "Testpagina tabel",
      "Testpagina nieuw",
    ]);
    expect(volgorde.map((p) => p.volgorde)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("een volgende herimport herkent de hernoemde en verplaatste pagina's direct", async () => {
    const v = await importVoorbeeld(b.beheerder, bestand(v2), keuzes);
    const soorten = new Set(
      v.regels.filter((r) => r.titel !== "Testpagina sluiten Heerhugowaard").map((r) => r.soort),
    );
    expect(soorten).toEqual(new Set(["ongewijzigd"]));
  });
});

describe("mislukte import", () => {
  it("laat het handboek ongewijzigd als er halverwege iets misgaat", async () => {
    const kapot: Opslag = {
      async bewaar() {
        throw new Error("Opslag niet bereikbaar");
      },
      async lees() {
        return new Uint8Array();
      },
    };
    const blokken: Blok[] = [
      { kop: 1, tekst: "Testhoofdstuk mislukt" },
      { kop: 2, tekst: "Testpagina zonder afbeelding" },
      { tekst: "Deze testpagina komt vóór de afbeelding." },
      { kop: 2, tekst: "Testpagina met afbeelding" },
      { afbeelding: NEP_PNG },
    ];
    const f = bestand(blokken);
    const v = await importVoorbeeld(b.beheerder, f);
    const voor = await tellingen();
    await expect(bevestigImport(b.beheerder, f, {}, v.controlesom, kapot)).rejects.toThrow();
    expect(await tellingen()).toEqual(voor);
  });
});

describe("publiceren na import", () => {
  it("publiceert alleen wat de beheerder bevestigt en niets dubbel", async () => {
    expect(await publiceerImport(b.beheerder, true)).toBe(0);
    const p = (await paginaOpTitel("Testpagina nieuw"))!;
    expect(p.gepubliceerdeVersieId).not.toBeNull();
    // Gewone publicatiefunctie blijft werken op geïmporteerde pagina's.
    const w = await paginaBeheer(b.beheerder, p.id);
    await publiceer(b.beheerder, p.id, w!.versie.id, true);
  });
});
