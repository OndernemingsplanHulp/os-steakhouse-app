/**
 * Handboek (SPEC §10.1). Elke functie controleert rechten in code (laag 1) en loopt via
 * withGebruiker (laag 2: RLS). Lezers zien alleen gepubliceerde, niet-gearchiveerde pagina's
 * binnen hun bereik. Beheerders wijzigen alles; een vestigingsmanager alleen de vestigingspagina's
 * van de eigen vestiging (SPEC §13.22). Hoofdstukken alleen beheerders. Versies en publicaties
 * zijn append-only.
 */
import "server-only";
import { nummering } from "./nummering";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, ilike, inArray, isNotNull, isNull, max, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import {
  gebruiker,
  handboekBijlage,
  handboekHoofdstuk,
  handboekPagina,
  handboekPublicatie,
  handboekVersie,
  vestiging,
} from "@/kern/db/schema";
import { withGebruiker, type Tx } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import { standaardOpslag, type Opslag } from "@/kern/opslag";
import {
  GeenToegangFout,
  isBeheerder,
  kan,
  toegestaneVestigingen,
  vereisRecht,
  type RolToewijzing,
} from "@/kern/rechten";
import { rolToewijzingen } from "@/kern/rechten/toewijzingen";
import { HOOFDSTUK_ICONEN } from "./iconen";
import { inhoudSchema, LEGE_INHOUD, type InhoudNode } from "./inhoud";

// ---------------------------------------------------------------- hulpfuncties

const id = z.uuid();

function bewerkRecht(vestigingId: string | null) {
  return vestigingId === null ? "algemeen.bewerken" : "vestiging.bewerken";
}

function bekijkRecht(vestigingId: string | null) {
  return vestigingId === null ? "algemeen.bekijken" : "vestiging.bekijken";
}

/** Vestigingen waarvan de gebruiker (niet-beheerder) de handboekpagina's mag wijzigen. */
function eigenVestigingen(t: readonly RolToewijzing[]): string[] {
  const v = toegestaneVestigingen(t, "vestiging.bewerken");
  return v === "alle" ? [] : v;
}

/** Mag de gebruiker deze pagina wijzigen (beheerder: alles; manager: eigen vestigingspagina's)? */
function magWijzigen(t: readonly RolToewijzing[], vestigingId: string | null) {
  return kan(t, bewerkRecht(vestigingId), vestigingId);
}

/**
 * Welke pagina's mag deze gebruiker zien? (laag 1; RLS dwingt hetzelfde af) Lezers: gepubliceerd
 * en niet gearchiveerd binnen bereik. Pagina's die je mag wijzigen zie je ook als concept.
 */
function zichtbaar(t: readonly RolToewijzing[]): SQL | undefined {
  if (isBeheerder(t)) return undefined;
  const bereik = toegestaneVestigingen(t, "vestiging.bekijken");
  const vestigingen = bereik === "alle" ? [] : bereik;
  const eigen = eigenVestigingen(t);
  const algemeen = t.length > 0 ? isNull(handboekPagina.vestigingId) : sql`false`;
  return and(
    or(
      and(
        isNotNull(handboekPagina.gepubliceerdeVersieId),
        eq(handboekPagina.gearchiveerd, false),
        vestigingen.length > 0 ? or(algemeen, inArray(handboekPagina.vestigingId, vestigingen)) : algemeen,
      ),
      eigen.length > 0 ? inArray(handboekPagina.vestigingId, eigen) : undefined,
    ),
    nietVerborgen,
  );
}

/**
 * Verborgen (SPEC §13.28) of verwijderd: de pagina zelf of haar hoofdstuk. Alleen de beheerder ziet
 * die; verwijderen en terugzetten is aan de beheerder.
 */
const nietVerborgen = and(
  eq(handboekPagina.verborgen, false),
  eq(handboekPagina.gearchiveerd, false),
  sql`${handboekPagina.hoofdstukId} not in (select id from handboek_hoofdstuk where verborgen or gearchiveerd)`,
);

async function context(tx: Tx, gebruikerId: string) {
  const t = await rolToewijzingen(tx, gebruikerId);
  const beheerder = isBeheerder(t);
  // Mag pagina's aanmaken (beheerder overal; manager voor de eigen vestiging).
  return { t, beheerder, magMaken: beheerder || eigenVestigingen(t).length > 0 };
}

async function paginaOfFout(tx: Tx, paginaId: string) {
  const parsed = id.safeParse(paginaId);
  if (!parsed.success) throw new GeenToegangFout();
  const [p] = await tx.select().from(handboekPagina).where(eq(handboekPagina.id, parsed.data));
  if (!p) throw new GeenToegangFout();
  return p;
}

/** Wijzigrecht op de pagina, en (behalve voor de beheerder) niet verborgen of in een verborgen hoofdstuk. */
async function vereisZichtbaarBewerkbaar(tx: Tx, gebruikerId: string, p: typeof handboekPagina.$inferSelect) {
  const t = await rolToewijzingen(tx, gebruikerId);
  vereisRecht(t, bewerkRecht(p.vestigingId), p.vestigingId);
  if (isBeheerder(t)) return;
  const [h] = await tx.select({ verborgen: handboekHoofdstuk.verborgen }).from(handboekHoofdstuk).where(eq(handboekHoofdstuk.id, p.hoofdstukId));
  if (p.verborgen || h?.verborgen) throw new GeenToegangFout();
}

async function laatsteVersie(tx: Tx, paginaId: string) {
  const [v] = await tx
    .select()
    .from(handboekVersie)
    .where(eq(handboekVersie.paginaId, paginaId))
    .orderBy(desc(handboekVersie.versienummer))
    .limit(1);
  if (!v) throw new Error("Pagina zonder versie.");
  return v;
}

// ---------------------------------------------------------------- lezen

export type HoofdstukKaart = {
  id: string;
  naam: string;
  omschrijving: string | null;
  icoon: string;
  gearchiveerd: boolean;
  verborgen: boolean;
  nummer: string | null;
  aantalPaginas: number;
};

