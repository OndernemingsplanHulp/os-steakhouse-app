/**
 * Handboek (M1): beheerders schrijven alles; een vestigingsmanager alleen de vestigingspagina's
 * van de eigen vestiging, nooit algemeen, andere vestigingen of hoofdstukken (code én RLS, SPEC
 * §13.22). Het leesscherm toont iedereen alleen gepubliceerde pagina's binnen bereik; concepten staan in Beheer; versies zijn append-only.
 */
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { pool } from "@/kern/db/client";
import {
  handboekHoofdstuk,
  handboekPagina,
  handboekPublicatie,
  handboekVersie,
} from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import type { Opslag } from "@/kern/opslag";
import { GeenToegangFout } from "@/kern/rechten";
import {
  haalBestand,
  handboekBeheer,
  herstel,
  hoofdstukken,
  hoofdstukMetPaginas,
  hernummer,
  maakHoofdstuk,
  maakPagina,
  navigatie,
  paginaBeheer,
  paginaWeergave,
  publiceer,
  slaPaginaOp,
  trekIn,
  uploadAfbeelding,
  versieBekijken,
  versies,
  vestigingenVoorBereik,
  wijzigHoofdstuk,
  wijzigPaginaInstellingen,
  zetHoofdstukGearchiveerd,
  zetHoofdstukVerborgen,
  zetHoofdstukVolgorde,
  verwijder,
  zetPaginaGearchiveerd,
  zetPaginaVerborgen,
  zetPaginaVolgorde,
  zoek,
} from "@/modules/handboek/service";
import { maakBasis, type Basis } from "../helpers/database";

const tekst = (t: string) => ({
  type: "doc" as const,
  content: [{ type: "paragraph" as const, content: [{ type: "text" as const, text: t }] }],
});

const opslag: Opslag & { bestanden: Map<string, Uint8Array> } = {
  bestanden: new Map(),
  async bewaar(_tx, s, d) {
    this.bestanden.set(s, d);
  },
  async lees(_tx, s) {
    return this.bestanden.get(s)!;
  },
};

let b: Basis;
let hoofdstuk: string;
let algemeen: string;
let paginaHhw: string;
let paginaHei: string;
let concept: string;

async function nieuwePagina(vestigingId: string | null, titel: string, publiceren = true) {
  const { id } = await maakPagina(b.beheerder, { hoofdstukId: hoofdstuk, vestigingId, titel });
  const v = await slaPaginaOp(b.beheerder, id, {
    titel,
    inhoud: tekst(`Inhoud ${titel}`),
    basisVersie: 1,
  });
  if (publiceren) await publiceer(b.beheerder, id, v.id, true);
  return id;
}

beforeAll(async () => {
  b = await maakBasis();
  ({ id: hoofdstuk } = await maakHoofdstuk(b.beheerder, { naam: "Bediening", icoon: "bediening" }));
  algemeen = await nieuwePagina(null, "Huisregels");
  paginaHhw = await nieuwePagina(b.hhw, "Sluitlijst HHW");
  paginaHei = await nieuwePagina(b.hei, "Sluitlijst HEI");
  concept = await nieuwePagina(null, "Nog niet goedgekeurd", false);
});
afterAll(() => pool.end());

