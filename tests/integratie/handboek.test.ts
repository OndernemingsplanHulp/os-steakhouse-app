/**
 * Handboek (M1): alleen beheerders schrijven (code én RLS), lezers zien alleen gepubliceerde
 * pagina's binnen bereik, versies zijn append-only, herstellen maakt een nieuwe versie.
 */
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { pool } from "@/kern/db/client";
import { handboekHoofdstuk, handboekPagina, handboekVersie } from "@/kern/db/schema";
import { withGebruiker } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import type { Opslag } from "@/kern/opslag";
import { GeenToegangFout } from "@/kern/rechten";
import {
  haalBestand,
  herstel,
  hoofdstukken,
  hoofdstukMetPaginas,
  maakHoofdstuk,
  maakPagina,
  navigatie,
  paginaWeergave,
  publiceer,
  slaPaginaOp,
  trekIn,
  uploadAfbeelding,
  versies,
  wijzigHoofdstuk,
  zetHoofdstukGearchiveerd,
  zetPaginaGearchiveerd,
  zoek,
} from "@/modules/handboek/service";
import { maakBasis, type Basis } from "../helpers/database";

const tekst = (t: string) => ({ type: "doc" as const, content: [{ type: "paragraph" as const, content: [{ type: "text" as const, text: t }] }] });

const opslag: Opslag & { bestanden: Map<string, Uint8Array> } = {
  bestanden: new Map(),
  async bewaar(s, d) {
    this.bestanden.set(s, d);
  },
  async lees(s) {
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
  const v = await slaPaginaOp(b.beheerder, id, { titel, inhoud: tekst(`Inhoud ${titel}`), basisVersie: 1 });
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
    expect((await paginaWeergave(b.managerHhw, paginaHhw))!.pagina.vestigingNaam).toBe("Heerhugowaard");
    expect((await paginaWeergave(b.managerHhw, algemeen))!.pagina.vestigingId).toBeNull();
  });

  it("gebruiker zonder rol ziet geen hoofdstukken", async () => {
    expect((await hoofdstukken(b.zonderRol)).hoofdstukken).toEqual([]);
    expect(await hoofdstukMetPaginas(b.zonderRol, hoofdstuk)).toBeNull();
  });
});