/** Startpagina handboek: hoofdstukken als tegels. Lezers zien alleen hoofdstukken met inhoud. */
export async function hoofdstukken(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder, magMaken } = await context(tx, gebruikerId);
    const rijen = await tx
      .select()
      .from(handboekHoofdstuk)
      .where(beheerder ? undefined : and(eq(handboekHoofdstuk.gearchiveerd, false), eq(handboekHoofdstuk.verborgen, false)))
      .orderBy(asc(handboekHoofdstuk.volgorde), asc(handboekHoofdstuk.naam));
    const tellingen = await tx
      .select({ hoofdstukId: handboekPagina.hoofdstukId, aantal: sql<number>`count(*)::int` })
      .from(handboekPagina)
      .where(and(eq(handboekPagina.gearchiveerd, false), zichtbaar(t)))
      .groupBy(handboekPagina.hoofdstukId);
    const telling = new Map(tellingen.map((r) => [r.hoofdstukId, r.aantal]));
    const kaarten: HoofdstukKaart[] = rijen.map((h) => ({
      id: h.id,
      naam: h.naam,
      omschrijving: h.omschrijving,
      icoon: h.icoon,
      gearchiveerd: h.gearchiveerd,
      verborgen: h.verborgen,
      nummer: h.nummer,
      aantalPaginas: telling.get(h.id) ?? 0,
    }));
    // Wie pagina's mag maken, ziet ook lege hoofdstukken (om er een pagina in te zetten).
    return { beheerder, magMaken, hoofdstukken: magMaken ? kaarten : kaarten.filter((k) => k.aantalPaginas > 0) };
  });
}

export type PaginaRegel = {
  id: string;
  titel: string;
  nummer: string | null;
  vestigingId: string | null;
  vestigingNaam: string | null;
  gepubliceerd: boolean;
  heeftConcept: boolean;
  gearchiveerd: boolean;
  verborgen: boolean;
  magWijzigen: boolean;
};

/** Eén hoofdstuk met de pagina's die de gebruiker mag zien. `null` = niet gevonden/geen toegang. */
export async function hoofdstukMetPaginas(gebruikerId: string, hoofdstukId: string) {
  const parsed = id.safeParse(hoofdstukId);
  if (!parsed.success) return null;
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder, magMaken } = await context(tx, gebruikerId);
    const [h] = await tx.select().from(handboekHoofdstuk).where(eq(handboekHoofdstuk.id, parsed.data));
    if (!h || ((h.gearchiveerd || h.verborgen) && !beheerder)) return null;
    const paginas = await paginaLijst(tx, t, h.id);
    if (!magMaken && paginas.length === 0) return null;
    return { beheerder, magMaken, hoofdstuk: h, paginas };
  });
}

async function paginaLijst(tx: Tx, t: readonly RolToewijzing[], hoofdstukId: string): Promise<PaginaRegel[]> {
  const laatste = tx
    .select({ paginaId: handboekVersie.paginaId, nr: max(handboekVersie.versienummer).as("nr") })
    .from(handboekVersie)
    .groupBy(handboekVersie.paginaId)
    .as("laatste");
  const gepubliceerd = tx
    .select({ id: handboekVersie.id, nr: handboekVersie.versienummer })
    .from(handboekVersie)
    .as("gepubliceerd");
  const rijen = await tx
    .select({
      id: handboekPagina.id,
      titel: handboekPagina.titel,
      nummer: handboekPagina.nummer,
      vestigingId: handboekPagina.vestigingId,
      vestigingNaam: vestiging.naam,
      gepubliceerdeVersieId: handboekPagina.gepubliceerdeVersieId,
      gearchiveerd: handboekPagina.gearchiveerd,
      verborgen: handboekPagina.verborgen,
      laatsteNr: laatste.nr,
      gepubliceerdNr: gepubliceerd.nr,
    })
    .from(handboekPagina)
    .leftJoin(vestiging, eq(vestiging.id, handboekPagina.vestigingId))
    .leftJoin(laatste, eq(laatste.paginaId, handboekPagina.id))
    .leftJoin(gepubliceerd, eq(gepubliceerd.id, handboekPagina.gepubliceerdeVersieId))
    .where(and(eq(handboekPagina.hoofdstukId, hoofdstukId), zichtbaar(t)))
    .orderBy(asc(handboekPagina.gearchiveerd), asc(handboekPagina.volgorde), asc(handboekPagina.titel));
  return rijen.map((r) => {
    const wijzigen = magWijzigen(t, r.vestigingId);
    return {
      id: r.id,
      titel: r.titel,
      nummer: r.nummer,
      vestigingId: r.vestigingId,
      vestigingNaam: r.vestigingNaam,
      gepubliceerd: r.gepubliceerdeVersieId !== null,
      heeftConcept: wijzigen && (r.gepubliceerdNr === null || (r.laatsteNr ?? 0) > r.gepubliceerdNr),
      gearchiveerd: r.gearchiveerd,
      verborgen: r.verborgen,
      magWijzigen: wijzigen,
    };
  });
}

export type NavigatieSectie = {
  id: string;
  naam: string;
  nummer: string | null;
  icoon: string;
  paginas: { id: string; titel: string; nummer: string | null; vestigingCode: string | null; concept: boolean }[];
};

/**
 * Zijbalk van het handboek: secties (hoofdstukken) met de pagina's die de gebruiker mag zien.
 * Gearchiveerde hoofdstukken en pagina's staan er niet in. Lezers zien alleen secties met inhoud.
 */