describe("lezen per bereik", () => {
  it("manager HHW ziet algemeen + HHW, geen HEI en geen concepten", async () => {
    const h = await hoofdstukMetPaginas(b.managerHhw, hoofdstuk);
    expect(h!.paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HHW"]);
  });

  it("manager HEI ziet algemeen + HEI", async () => {
    const h = await hoofdstukMetPaginas(b.managerHei, hoofdstuk);
    expect(h!.paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HEI"]);
  });

  it("beheerder ziet alles, inclusief concept", async () => {
    const h = await hoofdstukMetPaginas(b.beheerder, hoofdstuk);
    expect(h!.paginas).toHaveLength(4);
    expect(h!.paginas.find((p) => p.id === concept)!.gepubliceerd).toBe(false);
  });

  it("directe URL naar HEI-pagina of concept geeft niets voor manager HHW", async () => {
    expect(await paginaWeergave(b.managerHhw, paginaHei)).toBeNull();
    expect(await paginaWeergave(b.managerHhw, concept)).toBeNull();
    expect(await paginaWeergave(b.managerHhw, "geen-uuid")).toBeNull();
  });

  it("label: vestigingsnaam of algemeen", async () => {
    expect((await paginaWeergave(b.managerHhw, paginaHhw))!.pagina.vestigingNaam).toBe(
      "Heerhugowaard",
    );
    expect((await paginaWeergave(b.managerHhw, algemeen))!.pagina.vestigingId).toBeNull();
  });

  it("gebruiker zonder rol ziet geen hoofdstukken", async () => {
    expect((await hoofdstukken(b.zonderRol)).hoofdstukken).toEqual([]);
    expect(await hoofdstukMetPaginas(b.zonderRol, hoofdstuk)).toBeNull();
  });
});

describe("zijbalk-navigatie per bereik", () => {
  const sectie = async (gebruiker: string) =>
    (await navigatie(gebruiker)).find((s) => s.id === hoofdstuk);

  it("manager HHW: algemeen + HHW, geen HEI, geen concept", async () => {
    const s = await sectie(b.managerHhw);
    expect(s!.paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HHW"]);
    expect(s!.paginas.find((p) => p.titel === "Sluitlijst HHW")!.vestigingCode).toBe("HHW");
  });

  it("manager HEI: algemeen + HEI", async () => {
    const s = await sectie(b.managerHei);
    expect(s!.paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HEI"]);
  });

  it("beheerder: alle gepubliceerde pagina's, geen concept", async () => {
    const s = await sectie(b.beheerder);
    expect(s!.paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HEI", "Sluitlijst HHW"]);
  });

  it("een sectie zonder gepubliceerde pagina staat er voor niemand in; de inleiding wel bij de sectie", async () => {
    const inleiding = "Testinleiding. ".repeat(40).trim();
    const leeg = await maakHoofdstuk(b.beheerder, { naam: "Testhoofdstuk leeg", icoon: "boek", omschrijving: inleiding });
    try {
      const p = await maakPagina(b.beheerder, { hoofdstukId: leeg.id, vestigingId: null, titel: "Eerste pagina" });
      for (const g of [b.beheerder, b.managerHhw]) expect((await navigatie(g)).map((s) => s.id)).not.toContain(leeg.id);
      const v = await slaPaginaOp(b.beheerder, p.id, { titel: "Eerste pagina", inhoud: tekst("x"), basisVersie: 1 });
      await publiceer(b.beheerder, p.id, v.id, true);
      expect((await navigatie(b.managerHhw)).find((s) => s.id === leeg.id)!.omschrijving).toBe(inleiding);
    } finally {
      await verwijder(b.beheerder, { hoofdstukken: [leeg.id] });
    }
    expect((await navigatie(b.beheerder)).map((s) => s.id)).not.toContain(leeg.id);
  });

  it("gebruiker zonder rol: geen secties", async () => {
    expect(await navigatie(b.zonderRol)).toEqual([]);
  });
});

describe("zoeken per bereik", () => {
  const titels = async (gebruiker: string, term: string) =>
    (await zoek(gebruiker, term))!.map((r) => r.titel).sort();

  it("manager vindt alleen pagina's van het eigen bereik", async () => {
    expect(await titels(b.managerHhw, "sluitlijst")).toEqual(["Sluitlijst HHW"]);
    expect(await titels(b.managerHei, "sluitlijst")).toEqual(["Sluitlijst HEI"]);
    expect(await titels(b.beheerder, "sluitlijst")).toEqual(["Sluitlijst HEI", "Sluitlijst HHW"]);
  });

  it("concepten zijn voor niemand vindbaar, ook niet voor de beheerder", async () => {
    for (const g of [b.managerHhw, b.managerHei, b.beheerder]) expect(await titels(g, "goedgekeurd")).toEqual([]);
  });

  it("zoekt ook in de tekst en geeft een fragment", async () => {
    const [r] = (await zoek(b.managerHhw, "inhoud huis"))!;
    expect(r!.titel).toBe("Huisregels");
    expect(r!.fragment.toLowerCase()).toContain("inhoud huis");
  });

  it("jokertekens worden letterlijk gezocht; te korte term is ongeldig", async () => {
    expect(await zoek(b.beheerder, "%%")).toEqual([]);
    expect(await zoek(b.beheerder, "__")).toEqual([]);
    expect(await zoek(b.beheerder, "a")).toBeNull();
    expect(await zoek(b.zonderRol, "sluitlijst")).toEqual([]);
  });
});

describe("pagina in Beheer (paginaBeheer)", () => {
  it("mag wel: beheerder elke pagina, manager een pagina van de eigen vestiging", async () => {
    for (const p of [algemeen, paginaHhw, paginaHei, concept]) expect(await paginaBeheer(b.beheerder, p)).not.toBeNull();
    expect(await paginaBeheer(b.managerHhw, paginaHhw)).toMatchObject({ magWijzigen: true, isConcept: false });
  });

  it("mag niet: algemene pagina, andere vestiging, concept van een ander of zonder rol", async () => {
    for (const p of [algemeen, paginaHei, concept, "geen-uuid"]) expect(await paginaBeheer(b.managerHhw, p)).toBeNull();
    expect(await paginaBeheer(b.managerHei, paginaHhw)).toBeNull();
    for (const p of [algemeen, paginaHhw]) expect(await paginaBeheer(b.zonderRol, p)).toBeNull();
  });

  it("leesscherm toont ook de beheerder nooit een concept, ook niet via vorige/volgende", async () => {
    expect(await paginaWeergave(b.beheerder, concept)).toBeNull();
    for (const p of [algemeen, paginaHhw, paginaHei]) {
      const w = (await paginaWeergave(b.beheerder, p))!;
      expect([w.vorige?.id, w.volgende?.id]).not.toContain(concept);
    }
  });
});

describe("manager: algemeen, andere vestiging en hoofdstukken mag niet (code)", () => {
  it("geen enkele actie op hoofdstukken, algemene pagina's of HEI-pagina's", async () => {
    const m = b.managerHhw;
    const png = { naam: "a.png", type: "image/png", data: new Uint8Array(3) };
    const acties: (() => Promise<unknown>)[] = [
      () => maakHoofdstuk(m, { naam: "X", icoon: "boek" }),
      () => wijzigHoofdstuk(m, hoofdstuk, { naam: "X", icoon: "boek" }),
      () => zetHoofdstukVolgorde(m, [hoofdstuk]),
      () => zetHoofdstukGearchiveerd(m, hoofdstuk, true),
      () => maakPagina(m, { hoofdstukId: hoofdstuk, vestigingId: null, titel: "X" }),
      () => maakPagina(m, { hoofdstukId: hoofdstuk, vestigingId: b.hei, titel: "X" }),
      // Volgorde van pagina's is gedeeld: alleen beheerder, ook voor de eigen vestiging.
      () => zetPaginaVolgorde(m, [paginaHhw]),
      () => zetPaginaVolgorde(m, [algemeen, paginaHhw]),
      () => zetPaginaVolgorde(m, [paginaHei]),
      // Eigen pagina naar algemeen of een andere vestiging verplaatsen.
      () => wijzigPaginaInstellingen(m, paginaHhw, { hoofdstukId: hoofdstuk, vestigingId: null }),
      () => wijzigPaginaInstellingen(m, paginaHhw, { hoofdstukId: hoofdstuk, vestigingId: b.hei }),
    ];
    for (const pagina of [algemeen, paginaHei]) {
      acties.push(
        () => slaPaginaOp(m, pagina, { titel: "X", inhoud: tekst("x"), basisVersie: 2 }),
        () => publiceer(m, pagina, pagina, true),
        () => trekIn(m, pagina),
        () => herstel(m, pagina, pagina),
        () => zetPaginaGearchiveerd(m, pagina, true),
        () => versies(m, pagina),
        () => uploadAfbeelding(m, pagina, png, opslag),
        () => wijzigPaginaInstellingen(m, pagina, { hoofdstukId: hoofdstuk, vestigingId: b.hhw }),
      );
    }
    for (const actie of acties) await expect(actie()).rejects.toThrow(GeenToegangFout);
  });

  it("manager ziet geen Wijzig bij algemene en HEI-pagina's; bereik zonder algemeen", async () => {
    expect((await paginaWeergave(b.managerHhw, algemeen))!.magWijzigen).toBe(false);
    expect((await paginaWeergave(b.managerHhw, paginaHhw))!.magWijzigen).toBe(true);
    expect(await vestigingenVoorBereik(b.managerHhw)).toMatchObject({
      algemeen: false,
      vestigingen: [{ id: b.hhw }],
    });
    expect((await vestigingenVoorBereik(b.beheerder)).algemeen).toBe(true);
  });
});

describe("manager: mag niet op databaseniveau (RLS, ook als de code zou falen)", () => {
  it("manager HHW kan geen hoofdstuk, algemene of HEI-pagina, versie of publicatie toevoegen of wijzigen", async () => {
    const m = b.managerHhw;
    await expect(
      withGebruiker(m, (tx) => tx.insert(handboekHoofdstuk).values({ naam: "X" })),
    ).rejects.toThrow();
    for (const vestigingId of [null, b.hei]) {
      await expect(
        withGebruiker(m, (tx) =>
          tx
            .insert(handboekPagina)
            .values({ hoofdstukId: hoofdstuk, vestigingId, titel: "X", aangemaaktDoor: m }),
        ),
      ).rejects.toThrow();
    }
    for (const paginaId of [algemeen, paginaHei]) {
      await expect(
        withGebruiker(m, (tx) =>
          tx
            .insert(handboekVersie)
            .values({
              paginaId,
              versienummer: 99,
              titel: "X",
              inhoud: tekst("x"),
              gewijzigdDoor: m,
            }),
        ),
      ).rejects.toThrow();
      await expect(
        withGebruiker(m, (tx) =>
          tx.insert(handboekPublicatie).values({ paginaId, actie: "ingetrokken", door: m }),
        ),
      ).rejects.toThrow();
    }
    const gewijzigd = await withGebruiker(m, (tx) =>
      tx
        .update(handboekPagina)
        .set({ titel: "Gekaapt" })
        .where(inArray(handboekPagina.id, [algemeen, paginaHei, concept]))
        .returning(),
    );
    expect(gewijzigd).toHaveLength(0);
    const hoofdstukGewijzigd = await withGebruiker(m, (tx) =>
      tx.update(handboekHoofdstuk).set({ naam: "Gekaapt" }).returning(),
    );
    expect(hoofdstukGewijzigd).toHaveLength(0);
  });

  it("eigen pagina naar algemeen of HEI zetten en verwijderen wordt geweigerd", async () => {
    const m = b.managerHhw;
    for (const vestigingId of [null, b.hei]) {
      await expect(
        withGebruiker(m, (tx) =>
          tx.update(handboekPagina).set({ vestigingId }).where(eq(handboekPagina.id, paginaHhw)),
        ),
      ).rejects.toThrow();
    }
    const weg = await withGebruiker(m, (tx) =>
      tx.delete(handboekPagina).where(eq(handboekPagina.id, paginaHhw)).returning(),
    );
    expect(weg).toHaveLength(0);
  });

  it("manager HHW leest via de wrapper geen HEI-pagina's, algemene concepten of hun versies", async () => {
    const paginas = await withGebruiker(b.managerHhw, (tx) => tx.select().from(handboekPagina));
    expect(paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HHW"]);
    const alleVersies = await withGebruiker(b.managerHhw, (tx) => tx.select().from(handboekVersie));
    // Gepubliceerde versie van de algemene pagina + alle versies (1 en 2) van de eigen HHW-pagina.
    expect(alleVersies.map((v) => [v.paginaId, v.versienummer]).sort()).toEqual(
      [
        [algemeen, 2],
        [paginaHhw, 1],
        [paginaHhw, 2],
      ].sort(),
    );
  });

  it("zonder gebruikerscontext 0 rijen", async () => {
    const { db } = await import("@/kern/db/client");
    expect(await db.select().from(handboekPagina)).toHaveLength(0);
    expect(await db.select().from(handboekHoofdstuk)).toHaveLength(0);
  });

  it("versies zijn onveranderbaar, ook voor de beheerder", async () => {
    await expect(
      withGebruiker(b.beheerder, (tx) => tx.update(handboekVersie).set({ titel: "Anders" })),
    ).rejects.toThrow();
    await expect(withGebruiker(b.beheerder, (tx) => tx.delete(handboekVersie))).rejects.toThrow();
    await expect(
      withGebruiker(b.beheerder, (tx) => tx.execute(sql`delete from handboek_publicatie`)),
    ).rejects.toThrow();
  });
});

describe("versies, publiceren en herstellen", () => {
  it("bewerken maakt een nieuwe versie; lezer ziet pas na publiceren de nieuwe tekst", async () => {
    const v3 = await slaPaginaOp(b.beheerder, algemeen, {
      titel: "Huisregels",
      inhoud: tekst("Nieuwe regels"),
      basisVersie: 2,
    });
    expect(v3.versienummer).toBe(3);
    const lezer = await paginaWeergave(b.managerHhw, algemeen);
    expect(JSON.stringify(lezer!.versie.inhoud)).toContain("Inhoud Huisregels");
    // Leesscherm: ook de beheerder ziet nog de gepubliceerde tekst en vindt het concept niet; Beheer toont het wel.
    const lezend = await paginaWeergave(b.beheerder, algemeen);
    expect(JSON.stringify(lezend!.versie.inhoud)).toContain("Inhoud Huisregels");
    expect(await zoek(b.beheerder, "Nieuwe regels")).toEqual([]);
    const beheer = await paginaBeheer(b.beheerder, algemeen);
    expect(beheer!.isConcept).toBe(true);
    expect(JSON.stringify(beheer!.versie.inhoud)).toContain("Nieuwe regels");

    await publiceer(b.beheerder, algemeen, v3.id, true);
    expect(JSON.stringify((await paginaWeergave(b.managerHhw, algemeen))!.versie.inhoud)).toContain(
      "Nieuwe regels",
    );
  });

  it("publiceren zonder bevestiging 'goedgekeurd door Os' wordt geweigerd", async () => {
    const v = await versies(b.beheerder, algemeen);
    await expect(publiceer(b.beheerder, algemeen, v.versies[0]!.id, false)).rejects.toThrow(
      GebruikersFout,
    );
  });

  it("opslaan op een verouderde versie wordt geweigerd (niemand overschrijft elkaar)", async () => {
    await expect(
      slaPaginaOp(b.beheerder, algemeen, { titel: "X", inhoud: tekst("x"), basisVersie: 1 }),
    ).rejects.toThrow(GebruikersFout);
  });

  it("herstellen maakt een nieuwe versie met de oude inhoud; geschiedenis blijft", async () => {
    const voor = await versies(b.beheerder, algemeen);
    const v2 = voor.versies.find((v) => v.versienummer === 2)!;
    const nieuw = await herstel(b.beheerder, algemeen, v2.id);
    expect(nieuw.versienummer).toBe(voor.versies.length + 1);
    await publiceer(b.beheerder, algemeen, nieuw.id, true);
    expect(JSON.stringify((await paginaWeergave(b.managerHhw, algemeen))!.versie.inhoud)).toContain(
      "Inhoud Huisregels",
    );
    const na = await versies(b.beheerder, algemeen);
    expect(na.versies).toHaveLength(voor.versies.length + 1);
    expect(na.versies[0]!.bron).toBe("herstel");
  });

  // Lezers van een algemene pagina: beide managers (zij mogen hem niet wijzigen).
  it("intrekken verbergt de pagina voor lezers", async () => {
    await trekIn(b.beheerder, algemeen);
    expect(await paginaWeergave(b.managerHhw, algemeen)).toBeNull();
    const v = await versies(b.beheerder, algemeen);
    await publiceer(b.beheerder, algemeen, v.versies[0]!.id, true);
    expect(await paginaWeergave(b.managerHhw, algemeen)).not.toBeNull();
  });

  it("een versie van een andere pagina publiceren wordt geweigerd", async () => {
    const vreemd = (await versies(b.beheerder, paginaHei)).versies[0]!.id;
    await expect(publiceer(b.beheerder, paginaHhw, vreemd, true)).rejects.toThrow(GeenToegangFout);
  });

  it("archiveren verbergt voor lezers; hoofdstuk met pagina's kan niet gearchiveerd worden", async () => {
    await expect(zetHoofdstukGearchiveerd(b.beheerder, hoofdstuk, true)).rejects.toThrow(
      GebruikersFout,
    );
    await zetPaginaGearchiveerd(b.beheerder, algemeen, true);
    expect(await paginaWeergave(b.managerHei, algemeen)).toBeNull();
    await zetPaginaGearchiveerd(b.beheerder, algemeen, false);
  });
});

describe("inhoud wordt gevalideerd", () => {
  const opslaan = (inhoud: unknown) =>
    slaPaginaOp(b.beheerder, concept, { titel: "X", inhoud: inhoud as never, basisVersie: 99 });

  it("weigert javascript:-links, vreemde afbeeldingen en onbekende blokken", async () => {
    const link = (href: string) => ({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] }],
        },
      ],
    });
    await expect(opslaan(link("javascript:alert(1)"))).rejects.toThrow(ZodError);
    await expect(opslaan(link("//kwaadaardig.example"))).rejects.toThrow(ZodError);
    await expect(
      opslaan({
        type: "doc",
        content: [{ type: "image", attrs: { src: "https://elders.example/x.png" } }],
      }),
    ).rejects.toThrow(ZodError);
    await expect(opslaan({ type: "doc", content: [{ type: "script" }] })).rejects.toThrow(ZodError);
  });
});

describe("afbeeldingen (bestandsniveau)", () => {
  it("manager HHW kan afbeelding van HHW-pagina ophalen, niet van HEI", async () => {
    const png = { naam: "foto.png", type: "image/png", data: new Uint8Array([137, 80, 78, 71]) };
    const hhw = await uploadAfbeelding(b.beheerder, paginaHhw, png, opslag);
    const hei = await uploadAfbeelding(b.beheerder, paginaHei, png, opslag);
    const idVan = (u: string) => u.split("/").pop()!;
    await expect(haalBestand(b.managerHhw, idVan(hhw.url), opslag)).resolves.toMatchObject({
      mimeType: "image/png",
    });
    await expect(haalBestand(b.managerHhw, idVan(hei.url), opslag)).rejects.toThrow(
      GeenToegangFout,
    );
    await expect(
      haalBestand(b.managerHhw, "00000000-0000-4000-8000-000000000000", opslag),
    ).rejects.toThrow(GeenToegangFout);
  });

  it("weigert andere bestandstypes", async () => {
    await expect(
      uploadAfbeelding(
        b.beheerder,
        paginaHhw,
        { naam: "x.svg", type: "image/svg+xml", data: new Uint8Array(1) },
        opslag,
      ),
    ).rejects.toThrow(ZodError);
  });
});

describe("manager wijzigt vestigingspagina's van de eigen vestiging (mag wel)", () => {
  let eigen: string;

  it("maakt een HHW-pagina, slaat op en publiceert zelf; HEI ziet hem nooit", async () => {
    const m = b.managerHhw;
    ({ id: eigen } = await maakPagina(m, {
      hoofdstukId: hoofdstuk,
      vestigingId: b.hhw,
      titel: "Kassa HHW",
    }));
    const v2 = await slaPaginaOp(m, eigen, {
      titel: "Kassa HHW",
      inhoud: tekst("Kassa tellen"),
      basisVersie: 1,
    });

    // Concept: voor de manager zelf alleen in Beheer (niet in leesscherm of zoeken); voor HEI nergens.
    const h = await hoofdstukMetPaginas(m, hoofdstuk);
    expect(h!.paginas.find((p) => p.id === eigen)).toMatchObject({
      heeftConcept: true,
      magWijzigen: true,
    });
    expect(h!.paginas.find((p) => p.id === algemeen)!.magWijzigen).toBe(false);
    expect(await paginaBeheer(m, eigen)).toMatchObject({ isConcept: true });
    expect(await paginaWeergave(m, eigen)).toBeNull();
    expect(await zoek(m, "kassa tellen")).toEqual([]);
    expect(await paginaBeheer(b.managerHei, eigen)).toBeNull();
    expect(await paginaWeergave(b.managerHei, eigen)).toBeNull();
    expect(await zoek(b.managerHei, "kassa tellen")).toEqual([]);

    await expect(publiceer(m, eigen, v2.id, false)).rejects.toThrow(GebruikersFout);
    await publiceer(m, eigen, v2.id, true);
    const w = await paginaWeergave(m, eigen);
    expect(w).toMatchObject({ magWijzigen: true, isConcept: false });
    expect((await zoek(m, "kassa tellen"))!.map((r) => r.paginaId)).toEqual([eigen]);
    expect(await paginaWeergave(b.managerHei, eigen)).toBeNull();
    expect((await paginaWeergave(b.beheerder, eigen))!.versie.versienummer).toBe(2);
  });

  it("bekijkt versies, zet een oude versie terug, trekt in en archiveert", async () => {
    const m = b.managerHhw;
    const { versies: lijst, publicaties } = await versies(m, eigen);
    expect(lijst.map((v) => v.versienummer)).toEqual([2, 1]);
    expect(publicaties).toHaveLength(1);
    expect((await versieBekijken(m, eigen, lijst[1]!.id)).versie.versienummer).toBe(1);

    const v3 = await herstel(m, eigen, lijst[1]!.id);
    expect(v3.versienummer).toBe(3);
    await publiceer(m, eigen, v3.id, true);

    await trekIn(m, eigen);
    expect(await paginaWeergave(m, eigen)).toBeNull();
    expect((await paginaBeheer(m, eigen))!.pagina.gepubliceerdeVersieId).toBeNull();
    // Verwijderen en terugzetten is alleen aan de beheerder (BESLUITEN 2026-12-14).
    await expect(zetPaginaGearchiveerd(m, eigen, true)).rejects.toThrow(GeenToegangFout);
    await zetPaginaGearchiveerd(b.beheerder, eigen, true);
    expect(await paginaBeheer(m, eigen)).toBeNull();
    expect((await hoofdstukMetPaginas(m, hoofdstuk))?.paginas.some((p) => p.id === eigen) ?? false).toBe(false);
    await expect(zetPaginaGearchiveerd(m, eigen, false)).rejects.toThrow(GeenToegangFout);
    await zetPaginaGearchiveerd(b.beheerder, eigen, false);
    expect(await paginaBeheer(m, eigen)).not.toBeNull();
  });

  it("uploadt een afbeelding bij de eigen pagina; HEI kan hem niet ophalen", async () => {
    const png = { naam: "kassa.png", type: "image/png", data: new Uint8Array([137, 80, 78, 71]) };
    const { url } = await uploadAfbeelding(b.managerHhw, eigen, png, opslag);
    const bestand = url.split("/").pop()!;
    await expect(haalBestand(b.managerHhw, bestand, opslag)).resolves.toMatchObject({
      mimeType: "image/png",
    });
    await expect(haalBestand(b.managerHei, bestand, opslag)).rejects.toThrow(GeenToegangFout);
  });

  it("de pagina van een andere manager-vestiging blijft dicht voor HHW", async () => {
    const { id: hei } = await maakPagina(b.managerHei, {
      hoofdstukId: hoofdstuk,
      vestigingId: b.hei,
      titel: "Kassa HEI",
    });
    expect(await paginaWeergave(b.managerHhw, hei)).toBeNull();
    expect(await paginaBeheer(b.managerHhw, hei)).toBeNull();
    await expect(
      slaPaginaOp(b.managerHhw, hei, { titel: "X", inhoud: tekst("x"), basisVersie: 1 }),
    ).rejects.toThrow(GeenToegangFout);
    const rijen = await withGebruiker(b.managerHhw, (tx) =>
      tx.select().from(handboekPagina).where(eq(handboekPagina.id, hei)),
    );
    expect(rijen).toHaveLength(0);
  });
});

describe("verbergen (SPEC §13.28)", () => {
  it("verborgen pagina: manager vindt hem niet (direct, zoeken, zijbalk, lijst, versies); beheerder wel", async () => {
    await zetPaginaVerborgen(b.beheerder, { ids: [paginaHhw], verborgen: true });
    try {
      expect(await paginaWeergave(b.managerHhw, paginaHhw)).toBeNull();
      expect(await paginaBeheer(b.managerHhw, paginaHhw)).toBeNull();
      expect((await hoofdstukMetPaginas(b.managerHhw, hoofdstuk))!.paginas.map((p) => p.id)).not.toContain(paginaHhw);
      expect((await zoek(b.managerHhw, "Sluitlijst"))!.map((r) => r.paginaId)).not.toContain(paginaHhw);
      const nav = await navigatie(b.managerHhw);
      expect(nav.flatMap((s) => s.paginas.map((p) => p.id))).not.toContain(paginaHhw);
      await expect(versies(b.managerHhw, paginaHhw)).rejects.toThrow(GeenToegangFout);
      const w = await paginaWeergave(b.beheerder, paginaHhw);
      expect(w!.pagina.verborgen).toBe(true);
      // De manager ziet hem wel in Beheer, om terug te zetten.
      const beheer = await handboekBeheer(b.managerHhw);
      expect(beheer!.hoofdstukken.flatMap((h) => h.paginas).find((p) => p.id === paginaHhw)?.verborgen).toBe(true);
    } finally {
      await zetPaginaVerborgen(b.managerHhw, { ids: [paginaHhw], verborgen: false });
    }
    expect(await paginaWeergave(b.managerHhw, paginaHhw)).not.toBeNull();
    expect((await zoek(b.managerHhw, "Sluitlijst"))!.map((r) => r.paginaId)).toContain(paginaHhw);
  });

  it("verborgen hoofdstuk verbergt al zijn pagina's voor managers; de pagina's houden hun eigen stand", async () => {
    await zetHoofdstukVerborgen(b.beheerder, { ids: [hoofdstuk], verborgen: true });
    try {
      expect((await hoofdstukken(b.managerHhw)).hoofdstukken.map((h) => h.id)).not.toContain(hoofdstuk);
      expect(await hoofdstukMetPaginas(b.managerHhw, hoofdstuk)).toBeNull();
      expect(await paginaWeergave(b.managerHhw, algemeen)).toBeNull();
      expect(await paginaWeergave(b.managerHhw, paginaHhw)).toBeNull();
      expect(await zoek(b.managerHhw, "Huisregels")).toEqual([]);
      expect((await navigatie(b.managerHhw)).map((s) => s.id)).not.toContain(hoofdstuk);
      expect(await handboekBeheer(b.managerHhw)).toMatchObject({ hoofdstukken: [] });
      expect((await hoofdstukken(b.beheerder)).hoofdstukken.find((h) => h.id === hoofdstuk)?.verborgen).toBe(true);
      expect(await paginaWeergave(b.beheerder, algemeen)).not.toBeNull();
    } finally {
      await zetHoofdstukVerborgen(b.beheerder, { ids: [hoofdstuk], verborgen: false });
    }
    expect(await paginaWeergave(b.managerHhw, algemeen)).not.toBeNull();
  });

  it("manager verbergt alleen pagina's van de eigen vestiging; nooit algemeen, andere vestiging of hoofdstukken (ook niet in SQL)", async () => {
    await expect(zetPaginaVerborgen(b.managerHhw, { ids: [algemeen], verborgen: true })).rejects.toThrow(GeenToegangFout);
    await expect(zetPaginaVerborgen(b.managerHhw, { ids: [paginaHei], verborgen: true })).rejects.toThrow(GeenToegangFout);
    await expect(zetPaginaVerborgen(b.managerHhw, { ids: [paginaHhw, algemeen], verborgen: true })).rejects.toThrow(GeenToegangFout);
    await expect(zetHoofdstukVerborgen(b.managerHhw, { ids: [hoofdstuk], verborgen: true })).rejects.toThrow(GeenToegangFout);
    await expect(zetPaginaVerborgen(b.zonderRol, { ids: [paginaHhw], verborgen: true })).rejects.toThrow(GeenToegangFout);
    const p = await withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update handboek_pagina set verborgen = true where id in (${algemeen}, ${paginaHei})`));
    expect(p.rowCount).toBe(0);
    const h = await withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update handboek_hoofdstuk set verborgen = true where id = ${hoofdstuk}`));
    expect(h.rowCount).toBe(0);
    expect(await paginaWeergave(b.managerHei, paginaHei)).not.toBeNull();
    // Mag wel: de eigen vestigingspagina.
    await zetPaginaVerborgen(b.managerHhw, { ids: [paginaHhw], verborgen: true });
    expect(await paginaWeergave(b.managerHei, paginaHei)).not.toBeNull();
    await zetPaginaVerborgen(b.managerHhw, { ids: [paginaHhw], verborgen: false });
  });

  it("beheeroverzicht: beheerder alles, manager alleen eigen vestigingspagina's, zonder rol niets", async () => {
    const alles = (await handboekBeheer(b.beheerder))!.hoofdstukken.find((h) => h.id === hoofdstuk)!;
    expect(alles.paginas.map((p) => p.id)).toEqual(expect.arrayContaining([algemeen, paginaHhw, paginaHei, concept]));
    const eigen = (await handboekBeheer(b.managerHhw))!.hoofdstukken.flatMap((h) => h.paginas).map((p) => p.id);
    expect(eigen).toContain(paginaHhw);
    expect(eigen).not.toContain(algemeen);
    expect(eigen).not.toContain(paginaHei);
    expect(eigen).not.toContain(concept);
    expect(await handboekBeheer(b.zonderRol)).toBeNull();
  });
});