describe("zijbalk-navigatie per bereik", () => {
  const sectie = async (gebruiker: string) =>
    (await navigatie(gebruiker)).secties.find((s) => s.id === hoofdstuk);

  it("manager HHW: algemeen + HHW, geen HEI, geen concept", async () => {
    const s = await sectie(b.managerHhw);
    expect(s!.paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HHW"]);
    expect(s!.paginas.find((p) => p.titel === "Sluitlijst HHW")!.vestigingCode).toBe("HHW");
    expect(s!.paginas.every((p) => !p.concept)).toBe(true);
  });

  it("manager HEI: algemeen + HEI", async () => {
    const s = await sectie(b.managerHei);
    expect(s!.paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HEI"]);
  });

  it("beheerder: alles, concept herkenbaar", async () => {
    const s = await sectie(b.beheerder);
    expect(s!.paginas).toHaveLength(4);
    expect(s!.paginas.find((p) => p.id === concept)!.concept).toBe(true);
    expect(s!.paginas.find((p) => p.id === algemeen)!.concept).toBe(false);
  });

  it("gebruiker zonder rol: geen secties", async () => {
    expect((await navigatie(b.zonderRol)).secties).toEqual([]);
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

  it("concepten zijn alleen vindbaar voor de beheerder", async () => {
    expect(await titels(b.managerHhw, "goedgekeurd")).toEqual([]);
    expect(await titels(b.beheerder, "goedgekeurd")).toEqual(["Nog niet goedgekeurd"]);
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

describe("alleen beheerder schrijft (code)", () => {
  it("manager kan geen enkele handboekactie uitvoeren", async () => {
    const m = b.managerHhw;
    const acties: (() => Promise<unknown>)[] = [
      () => maakHoofdstuk(m, { naam: "X", icoon: "boek" }),
      () => wijzigHoofdstuk(m, hoofdstuk, { naam: "X", icoon: "boek" }),
      () => zetHoofdstukGearchiveerd(m, hoofdstuk, true),
      () => maakPagina(m, { hoofdstukId: hoofdstuk, vestigingId: b.hhw, titel: "X" }),
      () => slaPaginaOp(m, paginaHhw, { titel: "X", inhoud: tekst("x"), basisVersie: 2 }),
      () => publiceer(m, paginaHhw, paginaHhw, true),
      () => trekIn(m, paginaHhw),
      () => herstel(m, paginaHhw, paginaHhw),
      () => zetPaginaGearchiveerd(m, paginaHhw, true),
      () => versies(m, paginaHhw),
      () => uploadAfbeelding(m, paginaHhw, { naam: "a.png", type: "image/png", data: new Uint8Array(3) }, opslag),
    ];
    for (const actie of acties) await expect(actie()).rejects.toThrow(GeenToegangFout);
  });
});

describe("alleen beheerder schrijft (RLS, ook als de code zou falen)", () => {
  it("manager kan via de wrapper niets invoegen, wijzigen of verwijderen", async () => {
    await expect(
      withGebruiker(b.managerHhw, (tx) => tx.insert(handboekHoofdstuk).values({ naam: "X" })),
    ).rejects.toThrow();
    await expect(
      withGebruiker(b.managerHhw, (tx) =>
        tx.insert(handboekVersie).values({
          paginaId: paginaHhw,
          versienummer: 99,
          titel: "X",
          inhoud: tekst("x"),
          gewijzigdDoor: b.managerHhw,
        }),
      ),
    ).rejects.toThrow();
    const gewijzigd = await withGebruiker(b.managerHhw, (tx) =>
      tx.update(handboekPagina).set({ titel: "Gekaapt" }).returning(),
    );
    expect(gewijzigd).toHaveLength(0);
  });

  it("manager HHW leest via de wrapper geen HEI-pagina's, concepten of conceptversies", async () => {
    const paginas = await withGebruiker(b.managerHhw, (tx) => tx.select().from(handboekPagina));
    expect(paginas.map((p) => p.titel).sort()).toEqual(["Huisregels", "Sluitlijst HHW"]);
    const alleVersies = await withGebruiker(b.managerHhw, (tx) => tx.select().from(handboekVersie));
    // Alleen de gepubliceerde versie van de twee zichtbare pagina's.
    expect(alleVersies).toHaveLength(2);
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
    const v3 = await slaPaginaOp(b.beheerder, algemeen, { titel: "Huisregels", inhoud: tekst("Nieuwe regels"), basisVersie: 2 });
    expect(v3.versienummer).toBe(3);
    const lezer = await paginaWeergave(b.managerHhw, algemeen);
    expect(JSON.stringify(lezer!.versie.inhoud)).toContain("Inhoud Huisregels");
    const beheer = await paginaWeergave(b.beheerder, algemeen);
    expect(beheer!.isConcept).toBe(true);

    await publiceer(b.beheerder, algemeen, v3.id, true);
    expect(JSON.stringify((await paginaWeergave(b.managerHhw, algemeen))!.versie.inhoud)).toContain("Nieuwe regels");
  });

  it("publiceren zonder bevestiging 'goedgekeurd door Os' wordt geweigerd", async () => {
    const v = await versies(b.beheerder, algemeen);
    await expect(publiceer(b.beheerder, algemeen, v.versies[0]!.id, false)).rejects.toThrow(GebruikersFout);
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
    expect(JSON.stringify((await paginaWeergave(b.managerHhw, algemeen))!.versie.inhoud)).toContain("Inhoud Huisregels");
    const na = await versies(b.beheerder, algemeen);
    expect(na.versies).toHaveLength(voor.versies.length + 1);
    expect(na.versies[0]!.bron).toBe("herstel");
  });

  it("intrekken verbergt de pagina voor lezers", async () => {
    await trekIn(b.beheerder, paginaHhw);
    expect(await paginaWeergave(b.managerHhw, paginaHhw)).toBeNull();
    const v = await versies(b.beheerder, paginaHhw);
    await publiceer(b.beheerder, paginaHhw, v.versies[0]!.id, true);
    expect(await paginaWeergave(b.managerHhw, paginaHhw)).not.toBeNull();
  });

  it("een versie van een andere pagina publiceren wordt geweigerd", async () => {
    const vreemd = (await versies(b.beheerder, paginaHei)).versies[0]!.id;
    await expect(publiceer(b.beheerder, paginaHhw, vreemd, true)).rejects.toThrow(GeenToegangFout);
  });

  it("archiveren verbergt voor lezers; hoofdstuk met pagina's kan niet gearchiveerd worden", async () => {
    await expect(zetHoofdstukGearchiveerd(b.beheerder, hoofdstuk, true)).rejects.toThrow(GebruikersFout);
    await zetPaginaGearchiveerd(b.beheerder, paginaHei, true);
    expect(await paginaWeergave(b.managerHei, paginaHei)).toBeNull();
    await zetPaginaGearchiveerd(b.beheerder, paginaHei, false);
  });
});

describe("inhoud wordt gevalideerd", () => {
  const opslaan = (inhoud: unknown) =>
    slaPaginaOp(b.beheerder, concept, { titel: "X", inhoud: inhoud as never, basisVersie: 99 });

  it("weigert javascript:-links, vreemde afbeeldingen en onbekende blokken", async () => {
    const link = (href: string) => ({
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] }] }],
    });
    await expect(opslaan(link("javascript:alert(1)"))).rejects.toThrow(ZodError);
    await expect(opslaan(link("//kwaadaardig.example"))).rejects.toThrow(ZodError);
    await expect(
      opslaan({ type: "doc", content: [{ type: "image", attrs: { src: "https://elders.example/x.png" } }] }),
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
    await expect(haalBestand(b.managerHhw, idVan(hhw.url), opslag)).resolves.toMatchObject({ mimeType: "image/png" });
    await expect(haalBestand(b.managerHhw, idVan(hei.url), opslag)).rejects.toThrow(GeenToegangFout);
    await expect(haalBestand(b.managerHhw, "00000000-0000-4000-8000-000000000000", opslag)).rejects.toThrow(
      GeenToegangFout,
    );
  });

  it("weigert andere bestandstypes", async () => {
    await expect(
      uploadAfbeelding(b.beheerder, paginaHhw, { naam: "x.svg", type: "image/svg+xml", data: new Uint8Array(1) }, opslag),
    ).rejects.toThrow(ZodError);
  });
});