export async function navigatie(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const secties = await tx
      .select({
        id: handboekHoofdstuk.id,
        naam: handboekHoofdstuk.naam,
        nummer: handboekHoofdstuk.nummer,
        icoon: handboekHoofdstuk.icoon,
      })
      .from(handboekHoofdstuk)
      .where(and(eq(handboekHoofdstuk.gearchiveerd, false), beheerder ? undefined : eq(handboekHoofdstuk.verborgen, false)))
      .orderBy(asc(handboekHoofdstuk.volgorde), asc(handboekHoofdstuk.naam));
    const laatste = tx
      .select({ paginaId: handboekVersie.paginaId, nr: max(handboekVersie.versienummer).as("nr") })
      .from(handboekVersie)
      .groupBy(handboekVersie.paginaId)
      .as("laatste");
    const gepubliceerd = tx
      .select({ id: handboekVersie.id, nr: handboekVersie.versienummer })
      .from(handboekVersie)
      .as("gepubliceerd");
    const paginas = await tx
      .select({
        id: handboekPagina.id,
        hoofdstukId: handboekPagina.hoofdstukId,
        titel: handboekPagina.titel,
        nummer: handboekPagina.nummer,
        vestigingId: handboekPagina.vestigingId,
        vestigingCode: vestiging.code,
        laatsteNr: laatste.nr,
        gepubliceerdNr: gepubliceerd.nr,
      })
      .from(handboekPagina)
      .leftJoin(vestiging, eq(vestiging.id, handboekPagina.vestigingId))
      .leftJoin(laatste, eq(laatste.paginaId, handboekPagina.id))
      .leftJoin(gepubliceerd, eq(gepubliceerd.id, handboekPagina.gepubliceerdeVersieId))
      .where(and(eq(handboekPagina.gearchiveerd, false), zichtbaar(t)))
      .orderBy(asc(handboekPagina.volgorde), asc(handboekPagina.titel));
    const perSectie = new Map<string, NavigatieSectie["paginas"]>();
    for (const p of paginas) {
      const lijst = perSectie.get(p.hoofdstukId) ?? [];
      lijst.push({
        id: p.id,
        titel: p.titel,
        nummer: p.nummer,
        vestigingCode: p.vestigingCode,
        concept: magWijzigen(t, p.vestigingId) && (p.gepubliceerdNr === null || (p.laatsteNr ?? 0) > p.gepubliceerdNr),
      });
      perSectie.set(p.hoofdstukId, lijst);
    }
    const uit: NavigatieSectie[] = secties.map((s) => ({
      ...s,
      paginas: perSectie.get(s.id) ?? [],
    }));
    return { beheerder, secties: beheerder ? uit : uit.filter((s) => s.paginas.length > 0) };
  });
}

const zoekSchema = z.string().trim().min(2).max(100);

export type Zoekresultaat = {
  paginaId: string;
  titel: string;
  nummer: string | null;
  hoofdstukNaam: string;
  vestigingNaam: string | null;
  fragment: string;
};

/** Tekst uit Tiptap-JSON (alle `text`-velden) als één regel. */
function platteTekst(teksten: unknown): string {
  return Array.isArray(teksten)
    ? teksten
        .filter((t) => typeof t === "string")
        .join(" ")
        .replace(/\s+/g, " ")
    : "";
}

function fragmentRond(tekst: string, term: string): string {
  const i = tekst.toLowerCase().indexOf(term.toLowerCase());
  if (i === -1) return tekst.slice(0, 140) + (tekst.length > 140 ? "…" : "");
  const begin = Math.max(0, i - 60);
  const eind = Math.min(tekst.length, i + term.length + 80);
  return (begin > 0 ? "…" : "") + tekst.slice(begin, eind) + (eind < tekst.length ? "…" : "");
}

/**
 * Zoeken op titel en tekst, alleen in wat de gebruiker mag zien. Lezers zoeken in de
 * gepubliceerde versie; wie een pagina mag wijzigen in de laatste versie. `null` = ongeldige zoekterm.
 */
export async function zoek(gebruikerId: string, term: string): Promise<Zoekresultaat[] | null> {
  const parsed = zoekSchema.safeParse(term);
  if (!parsed.success) return null;
  const q = parsed.data;
  // LIKE-jokertekens (% _ \) letterlijk zoeken.
  const patroon = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const laatste = sql`(select ${handboekVersie.id} from ${handboekVersie} where ${handboekVersie.paginaId} = ${handboekPagina.id} order by ${handboekVersie.versienummer} desc limit 1)`;
    const eigen = eigenVestigingen(t);
    // Wie een pagina mag wijzigen, zoekt in de laatste versie; anderen in de gepubliceerde.
    const versieId = beheerder
      ? laatste
      : eigen.length > 0
        ? sql`case when ${inArray(handboekPagina.vestigingId, eigen)} then ${laatste} else ${handboekPagina.gepubliceerdeVersieId} end`
        : sql`${handboekPagina.gepubliceerdeVersieId}`;
    const teksten = sql<unknown>`jsonb_path_query_array(${handboekVersie.inhoud}, '$.**.text')`;
    const rijen = await tx
      .select({
        paginaId: handboekPagina.id,
        titel: handboekVersie.titel,
        nummer: handboekPagina.nummer,
        hoofdstukNaam: handboekHoofdstuk.naam,
        vestigingNaam: vestiging.naam,
        teksten,
      })
      .from(handboekPagina)
      .innerJoin(handboekVersie, eq(handboekVersie.id, versieId))
      .innerJoin(handboekHoofdstuk, eq(handboekHoofdstuk.id, handboekPagina.hoofdstukId))
      .leftJoin(vestiging, eq(vestiging.id, handboekPagina.vestigingId))
      .where(
        and(
          eq(handboekPagina.gearchiveerd, false),
          eq(handboekHoofdstuk.gearchiveerd, false),
          zichtbaar(t),
          or(ilike(handboekVersie.titel, patroon), sql`${teksten}::text ilike ${patroon}`),
        ),
      )
      .orderBy(
        asc(handboekHoofdstuk.volgorde),
        asc(handboekPagina.volgorde),
        asc(handboekVersie.titel),
      )
      .limit(50);
    return rijen.map((r) => ({
      paginaId: r.paginaId,
      titel: r.titel,
      nummer: r.nummer,
      hoofdstukNaam: r.hoofdstukNaam,
      vestigingNaam: r.vestigingNaam,
      fragment: fragmentRond(platteTekst(r.teksten), q),
    }));
  });
}