describe("beheeroverzicht: status van pagina's", () => {
  it("geeft per pagina concept, wijzigingen of gepubliceerd", async () => {
    const data = (await handboekBeheer(b.beheerder))!;
    const statussen = new Set(data.hoofdstukken.flatMap((h) => h.paginas.map((p) => p.status)));
    for (const s of statussen) expect(["concept", "wijzigingen", "gepubliceerd"]).toContain(s);
    expect(statussen.has("gepubliceerd")).toBe(true);
  });
});

describe("verwijderen (alleen beheerder)", () => {
  it("RLS-vangnet: manager kan gearchiveerd ook in SQL niet wijzigen, ook niet bij een eigen pagina", async () => {
    const eigen = (await handboekBeheer(b.managerHhw))!.hoofdstukken.flatMap((h) => h.paginas)[0]!;
    await expect(
      withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update handboek_pagina set gearchiveerd = true where id = ${eigen.id}`)),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    // Andere velden van een eigen pagina mag de manager wel wijzigen (SPEC §13.22).
    const n = await withGebruiker(b.managerHhw, (tx) => tx.execute(sql`update handboek_pagina set volgorde = volgorde where id = ${eigen.id}`));
    expect(n.rowCount).toBe(1);
  });

  it("mag niet: manager, ook niet voor een pagina van de eigen vestiging", async () => {
    const eigen = (await handboekBeheer(b.managerHhw))!.hoofdstukken.flatMap((h) => h.paginas)[0]!;
    await expect(verwijder(b.managerHhw, { paginas: [eigen.id] })).rejects.toThrow(GeenToegangFout);
    await expect(verwijder(b.zonderRol, { paginas: [eigen.id] })).rejects.toThrow(GeenToegangFout);
    expect((await handboekBeheer(b.managerHhw))!.hoofdstukken.flatMap((h) => h.paginas).map((p) => p.id)).toContain(eigen.id);
  });

  it("beheerder verwijdert een hoofdstuk met zijn pagina's; lezers zien ze niet meer", async () => {
    const data = (await handboekBeheer(b.beheerder))!;
    const h = data.hoofdstukken.find((x) => x.paginas.length > 0)!;
    await verwijder(b.beheerder, { hoofdstukken: [h.id] });
    try {
      const na = (await handboekBeheer(b.beheerder))!;
      expect(na.hoofdstukken.map((x) => x.id)).not.toContain(h.id);
      // Algemene pagina's: een lezer (manager van een andere vestiging) ziet ze niet meer.
      for (const p of h.paginas.filter((x) => x.vestigingNaam === null)) expect(await paginaWeergave(b.managerHei, p.id)).toBeNull();
    } finally {
      await zetHoofdstukGearchiveerd(b.beheerder, h.id, false);
      for (const p of h.paginas) await zetPaginaGearchiveerd(b.beheerder, p.id, false);
    }
  });
});

describe("volgorde wijzigen", () => {
  it("beheerder zet hoofdstukken en pagina's op volgorde; wat er niet bij staat houdt zijn plek", async () => {
    const [h1, h2, h3] = [
      await maakHoofdstuk(b.beheerder, { naam: "Volgorde 1", icoon: "boek" }),
      await maakHoofdstuk(b.beheerder, { naam: "Volgorde 2", icoon: "boek" }),
      await maakHoofdstuk(b.beheerder, { naam: "Volgorde 3", icoon: "boek" }),
    ].map((h) => h.id) as [string, string, string];
    try {
      const paginas: string[] = [];
      for (const vestigingId of [null, b.hhw, b.hei]) {
        paginas.push((await maakPagina(b.beheerder, { hoofdstukId: h1, vestigingId, titel: "Testvolgorde" })).id);
      }
      const [p1, p2, p3] = paginas as [string, string, string];
      const nu = async () => (await handboekBeheer(b.beheerder, true))!.hoofdstukken;
      const hoofdstukken3 = async () => (await nu()).map((h) => h.id).filter((x) => [h1, h2, h3].includes(x));
      const paginas3 = async () => (await nu()).find((h) => h.id === h1)!.paginas.map((p) => p.id);

      // Het middelste is verwijderd en staat niet in de lijst: het blijft in het midden.
      await verwijder(b.beheerder, { hoofdstukken: [h2], paginas: [p2] });
      await zetHoofdstukVolgorde(b.beheerder, [h3, h1]);
      expect(await hoofdstukken3()).toEqual([h3, h2, h1]);
      await zetPaginaVolgorde(b.beheerder, [p3, p1]);
      expect(await paginas3()).toEqual([p3, p2, p1]);

      // Mag niet: andere rollen, een pagina uit een ander hoofdstuk, onbekende of dubbele ids. Er verandert niets.
      for (const wie of [b.managerHhw, b.managerHei, b.zonderRol]) {
        await expect(zetHoofdstukVolgorde(wie, [h1, h3])).rejects.toThrow(GeenToegangFout);
        for (const p of [p1, p2, p3]) await expect(zetPaginaVolgorde(wie, [p])).rejects.toThrow(GeenToegangFout);
        await expect(zetPaginaVolgorde(wie, [p1, p3])).rejects.toThrow(GeenToegangFout);
      }
      await expect(zetPaginaVolgorde(b.beheerder, [p1, algemeen, p3])).rejects.toThrow(GeenToegangFout);
      await expect(zetHoofdstukVolgorde(b.beheerder, [h1, p1])).rejects.toThrow(GeenToegangFout);
      for (const fout of [[], [h1, h1], ["geen-uuid"]]) {
        await expect(zetHoofdstukVolgorde(b.beheerder, fout)).rejects.toThrow(ZodError);
        await expect(zetPaginaVolgorde(b.beheerder, fout)).rejects.toThrow(ZodError);
      }
      expect(await hoofdstukken3()).toEqual([h3, h2, h1]);
      expect(await paginas3()).toEqual([p3, p2, p1]);
    } finally {
      await verwijder(b.beheerder, { hoofdstukken: [h1, h2, h3] });
    }
  });

  it("RLS-vangnet: manager wijzigt ook in SQL geen volgorde van hoofdstukken, algemene of andere vestigingspagina's", async () => {
    const n = await withGebruiker(b.managerHhw, async (tx) => [
      await tx.update(handboekHoofdstuk).set({ volgorde: 1 }).returning(),
      await tx.update(handboekPagina).set({ volgorde: 1 }).where(inArray(handboekPagina.id, [algemeen, paginaHei])).returning(),
    ]);
    expect(n).toEqual([[], []]);
  });

  it("verwijderde onderdelen: alleen de beheerder, en alleen als erom gevraagd wordt", async () => {
    const h = await maakHoofdstuk(b.beheerder, { naam: "Verwijderd hoofdstuk", icoon: "boek" });
    await verwijder(b.beheerder, { hoofdstukken: [h.id] });
    const ids = async (wie: string, met?: boolean) => (await handboekBeheer(wie, met))!.hoofdstukken.map((x) => x.id);
    expect(await ids(b.beheerder, true)).toContain(h.id);
    expect(await ids(b.beheerder)).not.toContain(h.id);
    expect(await ids(b.managerHhw, true)).not.toContain(h.id);
  });
});

describe("sectienummering", () => {
  it("beheerder: nummers worden bijgewerkt na een wijziging; manager ziet dezelfde nummers", async () => {
    const h = await maakHoofdstuk(b.beheerder, { naam: "Testnummering", icoon: "boek" });
    try {
      const p = await maakPagina(b.beheerder, { hoofdstukId: h.id, vestigingId: null, titel: "Testonderwerp" });
      const nav = (await handboekBeheer(b.beheerder))!;
      const s = nav.hoofdstukken.find((x) => x.id === h.id)!;
      expect(s.nummer).toMatch(/^\d+$/);
      expect(s.paginas.find((x) => x.id === p.id)!.nummer).toBe(`${s.nummer}.1`);
      // Een gewone gebruiker kan de nummering niet zelf bijwerken (geen beheerder): verandert niets.
      await withGebruiker(b.managerHhw, (tx) => hernummer(tx, b.managerHhw));
      const na = (await handboekBeheer(b.beheerder))!;
      expect(na.hoofdstukken.find((x) => x.id === h.id)!.nummer).toBe(s.nummer);
    } finally {
      await verwijder(b.beheerder, { hoofdstukken: [h.id] });
    }
  });
});
