/**
 * Handboekimport (SPEC §10.1.1). Alleen beheerders. Eerst een voorbeeld; bevestigen rekent
 * alles opnieuw uit binnen één transactie en gaat alleen door als het plan nog precies gelijk
 * is aan het voorbeeld (controlesom). Mislukt er iets, dan verandert er niets in het handboek.
 * Er wordt nooit iets verwijderd of gearchiveerd en nooit automatisch gepubliceerd.
 */
import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { asc, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { z, ZodError } from "zod";
import {
  handboekBijlage,
  handboekHoofdstuk,
  handboekImport,
  handboekPagina,
  handboekPublicatie,
  handboekVersie,
  vestiging,
} from "@/kern/db/schema";
import { withGebruiker, type Tx } from "@/kern/db/withGebruiker";
import { GebruikersFout } from "@/kern/fouten";
import { standaardOpslag, type Opslag } from "@/kern/opslag";
import { GeenToegangFout, isBeheerder } from "@/kern/rechten";
import { rolToewijzingen } from "@/kern/rechten/toewijzingen";
import { icoonBijTitel } from "../iconen";
import { inhoudSchema, type InhoudNode } from "../inhoud";
import { hernummer } from "../service";
import {
  AFBEELDING_PREFIX,
  leesWord,
  vingerafdruk,
  type ImportAfbeelding,
  type WordHandboek,
} from "./omzetten";
import { normaliseer, platteTekst } from "./tekst";
import {
  importSleutel,
  maakPlan,
  type BestaandePagina,
  type NieuwePagina,
  type PlanRegel,
  type Verdwenen,
} from "./vergelijken";

export const MAX_DOCUMENT = 50 * 1024 * 1024;

const bestandSchema = z.object({
  naam: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((n) => n.toLowerCase().endsWith(".docx"), "Kies een Word-bestand (.docx)."),
  data: z
    .instanceof(Uint8Array)
    .refine((d) => d.byteLength > 0, "Het bestand is leeg.")
    .refine((d) => d.byteLength <= MAX_DOCUMENT, "Het bestand is groter dan 50 MB."),
});
export type ImportBestand = z.input<typeof bestandSchema>;

const ref = z.string().regex(/^p\d{1,5}$/);
export const keuzesSchema = z
  .object({
    /** Kop met meer dan één vestiging: voor wie geldt de pagina? */
    bereik: z
      .record(ref, z.union([z.literal("algemeen"), z.literal("overslaan"), z.uuid()]))
      .default({}),
    koppelen: z.record(ref, z.union([z.literal("nieuw"), z.uuid()])).default({}),
    conflicten: z.record(ref, z.enum(["overslaan", "bijwerken"])).default({}),
    opruimen: z.record(z.uuid(), z.enum(["weghalen", "laten"])).default({}),
  })
  .default({ bereik: {}, koppelen: {}, conflicten: {}, opruimen: {} });
export type ImportKeuzes = z.input<typeof keuzesSchema>;

// ---------------------------------------------------------------- voorbeeld (voor het scherm)

export type VoorbeeldRegel = {
  ref: string;
  hoofdstuk: string;
  titel: string;
  vestigingNaam: string | null;
  soort: PlanRegel["soort"] | "bereik-kiezen" | "overgeslagen";
  actie: PlanRegel["actie"];
  verplaatst: boolean;
  titelGewijzigd: boolean;
  leeg: boolean;
  /** Vestigingen die de kop noemt als dat er meer dan één zijn (keuze nodig). */
  bereikOpties: { id: string; naam: string }[];
  /** Huidige keuze bij een kop met meer vestigingen ("algemeen", "overslaan" of een vestiging-id). */
  bereikGekozen: string | null;
  kandidaten: PlanRegel["kandidaten"];
  paginaId: string | null;
  signaleringen: string[];
  fragment: string;
  aantalTabellen: number;
  aantalAfbeeldingen: number;
};

export type Voorbeeld = {
  bestandsnaam: string;
  hoofdstukken: { naam: string; nieuw: boolean; weerActief: boolean }[];
  regels: VoorbeeldRegel[];
  verdwenen: (Verdwenen & { vestigingNaam: string | null })[];
  signaleringen: string[];
  blokkades: string[];
  controlesom: string;
};

type Berekening = {
  word: WordHandboek;
  voorbeeld: Voorbeeld;
  plan: PlanRegel[];
  inhoud: Map<string, { inhoud: InhoudNode; vingerafdruk: string }>;
  hoofdstukken: { naam: string; id: string | null; gearchiveerd: boolean }[];
};

async function vereisBeheerder(tx: Tx, gebruikerId: string) {
  if (!isBeheerder(await rolToewijzingen(tx, gebruikerId))) throw new GeenToegangFout();
}

async function bestaandePaginas(tx: Tx): Promise<BestaandePagina[]> {
  const paginas = await tx
    .select({
      id: handboekPagina.id,
      titel: handboekPagina.titel,
      vestigingId: handboekPagina.vestigingId,
      importSleutel: handboekPagina.importSleutel,
      gearchiveerd: handboekPagina.gearchiveerd,
      hoofdstukNaam: handboekHoofdstuk.naam,
    })
    .from(handboekPagina)
    .innerJoin(handboekHoofdstuk, eq(handboekHoofdstuk.id, handboekPagina.hoofdstukId))
    .where(isNotNull(handboekPagina.importSleutel))
    .orderBy(asc(handboekHoofdstuk.volgorde), asc(handboekPagina.volgorde));
  const laatste = await tx
    .selectDistinctOn([handboekVersie.paginaId], {
      paginaId: handboekVersie.paginaId,
      versienummer: handboekVersie.versienummer,
      importId: handboekVersie.importId,
    })
    .from(handboekVersie)
    .innerJoin(handboekPagina, eq(handboekPagina.id, handboekVersie.paginaId))
    .where(isNotNull(handboekPagina.importSleutel))
    .orderBy(handboekVersie.paginaId, desc(handboekVersie.versienummer));
  const uitImport = await tx
    .selectDistinctOn([handboekVersie.paginaId], {
      paginaId: handboekVersie.paginaId,
      titel: handboekVersie.titel,
      inhoud: handboekVersie.inhoud,
      vingerafdruk: handboekVersie.importVingerafdruk,
    })
    .from(handboekVersie)
    .where(isNotNull(handboekVersie.importId))
    .orderBy(handboekVersie.paginaId, desc(handboekVersie.versienummer));
  const l = new Map(laatste.map((r) => [r.paginaId, r]));
  const imp = new Map(uitImport.map((r) => [r.paginaId, r]));
  return paginas.flatMap((p) => {
    const v = l.get(p.id);
    const i = imp.get(p.id);
    if (!v || !i) return [];
    return [
      {
        id: p.id,
        hoofdstukNaam: p.hoofdstukNaam,
        titel: p.titel,
        vestigingId: p.vestigingId,
        importSleutel: p.importSleutel!,
        gearchiveerd: p.gearchiveerd,
        laatsteVersienummer: v.versienummer,
        laatsteIsImport: v.importId !== null,
        importTitel: i.titel,
        importVingerafdruk: i.vingerafdruk ?? "",
        importTekst: platteTekst(i.inhoud as InhoudNode),
      },
    ];
  });
}

/** Rekent het hele voorbeeld uit. Leest alleen; wordt bij bevestigen in dezelfde transactie herhaald. */
async function bereken(
  tx: Tx,
  bestand: { naam: string; data: Uint8Array },
  keuzes: z.output<typeof keuzesSchema>,
): Promise<Berekening> {
  const vestigingen = await tx
    .select({ id: vestiging.id, naam: vestiging.naam })
    .from(vestiging)
    .where(eq(vestiging.actief, true))
    .orderBy(asc(vestiging.naam));
  const vestigingNaam = new Map(vestigingen.map((v) => [v.id, v.naam]));

  let word: WordHandboek;
  try {
    word = await leesWord(bestand.data, vestigingen);
  } catch {
    throw new GebruikersFout(
      "Dit bestand kan niet worden gelezen. Is het een Word-document (.docx)?",
    );
  }
  if (word.paginas.length === 0) {
    throw new GebruikersFout(
      "Er zijn geen hoofdstukken gevonden. Gebruik in Word de stijl Kop 1 voor hoofdstukken en Kop 2 voor pagina's.",
    );
  }

  const blokkades: string[] = [];
  const bestaand = await bestaandePaginas(tx);
  const bekendeSleutels = new Set(bestaand.map((b) => b.importSleutel));
  const nieuw: NieuwePagina[] = [];
  const inhoud = new Map<string, { inhoud: InhoudNode; vingerafdruk: string }>();
  const bereikVan = new Map<string, string | null | "overslaan" | "kiezen">();
  for (const p of word.paginas) {
    let vestigingId: string | null | "overslaan" | "kiezen";
    if (p.vestigingIds.length <= 1) vestigingId = p.vestigingIds[0] ?? null;
    else {
      // Zonder keuze: de vestiging die bij een vorige import is gekozen (als die eenduidig is).
      const eerder = [null, ...p.vestigingIds].filter((v) =>
        bekendeSleutels.has(importSleutel(p.hoofdstuk, p.titel, v)),
      );
      const keuze =
        keuzes.bereik[p.ref] ??
        (eerder.length === 1 ? (eerder[0] === null ? "algemeen" : eerder[0]) : undefined);
      vestigingId =
        keuze === "algemeen"
          ? null
          : keuze === "overslaan"
            ? "overslaan"
            : keuze && p.vestigingIds.includes(keuze)
              ? keuze
              : "kiezen";
      if (vestigingId === "kiezen") blokkades.push(`Kies voor wie de pagina "${p.titel}" geldt.`);
    }
    bereikVan.set(p.ref, vestigingId);
    if (p.titel.length > 150)
      blokkades.push(`De kop "${p.titel.slice(0, 60)}…" is langer dan 150 tekens.`);
    if (p.hoofdstuk.length > 80)
      blokkades.push(`De hoofdstukkop "${p.hoofdstuk.slice(0, 60)}…" is langer dan 80 tekens.`);
    if (vestigingId === "overslaan" || vestigingId === "kiezen") continue;
    const v = vingerafdruk(p.inhoud, word.afbeeldingen);
    inhoud.set(p.ref, { inhoud: p.inhoud, vingerafdruk: v });
    nieuw.push({
      ref: p.ref,
      hoofdstuk: p.hoofdstuk,
      titel: p.titel,
      vestigingId,
      vingerafdruk: v,
      tekst: p.tekst,
      leeg: p.leeg,
    });
  }

  const plan = maakPlan(nieuw, bestaand, keuzes, vestigingen.map((v) => v.id));
  blokkades.push(...plan.blokkades);
  const perRef = new Map(plan.regels.map((r) => [r.ref, r]));

  const bestaandeHoofdstukken = await tx
    .select()
    .from(handboekHoofdstuk)
    .orderBy(asc(handboekHoofdstuk.gearchiveerd));
  const hoofdstukken = [...new Set(word.hoofdstukken)].map((naam) => {
    const h = bestaandeHoofdstukken.find((b) => normaliseer(b.naam) === normaliseer(naam));
    return { naam, id: h?.id ?? null, gearchiveerd: h?.gearchiveerd ?? false };
  });

  const regels: VoorbeeldRegel[] = word.paginas.map((p) => {
    const r = perRef.get(p.ref);
    const bereik = bereikVan.get(p.ref);
    const vestigingId =
      typeof bereik === "string" && bereik !== "overslaan" && bereik !== "kiezen" ? bereik : null;
    return {
      ref: p.ref,
      hoofdstuk: p.hoofdstuk,
      titel: p.titel,
      vestigingNaam: vestigingId ? (vestigingNaam.get(vestigingId) ?? null) : null,
      soort: r?.soort ?? (bereik === "overslaan" ? "overgeslagen" : "bereik-kiezen"),
      actie: r?.actie ?? (bereik === "overslaan" ? "overslaan" : "kiezen"),
      verplaatst: r?.verplaatst ?? false,
      titelGewijzigd: r?.titelGewijzigd ?? false,
      leeg: p.leeg,
      bereikGekozen: bereik === null ? "algemeen" : bereik === "kiezen" ? null : (bereik ?? null),
      bereikOpties:
        p.vestigingIds.length > 1
          ? p.vestigingIds.map((id) => ({ id, naam: vestigingNaam.get(id) ?? "" }))
          : [],
      kandidaten: r?.kandidaten ?? [],
      paginaId: r?.paginaId ?? null,
      signaleringen: p.signaleringen,
      fragment: p.tekst.slice(0, 160) + (p.tekst.length > 160 ? "…" : ""),
      aantalTabellen: p.aantalTabellen,
      aantalAfbeeldingen: p.aantalAfbeeldingen,
    };
  });

  const controlesom = createHash("sha256")
    .update(createHash("sha256").update(bestand.data).digest("hex"))
    .update(
      JSON.stringify({
        keuzes,
        regels: plan.regels.map((r) => [
          r.ref,
          r.actie,
          r.paginaId,
          r.basisVersienummer,
          r.sleutel,
        ]),
        hoofdstukken,
      }),
    )
    .digest("hex");

  return {
    word,
    plan: plan.regels,
    inhoud,
    hoofdstukken,
    voorbeeld: {
      bestandsnaam: bestand.naam,
      hoofdstukken: hoofdstukken.map((h) => ({
        naam: h.naam,
        nieuw: h.id === null,
        weerActief: h.gearchiveerd,
      })),
      regels,
      verdwenen: plan.verdwenen.map((v) => ({
        ...v,
        vestigingNaam: v.vestigingId ? (vestigingNaam.get(v.vestigingId) ?? null) : null,
      })),
      signaleringen: word.signaleringen,
      blokkades: [...new Set(blokkades)],
      controlesom,
    },
  };
}

/** Voorbeeld van wat een import gaat doen. Verandert niets. */
export async function importVoorbeeld(
  gebruikerId: string,
  bestand: ImportBestand,
  keuzes: ImportKeuzes = {},
): Promise<Voorbeeld> {
  const b = bestandSchema.parse(bestand);
  const k = keuzesSchema.parse(keuzes);
  return withGebruiker(gebruikerId, async (tx) => {
    await vereisBeheerder(tx, gebruikerId);
    return (await bereken(tx, b, k)).voorbeeld;
  });
}

// ---------------------------------------------------------------- bevestigen

export type ImportResultaat = {
  importId: string;
  aangemaakt: number;
  bijgewerkt: number;
  verplaatst: number;
  ongewijzigd: number;
  overgeslagen: number;
  nieuweHoofdstukken: number;
  /** Algemene pagina's weggehaald omdat ze per vestiging zijn opgesplitst. */
  opgeruimd: number;
};

/** Zet afbeeldingen van een pagina in de opslag en vervangt de tijdelijke verwijzingen door echte. */
async function bewaarAfbeeldingen(
  tx: Tx,
  gebruikerId: string,
  paginaId: string,
  inhoud: InhoudNode,
  afbeeldingen: ReadonlyMap<string, ImportAfbeelding>,
  opslag: Opslag,
): Promise<InhoudNode> {
  const perHash = new Map<string, string>();
  const vervang = async (node: InhoudNode): Promise<InhoudNode> => {
    const src = String(node.attrs?.src ?? "");
    if (node.type === "image" && src.startsWith(AFBEELDING_PREFIX)) {
      const afb = afbeeldingen.get(src);
      if (!afb) throw new Error("Afbeelding ontbreekt.");
      let url = perHash.get(afb.hash);
      if (!url) {
        const sleutel = randomUUID();
        const [b] = await tx
          .insert(handboekBijlage)
          .values({
            paginaId,
            opslagSleutel: sleutel,
            bestandsnaam: `afbeelding-${perHash.size + 1}.${afb.type.split("/")[1]}`,
            mimeType: afb.type,
            grootte: afb.data.byteLength,
            geuploadDoor: gebruikerId,
          })
          .returning({ id: handboekBijlage.id });
        await opslag.bewaar(tx, sleutel, afb.data);
        url = `/api/handboek/bestanden/${b!.id}`;
        perHash.set(afb.hash, url);
      }
      return { ...node, attrs: { ...node.attrs, src: url } };
    }
    if (!node.content) return node;
    const content: InhoudNode[] = [];
    for (const c of node.content) content.push(await vervang(c));
    return { ...node, content };
  };
  return vervang(inhoud);
}

function geldigeInhoud(inhoud: InhoudNode, titel: string): InhoudNode {
  try {
    return inhoudSchema.parse(inhoud);
  } catch (fout) {
    if (fout instanceof ZodError)
      throw new GebruikersFout(
        `De pagina "${titel}" kan niet worden opgeslagen. Er is niets geïmporteerd.`,
      );
    throw fout;
  }
}

/**
 * Voert de import uit. `controlesom` komt uit het voorbeeld: is het handboek of het bestand
 * intussen anders, dan stopt de import en moet de beheerder het voorbeeld opnieuw bekijken.
 * Afbeeldingsbestanden worden vóór het einde van de transactie weggeschreven; mislukt de import
 * toch, dan blijven er hooguit ongebruikte bestanden achter (geen kapotte pagina's).
 */
export async function bevestigImport(
  gebruikerId: string,
  bestand: ImportBestand,
  keuzes: ImportKeuzes,
  controlesom: string,
  opslag: Opslag = standaardOpslag,
): Promise<ImportResultaat> {
  const b = bestandSchema.parse(bestand);
  const k = keuzesSchema.parse(keuzes);
  const som = z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .parse(controlesom);
  return withGebruiker(gebruikerId, async (tx) => {
    await vereisBeheerder(tx, gebruikerId);
    // Eén import tegelijk: een tweede wacht tot de eerste klaar is (en ziet dan een gewijzigd plan).
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('handboek_import'))`);
    const berekening = await bereken(tx, b, k);
    const { voorbeeld, plan, word } = berekening;
    if (voorbeeld.controlesom !== som) {
      throw new GebruikersFout(
        "Het handboek is intussen gewijzigd. Bekijk het voorbeeld opnieuw voordat je importeert.",
      );
    }
    if (voorbeeld.blokkades.length > 0) throw new GebruikersFout(voorbeeld.blokkades[0]!);

    // Hoofdstukken: bestaande hergebruiken (zo nodig weer actief), nieuwe aanmaken; volgorde = document.
    const hoofdstukId = new Map<string, string>();
    let nieuweHoofdstukken = 0;
    for (const [i, h] of berekening.hoofdstukken.entries()) {
      if (h.id) {
        await tx
          .update(handboekHoofdstuk)
          .set({ volgorde: i + 1, gearchiveerd: false })
          .where(eq(handboekHoofdstuk.id, h.id));
        hoofdstukId.set(h.naam, h.id);
      } else {
        const [n] = await tx
          .insert(handboekHoofdstuk)
          .values({ naam: h.naam, icoon: icoonBijTitel(h.naam), volgorde: i + 1 })
          .returning({ id: handboekHoofdstuk.id });
        hoofdstukId.set(h.naam, n!.id);
        nieuweHoofdstukken++;
      }
    }
    const anderen = await tx
      .select({ id: handboekHoofdstuk.id })
      .from(handboekHoofdstuk)
      .orderBy(asc(handboekHoofdstuk.volgorde), asc(handboekHoofdstuk.naam));
    let volgende = berekening.hoofdstukken.length;
    const inDocument = new Set(hoofdstukId.values());
    for (const a of anderen) {
      if (!inDocument.has(a.id)) {
        await tx
          .update(handboekHoofdstuk)
          .set({ volgorde: ++volgende })
          .where(eq(handboekHoofdstuk.id, a.id));
      }
    }

    // Samenvatting vooraf uit het plan: de importregel is onveranderbaar en moet er vóór de versies zijn.
    const telling = {
      aangemaakt: plan.filter((r) => r.actie === "aanmaken").length,
      bijgewerkt: plan.filter((r) => r.actie === "nieuwe-versie").length,
      verplaatst: plan.filter((r) => r.verplaatst && r.actie !== "overslaan").length,
      ongewijzigd: plan.filter((r) => r.actie === "niets" || r.actie === "alleen-plaats").length,
      overgeslagen: plan.filter((r) => r.actie === "overslaan").length,
      nieuweHoofdstukken,
      opgeruimd: voorbeeld.verdwenen.filter((v) => v.weghalen).length,
    };
    const [imp] = await tx
      .insert(handboekImport)
      .values({
        bestandsnaam: b.naam,
        samenvatting: { ...telling, verdwenen: voorbeeld.verdwenen.length },
        door: gebruikerId,
      })
      .returning({ id: handboekImport.id });
    const importId = imp!.id;

    // Sleutels eerst vrijmaken: een hernoemde pagina kan de oude sleutel van een andere krijgen.
    const gekoppeld = plan
      .filter((r) => r.paginaId && r.actie !== "overslaan")
      .map((r) => r.paginaId!);
    for (const id of gekoppeld) {
      await tx.update(handboekPagina).set({ importSleutel: null }).where(eq(handboekPagina.id, id));
    }

    // Volgorde vóór de import: nodig om pagina's die niet in Word staan op hun plek te houden.
    const oud = await tx
      .select({ id: handboekPagina.id, hoofdstukId: handboekPagina.hoofdstukId })
      .from(handboekPagina)
      .orderBy(asc(handboekPagina.volgorde), asc(handboekPagina.titel));
    const inWord = new Set<string>();

    const volgordeIn = new Map<string, number>();
    for (const r of plan) {
      const hid = hoofdstukId.get(r.hoofdstuk)!;
      const volgorde = (volgordeIn.get(hid) ?? 0) + 1;
      volgordeIn.set(hid, volgorde);
      if (r.actie === "overslaan") continue;
      const bron = berekening.inhoud.get(r.ref)!;
      if (r.actie === "aanmaken") {
        const [p] = await tx
          .insert(handboekPagina)
          .values({
            hoofdstukId: hid,
            vestigingId: r.vestigingId,
            titel: r.titel,
            volgorde,
            aangemaaktDoor: gebruikerId,
            importSleutel: r.sleutel,
          })
          .returning({ id: handboekPagina.id });
        inWord.add(p!.id);
        const inhoud = geldigeInhoud(
          await bewaarAfbeeldingen(tx, gebruikerId, p!.id, bron.inhoud, word.afbeeldingen, opslag),
          r.titel,
        );
        await tx.insert(handboekVersie).values({
          paginaId: p!.id,
          versienummer: 1,
          titel: r.titel,
          inhoud,
          bron: "import",
          importId,
          importVingerafdruk: bron.vingerafdruk,
          gewijzigdDoor: gebruikerId,
        });
        continue;
      }
      const paginaId = r.paginaId!;
      inWord.add(paginaId);
      const [p] = await tx.select().from(handboekPagina).where(eq(handboekPagina.id, paginaId));
      const plaats: Partial<typeof handboekPagina.$inferInsert> = {
        hoofdstukId: hid,
        volgorde,
        importSleutel: r.sleutel,
      };
      if (r.actie === "nieuwe-versie") {
        const [laatste] = await tx
          .select({ nr: handboekVersie.versienummer })
          .from(handboekVersie)
          .where(eq(handboekVersie.paginaId, paginaId))
          .orderBy(desc(handboekVersie.versienummer))
          .limit(1);
        if (laatste?.nr !== r.basisVersienummer) {
          throw new GebruikersFout(
            "Het handboek is intussen gewijzigd. Bekijk het voorbeeld opnieuw voordat je importeert.",
          );
        }
        const inhoud = geldigeInhoud(
          await bewaarAfbeeldingen(
            tx,
            gebruikerId,
            paginaId,
            bron.inhoud,
            word.afbeeldingen,
            opslag,
          ),
          r.titel,
        );
        await tx.insert(handboekVersie).values({
          paginaId,
          versienummer: laatste.nr + 1,
          titel: r.titel,
          inhoud,
          bron: "import",
          importId,
          importVingerafdruk: bron.vingerafdruk,
          gewijzigdDoor: gebruikerId,
        });
        // Zoals bij opslaan in de app: de paginatitel volgt pas bij publiceren, tenzij nooit gepubliceerd.
        if (!p!.gepubliceerdeVersieId) plaats.titel = r.titel;
      }
      await tx.update(handboekPagina).set(plaats).where(eq(handboekPagina.id, paginaId));
    }

    // Algemene pagina's die in Word per vestiging zijn opgesplitst: weghalen (gearchiveerd, terug te zetten).
    const weg = voorbeeld.verdwenen.filter((v) => v.weghalen).map((v) => v.id);
    if (weg.length) await tx.update(handboekPagina).set({ gearchiveerd: true }).where(inArray(handboekPagina.id, weg));
    await houdLossePaginasOpHunPlek(tx, oud, inWord);
    await hernummer(tx, gebruikerId);
    return { importId, ...telling };
  });
}

/**
 * Word bepaalt de volgorde (BESLUITEN 2026-12-14). Pagina's die niet in Word staan (zelf in de app
 * gemaakt, verborgen of overgeslagen) blijven direct na de pagina die er vóór de import boven stond;
 * zonder zo'n buur komen ze bovenaan. Daarna krijgt elk hoofdstuk weer de nummers 1, 2, 3…
 */
async function houdLossePaginasOpHunPlek(tx: Tx, oud: { id: string; hoofdstukId: string }[], inWord: Set<string>) {
  const nu = await tx
    .select({ id: handboekPagina.id, hoofdstukId: handboekPagina.hoofdstukId, volgorde: handboekPagina.volgorde })
    .from(handboekPagina)
    .orderBy(asc(handboekPagina.volgorde), asc(handboekPagina.titel));
  for (const h of new Set(nu.map((p) => p.hoofdstukId))) {
    const lijst = nu.filter((p) => p.hoofdstukId === h && inWord.has(p.id)).map((p) => p.id);
    const vroeger = oud.filter((p) => p.hoofdstukId === h).map((p) => p.id);
    for (const [i, id] of vroeger.entries()) {
      if (inWord.has(id)) continue;
      const buur = vroeger.slice(0, i).findLast((x) => lijst.includes(x));
      lijst.splice(buur ? lijst.indexOf(buur) + 1 : 0, 0, id);
    }
    for (const [i, id] of lijst.entries()) {
      if (nu.find((p) => p.id === id)!.volgorde !== i + 1) {
        await tx.update(handboekPagina).set({ volgorde: i + 1 }).where(eq(handboekPagina.id, id));
      }
    }
  }
}

// ---------------------------------------------------------------- publiceren en overzicht

/**
 * Pagina's waarvan de laatste versie uit een import komt, die nog niet gepubliceerd is en niet
 * leeg is. Pagina's die na de import in de app zijn gewijzigd vallen hier vanzelf buiten.
 */
function heeftAfbeelding(node: InhoudNode): boolean {
  return node.type === "image" || (node.content ?? []).some(heeftAfbeelding);
}

async function klaarVoorPublicatie(tx: Tx) {
  const laatste = await tx
    .selectDistinctOn([handboekVersie.paginaId], {
      paginaId: handboekVersie.paginaId,
      versieId: handboekVersie.id,
      titel: handboekVersie.titel,
      inhoud: handboekVersie.inhoud,
      bron: handboekVersie.bron,
      gepubliceerd: handboekPagina.gepubliceerdeVersieId,
      gearchiveerd: handboekPagina.gearchiveerd,
      nummer: handboekPagina.nummer,
    })
    .from(handboekVersie)
    .innerJoin(handboekPagina, eq(handboekPagina.id, handboekVersie.paginaId))
    .orderBy(handboekVersie.paginaId, desc(handboekVersie.versienummer));
  const klaar = laatste.filter((v) => {
    if (v.bron !== "import" || v.gearchiveerd || v.gepubliceerd === v.versieId) return false;
    const inhoud = v.inhoud as InhoudNode;
    return platteTekst(inhoud) !== "" || heeftAfbeelding(inhoud);
  });
  klaar.sort((a, b) => (a.nummer ?? "").localeCompare(b.nummer ?? "", "nl", { numeric: true }) || a.titel.localeCompare(b.titel, "nl"));
  // Een redactienotitie (<<nog vast te stellen>>) betekent: nog niet zeker, dus niet publiceren.
  const onzeker = (v: (typeof klaar)[number]) => platteTekst(v.inhoud as InhoudNode).includes("<<");
  return { publiceren: klaar.filter((v) => !onzeker(v)), overslaan: klaar.filter(onzeker) };
}

export async function importOverzicht(gebruikerId: string) {
  return withGebruiker(gebruikerId, async (tx) => {
    await vereisBeheerder(tx, gebruikerId);
    const laatste = await tx
      .select({
        bestandsnaam: handboekImport.bestandsnaam,
        op: handboekImport.op,
        samenvatting: handboekImport.samenvatting,
      })
      .from(handboekImport)
      .orderBy(desc(handboekImport.op))
      .limit(5);
    const { publiceren, overslaan } = await klaarVoorPublicatie(tx);
    const kort = (v: (typeof publiceren)[number]) => ({ id: v.paginaId, titel: v.titel, nummer: v.nummer });
    return {
      importen: laatste.map((i) => ({
        ...i,
        samenvatting: i.samenvatting as Partial<ImportResultaat>,
      })),
      publiceren: publiceren.map(kort),
      overslaan: overslaan.map(kort),
    };
  });
}

/** "Publiceer de import": alle geïmporteerde, niet-lege concepten zonder redactienotitie in één keer (besluiten 2026-12-07 en 2026-12-23). */
export async function publiceerImport(gebruikerId: string, goedgekeurd: boolean): Promise<number> {
  if (goedgekeurd !== true)
    throw new GebruikersFout("Bevestig dat de tekst is goedgekeurd door Os.");
  return withGebruiker(gebruikerId, async (tx) => {
    await vereisBeheerder(tx, gebruikerId);
    const { publiceren: lijst } = await klaarVoorPublicatie(tx);
    for (const v of lijst) {
      await tx
        .update(handboekPagina)
        .set({ gepubliceerdeVersieId: v.versieId, titel: v.titel })
        .where(eq(handboekPagina.id, v.paginaId));
      await tx.insert(handboekPublicatie).values({
        paginaId: v.paginaId,
        versieId: v.versieId,
        actie: "gepubliceerd",
        door: gebruikerId,
      });
    }
    return lijst.length;
  });
}