export type VersieWeergave = {
  id: string;
  versienummer: number;
  titel: string;
  inhoud: InhoudNode;
  gewijzigdOp: Date;
  gewijzigdDoor: string;
};

/**
 * Pagina om te tonen. Lezers: de gepubliceerde versie. Wie mag wijzigen: de laatste versie (concept)
 * plus de status. `null` = niet gevonden of geen toegang (zelfde antwoord).
 */
export async function paginaWeergave(gebruikerId: string, paginaId: string) {
  const parsed = id.safeParse(paginaId);
  if (!parsed.success) return null;
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const [p] = await tx
      .select({
        pagina: handboekPagina,
        vestigingNaam: vestiging.naam,
        hoofdstukNaam: handboekHoofdstuk.naam,
        hoofdstukVerborgen: handboekHoofdstuk.verborgen,
      })
      .from(handboekPagina)
      .innerJoin(handboekHoofdstuk, eq(handboekHoofdstuk.id, handboekPagina.hoofdstukId))
      .leftJoin(vestiging, eq(vestiging.id, handboekPagina.vestigingId))
      .where(and(eq(handboekPagina.id, parsed.data), zichtbaar(t)));
    if (!p) return null;
    vereisRecht(t, bekijkRecht(p.pagina.vestigingId), p.pagina.vestigingId);

    const wijzigen = magWijzigen(t, p.pagina.vestigingId);
    const versieId = wijzigen ? (await laatsteVersie(tx, p.pagina.id)).id : p.pagina.gepubliceerdeVersieId;
    if (!versieId) return null;
    const versie = await versieMetAuteur(tx, versieId);
    if (!versie) return null;

    const broers = await paginaLijst(tx, t, p.pagina.hoofdstukId);
    const zichtbareBroers = broers.filter((b) => !b.gearchiveerd);
    const plek = zichtbareBroers.findIndex((b) => b.id === p.pagina.id);

    return {
      beheerder,
      magWijzigen: wijzigen,
      pagina: {
        id: p.pagina.id,
        titel: p.pagina.titel,
        nummer: p.pagina.nummer,
        hoofdstukId: p.pagina.hoofdstukId,
        hoofdstukNaam: p.hoofdstukNaam,
        vestigingId: p.pagina.vestigingId,
        vestigingNaam: p.vestigingNaam,
        gearchiveerd: p.pagina.gearchiveerd,
        verborgen: p.pagina.verborgen || p.hoofdstukVerborgen,
        gepubliceerdeVersieId: p.pagina.gepubliceerdeVersieId,
      },
      versie,
      isConcept: wijzigen && versie.id !== p.pagina.gepubliceerdeVersieId,
      vorige: plek > 0 ? zichtbareBroers[plek - 1]! : null,
      volgende: plek >= 0 && plek < zichtbareBroers.length - 1 ? zichtbareBroers[plek + 1]! : null,
    };
  });
}

async function versieMetAuteur(tx: Tx, versieId: string): Promise<VersieWeergave | null> {
  const [v] = await tx
    .select({
      id: handboekVersie.id,
      versienummer: handboekVersie.versienummer,
      titel: handboekVersie.titel,
      inhoud: handboekVersie.inhoud,
      gewijzigdOp: handboekVersie.gewijzigdOp,
      gewijzigdDoor: gebruiker.name,
    })
    .from(handboekVersie)
    .innerJoin(gebruiker, eq(gebruiker.id, handboekVersie.gewijzigdDoor))
    .where(eq(handboekVersie.id, versieId));
  return v ? { ...v, inhoud: v.inhoud as InhoudNode } : null;
}

/** Versiegeschiedenis (wie de pagina mag wijzigen). */
export async function versies(gebruikerId: string, paginaId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    await vereisZichtbaarBewerkbaar(tx, gebruikerId, p);
    const rijen = await tx
      .select({
        id: handboekVersie.id,
        versienummer: handboekVersie.versienummer,
        titel: handboekVersie.titel,
        bron: handboekVersie.bron,
        gewijzigdOp: handboekVersie.gewijzigdOp,
        gewijzigdDoor: gebruiker.name,
      })
      .from(handboekVersie)
      .innerJoin(gebruiker, eq(gebruiker.id, handboekVersie.gewijzigdDoor))
      .where(eq(handboekVersie.paginaId, p.id))
      .orderBy(desc(handboekVersie.versienummer));
    const publicaties = await tx
      .select({ versieId: handboekPublicatie.versieId, actie: handboekPublicatie.actie, op: handboekPublicatie.op })
      .from(handboekPublicatie)
      .where(eq(handboekPublicatie.paginaId, p.id))
      .orderBy(desc(handboekPublicatie.op));
    return {
      pagina: { id: p.id, titel: p.titel, gepubliceerdeVersieId: p.gepubliceerdeVersieId },
      versies: rijen,
      publicaties,
    };
  });
}

/** Eén oude versie bekijken (wie de pagina mag wijzigen). */
export async function versieBekijken(gebruikerId: string, paginaId: string, versieId: string) {
  const v = id.safeParse(versieId);
  if (!v.success) throw new GeenToegangFout();
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    await vereisZichtbaarBewerkbaar(tx, gebruikerId, p);
    const versie = await versieMetAuteur(tx, v.data);
    if (!versie) throw new GeenToegangFout();
    const [eigen] = await tx
      .select({ id: handboekVersie.id })
      .from(handboekVersie)
      .where(and(eq(handboekVersie.id, v.data), eq(handboekVersie.paginaId, p.id)));
    if (!eigen) throw new GeenToegangFout();
    return { pagina: { id: p.id, titel: p.titel }, versie };
  });
}

/**
 * Bereik om te kiezen bij een pagina: `algemeen` (alleen beheerder) en de vestigingen waarvoor
 * de gebruiker pagina's mag wijzigen (beheerder: alle; manager: eigen vestiging).
 */
export async function vestigingenVoorBereik(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const t = await rolToewijzingen(tx, gebruikerId);
    const beheerder = isBeheerder(t);
    const eigen = eigenVestigingen(t);
    if (!beheerder && eigen.length === 0) return { algemeen: false, vestigingen: [] };
    const vestigingen = await tx
      .select({ id: vestiging.id, code: vestiging.code, naam: vestiging.naam })
      .from(vestiging)
      .where(and(eq(vestiging.actief, true), beheerder ? undefined : inArray(vestiging.id, eigen)))
      .orderBy(asc(vestiging.naam));
    return { algemeen: beheerder, vestigingen };
  });
}

// ---------------------------------------------------------------- hoofdstukken beheren

const hoofdstukSchema = z.object({
  naam: z.string().trim().min(1, "Naam is verplicht.").max(80),
  omschrijving: z.string().trim().max(200).optional().transform((o) => o || null),
  icoon: z.enum(HOOFDSTUK_ICONEN),
});
export type HoofdstukInvoer = z.input<typeof hoofdstukSchema>;

export async function maakHoofdstuk(gebruikerId: string, invoer: HoofdstukInvoer) {
  const data = hoofdstukSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "algemeen.bewerken", null);
    const [{ hoogste } = { hoogste: null }] = await tx
      .select({ hoogste: max(handboekHoofdstuk.volgorde) })
      .from(handboekHoofdstuk);
    const [h] = await tx
      .insert(handboekHoofdstuk)
      .values({ ...data, volgorde: (hoogste ?? 0) + 1 })
      .returning({ id: handboekHoofdstuk.id });
    await hernummer(tx, gebruikerId);
    return h!;
  });
}

export async function wijzigHoofdstuk(gebruikerId: string, hoofdstukId: string, invoer: HoofdstukInvoer) {
  const data = hoofdstukSchema.parse(invoer);
  const hid = id.parse(hoofdstukId);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "algemeen.bewerken", null);
    const r = await tx.update(handboekHoofdstuk).set(data).where(eq(handboekHoofdstuk.id, hid)).returning();
    if (r.length === 0) throw new GeenToegangFout();
    await hernummer(tx, gebruikerId);
  });
}

export async function verplaatsHoofdstuk(gebruikerId: string, hoofdstukId: string, richting: "omhoog" | "omlaag") {
  const hid = id.parse(hoofdstukId);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "algemeen.bewerken", null);
    const lijst = await tx
      .select({ id: handboekHoofdstuk.id })
      .from(handboekHoofdstuk)
      .orderBy(asc(handboekHoofdstuk.volgorde), asc(handboekHoofdstuk.naam));
    await herorden(lijst.map((r) => r.id), hid, richting, (rid, volgorde) =>
      tx.update(handboekHoofdstuk).set({ volgorde }).where(eq(handboekHoofdstuk.id, rid)),
    );
    await hernummer(tx, gebruikerId);
  });
}

/** Archiveren mag alleen als er geen actieve pagina's meer in staan (niets gaat verloren). */
export async function zetHoofdstukGearchiveerd(gebruikerId: string, hoofdstukId: string, gearchiveerd: boolean) {
  const hid = id.parse(hoofdstukId);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "algemeen.bewerken", null);
    if (gearchiveerd) {
      const [{ aantal } = { aantal: 0 }] = await tx
        .select({ aantal: sql<number>`count(*)::int` })
        .from(handboekPagina)
        .where(and(eq(handboekPagina.hoofdstukId, hid), eq(handboekPagina.gearchiveerd, false)));
      if (aantal > 0) throw new GebruikersFout("Dit hoofdstuk heeft nog pagina's. Archiveer of verplaats die eerst.");
    }
    await tx.update(handboekHoofdstuk).set({ gearchiveerd }).where(eq(handboekHoofdstuk.id, hid));
    await hernummer(tx, gebruikerId);
  });
}

async function herorden(
  ids: string[],
  doel: string,
  richting: "omhoog" | "omlaag",
  zet: (id: string, volgorde: number) => Promise<unknown>,
) {
  const i = ids.indexOf(doel);
  if (i === -1) throw new GeenToegangFout();
  const j = richting === "omhoog" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  for (const [volgorde, rid] of ids.entries()) await zet(rid, volgorde + 1);
}

// ---------------------------------------------------------------- sectienummering

/**
 * Sectienummers opnieuw bepalen (nummering.ts) en opslaan. Alleen als beheerder: die ziet de hele
 * structuur. Wijzigt een manager iets aan de structuur, dan volgt het nummer bij de volgende
 * wijziging door een beheerder.
 */
export async function hernummer(tx: Tx, gebruikerId: string) {
  if (!isBeheerder(await rolToewijzingen(tx, gebruikerId))) return;
  const hfd = await tx
    .select({ id: handboekHoofdstuk.id, naam: handboekHoofdstuk.naam, nummer: handboekHoofdstuk.nummer, telt: sql<boolean>`not (${handboekHoofdstuk.gearchiveerd} or ${handboekHoofdstuk.verborgen})` })
    .from(handboekHoofdstuk)
    .orderBy(asc(handboekHoofdstuk.volgorde), asc(handboekHoofdstuk.naam));
  const pag = await tx
    .select({
      id: handboekPagina.id,
      hoofdstukId: handboekPagina.hoofdstukId,
      titel: handboekPagina.titel,
      vestigingNaam: vestiging.naam,
      nummer: handboekPagina.nummer,
      telt: sql<boolean>`not (${handboekPagina.gearchiveerd} or ${handboekPagina.verborgen})`,
    })
    .from(handboekPagina)
    .leftJoin(vestiging, eq(vestiging.id, handboekPagina.vestigingId))
    .orderBy(asc(handboekPagina.volgorde), asc(handboekPagina.titel));
  const nummers = nummering(hfd.filter((h) => h.telt), pag.filter((p) => p.telt));
  for (const h of hfd) {
    const n = nummers.get(h.id) ?? null;
    if (n !== h.nummer) await tx.update(handboekHoofdstuk).set({ nummer: n }).where(eq(handboekHoofdstuk.id, h.id));
  }
  for (const p of pag) {
    const n = nummers.get(p.id) ?? null;
    if (n !== p.nummer) await tx.update(handboekPagina).set({ nummer: n }).where(eq(handboekPagina.id, p.id));
  }
}

// ---------------------------------------------------------------- pagina's beheren

const nieuwePaginaSchema = z.object({
  hoofdstukId: z.uuid(),
  vestigingId: z.uuid().nullable(),
  titel: z.string().trim().min(1, "Titel is verplicht.").max(150),
});

export async function maakPagina(gebruikerId: string, invoer: z.input<typeof nieuwePaginaSchema>) {
  const data = nieuwePaginaSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), bewerkRecht(data.vestigingId), data.vestigingId);
    const [{ hoogste } = { hoogste: null }] = await tx
      .select({ hoogste: max(handboekPagina.volgorde) })
      .from(handboekPagina)
      .where(eq(handboekPagina.hoofdstukId, data.hoofdstukId));
    const [p] = await tx
      .insert(handboekPagina)
      .values({ ...data, volgorde: (hoogste ?? 0) + 1, aangemaaktDoor: gebruikerId })
      .returning({ id: handboekPagina.id });
    await tx.insert(handboekVersie).values({
      paginaId: p!.id,
      versienummer: 1,
      titel: data.titel,
      inhoud: LEGE_INHOUD,
      gewijzigdDoor: gebruikerId,
    });
    await hernummer(tx, gebruikerId);
    return p!;
  });
}

const opslaanSchema = z.object({
  titel: z.string().trim().min(1, "Titel is verplicht.").max(150),
  inhoud: inhoudSchema,
  /** Versie waarop de bewerking is gebaseerd; voorkomt dat twee beheerders elkaar overschrijven. */
  basisVersie: z.number().int().positive(),
});

/** Opslaan = altijd een nieuwe versie (concept). */
export async function slaPaginaOp(gebruikerId: string, paginaId: string, invoer: z.input<typeof opslaanSchema>) {
  const data = opslaanSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    vereisRecht(await rolToewijzingen(tx, gebruikerId), bewerkRecht(p.vestigingId), p.vestigingId);
    const laatste = await laatsteVersie(tx, p.id);
    if (laatste.versienummer !== data.basisVersie) {
      throw new GebruikersFout(
        "Deze pagina is intussen door iemand anders gewijzigd. Kopieer je tekst en laad de pagina opnieuw.",
      );
    }
    const [v] = await tx
      .insert(handboekVersie)
      .values({
        paginaId: p.id,
        versienummer: laatste.versienummer + 1,
        titel: data.titel,
        inhoud: data.inhoud,
        gewijzigdDoor: gebruikerId,
      })
      .returning({ id: handboekVersie.id, versienummer: handboekVersie.versienummer });
    if (!p.gepubliceerdeVersieId) {
      await tx.update(handboekPagina).set({ titel: data.titel }).where(eq(handboekPagina.id, p.id));
      await hernummer(tx, gebruikerId);
    }
    return v!;
  });
}

/** Publiceren vraagt de bevestiging "Is deze tekst goedgekeurd door Os?" (SPEC §10.1). */
export async function publiceer(gebruikerId: string, paginaId: string, versieId: string, goedgekeurd: boolean) {
  if (goedgekeurd !== true) throw new GebruikersFout("Bevestig dat de tekst is goedgekeurd door Os.");
  const vid = id.parse(versieId);
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    vereisRecht(await rolToewijzingen(tx, gebruikerId), bewerkRecht(p.vestigingId), p.vestigingId);
    const [v] = await tx
      .select()
      .from(handboekVersie)
      .where(and(eq(handboekVersie.id, vid), eq(handboekVersie.paginaId, p.id)));
    if (!v) throw new GeenToegangFout();
    await tx
      .update(handboekPagina)
      .set({ gepubliceerdeVersieId: v.id, titel: v.titel })
      .where(eq(handboekPagina.id, p.id));
    await tx.insert(handboekPublicatie).values({ paginaId: p.id, versieId: v.id, actie: "gepubliceerd", door: gebruikerId });
    await hernummer(tx, gebruikerId);
  });
}

/** Publicatie intrekken: pagina is daarna alleen nog zichtbaar voor wie hem mag wijzigen. */
export async function trekIn(gebruikerId: string, paginaId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    vereisRecht(await rolToewijzingen(tx, gebruikerId), bewerkRecht(p.vestigingId), p.vestigingId);
    if (!p.gepubliceerdeVersieId) return;
    await tx.update(handboekPagina).set({ gepubliceerdeVersieId: null }).where(eq(handboekPagina.id, p.id));
    await tx.insert(handboekPublicatie).values({ paginaId: p.id, actie: "ingetrokken", door: gebruikerId });
  });
}

/** Herstellen = nieuwe versie met de oude inhoud; de geschiedenis blijft intact. */
export async function herstel(gebruikerId: string, paginaId: string, versieId: string) {
  const vid = id.parse(versieId);
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    vereisRecht(await rolToewijzingen(tx, gebruikerId), bewerkRecht(p.vestigingId), p.vestigingId);
    const [oud] = await tx
      .select()
      .from(handboekVersie)
      .where(and(eq(handboekVersie.id, vid), eq(handboekVersie.paginaId, p.id)));
    if (!oud) throw new GeenToegangFout();
    const laatste = await laatsteVersie(tx, p.id);
    const [v] = await tx
      .insert(handboekVersie)
      .values({
        paginaId: p.id,
        versienummer: laatste.versienummer + 1,
        titel: oud.titel,
        inhoud: oud.inhoud,
        bron: "herstel",
        hersteldVanId: oud.id,
        gewijzigdDoor: gebruikerId,
      })
      .returning({ id: handboekVersie.id, versienummer: handboekVersie.versienummer });
    return v!;
  });
}

const paginaInstellingenSchema = z.object({
  hoofdstukId: z.uuid(),
  vestigingId: z.uuid().nullable(),
});

/** Hoofdstuk of bereik wijzigen. Recht nodig op zowel het oude als het nieuwe bereik. */
export async function wijzigPaginaInstellingen(
  gebruikerId: string,
  paginaId: string,
  invoer: z.input<typeof paginaInstellingenSchema>,
) {
  const data = paginaInstellingenSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    const t = await rolToewijzingen(tx, gebruikerId);
    vereisRecht(t, bewerkRecht(p.vestigingId), p.vestigingId);
    vereisRecht(t, bewerkRecht(data.vestigingId), data.vestigingId);
    await tx.update(handboekPagina).set(data).where(eq(handboekPagina.id, p.id));
    await hernummer(tx, gebruikerId);
  });
}

/** Volgorde binnen een hoofdstuk: alleen beheerder (gedeeld met algemene en andere vestigingspagina's). */
export async function verplaatsPagina(gebruikerId: string, paginaId: string, richting: "omhoog" | "omlaag") {
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    if (!isBeheerder(await rolToewijzingen(tx, gebruikerId))) throw new GeenToegangFout();
    const lijst = await tx
      .select({ id: handboekPagina.id })
      .from(handboekPagina)
      .where(and(eq(handboekPagina.hoofdstukId, p.hoofdstukId), eq(handboekPagina.gearchiveerd, false)))
      .orderBy(asc(handboekPagina.volgorde), asc(handboekPagina.titel));
    await herorden(lijst.map((r) => r.id), p.id, richting, (rid, volgorde) =>
      tx.update(handboekPagina).set({ volgorde }).where(eq(handboekPagina.id, rid)),
    );
    await hernummer(tx, gebruikerId);
  });
}

/** Archiveren i.p.v. verwijderen (SPEC §10.1): verdwijnt voor lezers, geschiedenis blijft. */
export async function zetPaginaGearchiveerd(gebruikerId: string, paginaId: string, gearchiveerd: boolean) {
  return withGebruiker(gebruikerId, async (tx) => {
    // Verwijderen en terugzetten: alleen de beheerder (BESLUITEN 2026-12-14; RLS-trigger als vangnet).
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "algemeen.bewerken", null);
    const p = await paginaOfFout(tx, paginaId);
    await tx.update(handboekPagina).set({ gearchiveerd }).where(eq(handboekPagina.id, p.id));
    await hernummer(tx, gebruikerId);
  });
}

/**
 * Verwijderen (alleen beheerder): pagina's en hoofdstukken verdwijnen uit het handboek. Een
 * hoofdstuk neemt zijn pagina's mee. Technisch gearchiveerd: versies blijven bewaard
 * (onveranderbaar) en de beheerder kan het terugzetten.
 */
export async function verwijder(gebruikerId: string, invoer: { paginas?: string[]; hoofdstukken?: string[] }) {
  const i = z
    .object({ paginas: z.array(id).max(500).default([]), hoofdstukken: z.array(id).max(100).default([]) })
    .refine((x) => x.paginas.length + x.hoofdstukken.length > 0)
    .parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "algemeen.bewerken", null);
    if (i.paginas.length) await tx.update(handboekPagina).set({ gearchiveerd: true }).where(inArray(handboekPagina.id, i.paginas));
    if (i.hoofdstukken.length) {
      await tx.update(handboekPagina).set({ gearchiveerd: true }).where(inArray(handboekPagina.hoofdstukId, i.hoofdstukken));
      await tx.update(handboekHoofdstuk).set({ gearchiveerd: true }).where(inArray(handboekHoofdstuk.id, i.hoofdstukken));
    }
    await hernummer(tx, gebruikerId);
    return null;
  });
}

// ---------------------------------------------------------------- zichtbaarheid (SPEC §13.28)

const verbergSchema = z.object({ ids: z.array(id).min(1).max(500), verborgen: z.boolean() });

/** Hoofdstukken verbergen of tonen (alleen beheerder). De pagina's erin houden hun eigen stand. */
export async function zetHoofdstukVerborgen(gebruikerId: string, invoer: z.input<typeof verbergSchema>) {
  const i = verbergSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    vereisRecht(await rolToewijzingen(tx, gebruikerId), "algemeen.bewerken", null);
    await tx.update(handboekHoofdstuk).set({ verborgen: i.verborgen }).where(inArray(handboekHoofdstuk.id, i.ids));
    await hernummer(tx, gebruikerId);
    return null;
  });
}

/** Pagina's verbergen of tonen: beheerder alle, manager die van de eigen vestiging. */
export async function zetPaginaVerborgen(gebruikerId: string, invoer: z.input<typeof verbergSchema>) {
  const i = verbergSchema.parse(invoer);
  return withGebruiker(gebruikerId, async (tx) => {
    const t = await rolToewijzingen(tx, gebruikerId);
    const rijen = await tx.select().from(handboekPagina).where(inArray(handboekPagina.id, i.ids));
    if (rijen.length !== new Set(i.ids).size || rijen.some((p) => !magWijzigen(t, p.vestigingId))) throw new GeenToegangFout();
    await tx.update(handboekPagina).set({ verborgen: i.verborgen }).where(inArray(handboekPagina.id, i.ids));
    await hernummer(tx, gebruikerId);
    return null;
  });
}

export type BeheerHoofdstuk = {
  id: string;
  naam: string;
  nummer: string | null;
  verborgen: boolean;
  paginas: { id: string; titel: string; nummer: string | null; vestigingNaam: string | null; verborgen: boolean; status: PaginaStatus }[];
};
/** concept = nooit gepubliceerd; wijzigingen = gepubliceerd met een nieuwer concept. */
export type PaginaStatus = "concept" | "wijzigingen" | "gepubliceerd";

/**
 * Beheeroverzicht van het handboek: beheerder alle hoofdstukken en pagina's; manager alleen de
 * pagina's van de eigen vestiging (in niet-verborgen hoofdstukken). Gearchiveerde blijven weg.
 */
export async function handboekBeheer(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    const { t, beheerder } = await context(tx, gebruikerId);
    const eigen = eigenVestigingen(t);
    if (!beheerder && eigen.length === 0) return null;
    const hoofdstukRijen = await tx
      .select()
      .from(handboekHoofdstuk)
      .where(and(eq(handboekHoofdstuk.gearchiveerd, false), beheerder ? undefined : eq(handboekHoofdstuk.verborgen, false)))
      .orderBy(asc(handboekHoofdstuk.volgorde), asc(handboekHoofdstuk.naam));
    const laatste = tx
      .select({ paginaId: handboekVersie.paginaId, nr: max(handboekVersie.versienummer).as("nr") })
      .from(handboekVersie)
      .groupBy(handboekVersie.paginaId)
      .as("laatste");
    const paginas = await tx
      .select({
        id: handboekPagina.id,
        hoofdstukId: handboekPagina.hoofdstukId,
        titel: handboekPagina.titel,
        nummer: handboekPagina.nummer,
        vestigingNaam: vestiging.naam,
        verborgen: handboekPagina.verborgen,
        laatsteNr: laatste.nr,
        gepubliceerdNr: handboekVersie.versienummer,
      })
      .from(handboekPagina)
      .leftJoin(vestiging, eq(vestiging.id, handboekPagina.vestigingId))
      .leftJoin(laatste, eq(laatste.paginaId, handboekPagina.id))
      .leftJoin(handboekVersie, eq(handboekVersie.id, handboekPagina.gepubliceerdeVersieId))
      .where(and(eq(handboekPagina.gearchiveerd, false), beheerder ? undefined : inArray(handboekPagina.vestigingId, eigen)))
      .orderBy(asc(handboekPagina.volgorde), asc(handboekPagina.titel));
    const lijst: BeheerHoofdstuk[] = hoofdstukRijen
      .map((h) => ({
        id: h.id,
        naam: h.naam,
        nummer: h.nummer,
        verborgen: h.verborgen,
        paginas: paginas
          .filter((p) => p.hoofdstukId === h.id)
          .map((p) => ({
            id: p.id,
            titel: p.titel,
            nummer: p.nummer,
            vestigingNaam: p.vestigingNaam,
            verborgen: p.verborgen,
            status: (p.gepubliceerdNr === null ? "concept" : (p.laatsteNr ?? 0) > p.gepubliceerdNr ? "wijzigingen" : "gepubliceerd") as PaginaStatus,
          })),
      }))
      .filter((h) => beheerder || h.paginas.length > 0);
    return { beheerder, hoofdstukken: lijst };
  });
}

// ---------------------------------------------------------------- afbeeldingen

export const AFBEELDING_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const MAX_AFBEELDING = 10 * 1024 * 1024;

const afbeeldingSchema = z.object({
  naam: z.string().trim().min(1).max(200),
  type: z.enum(AFBEELDING_TYPES, { error: "Alleen png, jpg, webp of gif." }),
  data: z.instanceof(Uint8Array).refine((d) => d.byteLength <= MAX_AFBEELDING, "Afbeelding is groter dan 10 MB."),
});

/** Afbeelding uploaden voor in een pagina. Geeft de URL terug voor in de editor. */
export async function uploadAfbeelding(
  gebruikerId: string,
  paginaId: string,
  bestand: { naam: string; type: string; data: Uint8Array },
  opslag: Opslag = standaardOpslag(),
) {
  const data = afbeeldingSchema.parse(bestand);
  return withGebruiker(gebruikerId, async (tx) => {
    const p = await paginaOfFout(tx, paginaId);
    vereisRecht(await rolToewijzingen(tx, gebruikerId), bewerkRecht(p.vestigingId), p.vestigingId);
    const sleutel = randomUUID();
    const [b] = await tx
      .insert(handboekBijlage)
      .values({
        paginaId: p.id,
        opslagSleutel: sleutel,
        bestandsnaam: data.naam.replace(/[^\p{L}\p{N} ._-]/gu, "_"),
        mimeType: data.type,
        grootte: data.data.byteLength,
        geuploadDoor: gebruikerId,
      })
      .returning({ id: handboekBijlage.id });
    await opslag.bewaar(sleutel, data.data);
    return { url: `/api/handboek/bestanden/${b!.id}` };
  });
}

/** Bestand ophalen ná rechtencontrole. Niet gevonden en geen recht geven dezelfde fout. */
export async function haalBestand(gebruikerId: string, bestandId: string, opslag: Opslag = standaardOpslag()) {
  const parsed = id.safeParse(bestandId);
  if (!parsed.success) throw new GeenToegangFout();
  return withGebruiker(gebruikerId, async (tx) => {
    const t = await rolToewijzingen(tx, gebruikerId);
    const [r] = await tx
      .select({ bijlage: handboekBijlage, vestigingId: handboekPagina.vestigingId })
      .from(handboekBijlage)
      .innerJoin(handboekPagina, eq(handboekPagina.id, handboekBijlage.paginaId))
      .where(and(eq(handboekBijlage.id, parsed.data), zichtbaar(t)));
    if (!r) throw new GeenToegangFout();
    vereisRecht(t, bekijkRecht(r.vestigingId), r.vestigingId);
    return {
      bestandsnaam: r.bijlage.bestandsnaam,
      mimeType: r.bijlage.mimeType,
      data: await opslag.lees(r.bijlage.opslagSleutel),
    };
  });
}
