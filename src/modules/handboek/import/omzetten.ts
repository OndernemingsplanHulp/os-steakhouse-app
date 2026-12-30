/**
 * Word-handboek → pagina's (SPEC §10.1.1). Kop 1 = hoofdstuk, Kop 2 = pagina, Kop 3+ =
 * tussenkop in de pagina. De vestiging komt uit de kop (naam zoals in de app). Een Kop 3 met
 * een vestigingsnaam onder een algemene pagina wordt een eigen vestigingspagina.
 *
 * Omzetting: Word → HTML (mammoth) → Tiptap-JSON (@tiptap/html, zelfde schema als de editor).
 * Niets wordt stil weggegooid: wat niet past, komt in de signaleringen.
 */
import "server-only";
import { createHash } from "node:crypto";
import { getSchema } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { handboekExtensies } from "../extensies";
import type { InhoudNode } from "../inhoud";
import { platteTekst } from "./tekst";

export const AFBEELDING_PREFIX = "import-afbeelding:";
const AFBEELDING_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_AFBEELDING = 10 * 1024 * 1024;
const VEILIGE_LINK = /^(https?:\/\/|mailto:)/i;

export type ImportVestiging = { id: string; naam: string };

export type ImportAfbeelding = { type: string; data: Uint8Array; hash: string };

/** Eén pagina uit het document, in documentvolgorde. */
export type ImportPagina = {
  /** Vaste verwijzing binnen dit document (voor keuzes in het voorbeeld). */
  ref: string;
  hoofdstuk: string;
  titel: string;
  /** Vestigingen uit de kop: [] = algemeen, één = die vestiging, meer = onduidelijk. */
  vestigingIds: string[];
  inhoud: InhoudNode;
  tekst: string;
  leeg: boolean;
  aantalTabellen: number;
  aantalAfbeeldingen: number;
  signaleringen: string[];
};

export type WordHandboek = {
  hoofdstukken: string[];
  paginas: ImportPagina[];
  afbeeldingen: Map<string, ImportAfbeelding>;
  /** Signaleringen die niet bij één pagina horen. */
  signaleringen: string[];
};

// Alleen om te lezen: Kop 1 en 2 bestaan in de editor niet, maar zijn hier de structuur.
const leesExtensies = [
  StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, code: false, codeBlock: false }),
  TableKit.configure({ table: { resizable: false } }),
  Image.configure({ inline: false }),
];
const editorSchema = getSchema(handboekExtensies);

function telNodes(node: InhoudNode, type: string): number {
  return (
    (node.type === type ? 1 : 0) + (node.content ?? []).reduce((n, c) => n + telNodes(c, type), 0)
  );
}

function vestigingenInKop(kop: string, vestigingen: readonly ImportVestiging[]): string[] {
  return vestigingen
    .filter((v) =>
      new RegExp(
        `(?<![\\p{L}\\p{N}])${v.naam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`,
        "iu",
      ).test(kop),
    )
    .map((v) => v.id);
}

/** Kopniveau binnen een pagina: Kop 3 → 2, Kop 4 → 3, Kop 5/6 → 4. */
function paginaKop(node: InhoudNode): InhoudNode {
  const level = Number(node.attrs?.level ?? 3);
  return { ...node, attrs: { ...node.attrs, level: Math.min(4, Math.max(2, level - 1)) } };
}

/** Links die niet veilig of niet bruikbaar zijn (bijv. interne Word-ankers) worden gewone tekst. */
function schoonLinks(node: InhoudNode, signaal: (s: string) => void): InhoudNode {
  const marks = node.marks?.filter((m) => {
    if (m.type !== "link") return true;
    const ok = VEILIGE_LINK.test(String(m.attrs?.href ?? ""));
    if (!ok) signaal("Een link naar een plek binnen het Word-document is gewone tekst geworden.");
    return ok;
  });
  return {
    ...node,
    ...(node.marks ? { marks: marks?.length ? marks : undefined } : {}),
    ...(node.content ? { content: node.content.map((c) => schoonLinks(c, signaal)) } : {}),
  };
}

function haalKopOpmaakWeg(kop: string): { tekst: string; opgeschoond: boolean } {
  const zonder = kop.replace(/^\s*\*\*(.*)\*\*\s*$/, "$1").trim();
  return { tekst: zonder, opgeschoond: zonder !== kop.trim() };
}

/** Leest een Word-document (.docx) en deelt het op in hoofdstukken en pagina's. */
export async function leesWord(
  data: Uint8Array,
  vestigingen: readonly ImportVestiging[],
): Promise<WordHandboek> {
  const afbeeldingen = new Map<string, ImportAfbeelding>();
  const algemeen: string[] = [];
  let teller = 0;

  // Pas laden bij gebruik: dit zijn de zwaarste onderdelen van de app en ze zijn zelden nodig.
  const [{ default: mammoth }, { generateJSON }] = await Promise.all([import("mammoth"), import("@tiptap/html/server")]);
  const resultaat = await mammoth.convertToHtml(
    { buffer: Buffer.from(data) },
    {
      convertImage: mammoth.images.imgElement(async (afb) => {
        const bytes = new Uint8Array(await afb.readAsBuffer());
        const sleutel = `${AFBEELDING_PREFIX}${++teller}`;
        if (!AFBEELDING_TYPES.has(afb.contentType)) {
          return {
            src: `${AFBEELDING_PREFIX}ongeldig:formaat ${afb.contentType} wordt niet ondersteund`,
          };
        }
        if (bytes.byteLength > MAX_AFBEELDING) {
          const mb = (bytes.byteLength / 1024 / 1024).toFixed(1).replace(".", ",");
          return {
            src: `${AFBEELDING_PREFIX}ongeldig:${mb} MB, maximaal 10 MB; verklein hem in Word`,
          };
        }
        afbeeldingen.set(sleutel, {
          type: afb.contentType,
          data: bytes,
          hash: createHash("sha256").update(bytes).digest("hex"),
        });
        return { src: sleutel };
      }),
    },
  );
  for (const m of resultaat.messages) {
    // Onbekende Word-stijlen zijn gewone tekst; geen melding waard.
    if (/^Unrecognised (paragraph|run) style/.test(m.message)) continue;
    algemeen.push(`Niet alles uit Word is omgezet: ${m.message}`);
  }

  const doc = generateJSON(resultaat.value, leesExtensies) as InhoudNode;

  const paginas: ImportPagina[] = [];
  const hoofdstukken: string[] = [];
  type Bezig = {
    pagina: Omit<
      ImportPagina,
      "inhoud" | "tekst" | "leeg" | "aantalTabellen" | "aantalAfbeeldingen"
    >;
    blokken: InhoudNode[];
  };
  let hoofdstuk: { naam: string; vestigingIds: string[] } | null = null;
  let pagina: Bezig | null = null;
  // Algemene pagina waar een vestigingspagina (Kop 3) uit is gesplitst; daarna gaat de tekst daar verder.
  let gesplitst: { ouder: Bezig | null } | null = null;
  const bezig: Bezig[] = [];
  let voorblad = false;

  const nieuw = (titel: string, vestigingIds: string[], signaleringen: string[] = []): Bezig => {
    const b: Bezig = {
      pagina: {
        ref: `p${bezig.length + 1}`,
        hoofdstuk: hoofdstuk!.naam,
        titel,
        vestigingIds,
        signaleringen,
      },
      blokken: [],
    };
    bezig.push(b);
    return b;
  };

  for (const node of doc.content ?? []) {
    const level = node.type === "heading" ? Number(node.attrs?.level) : 0;
    const kop = level ? haalKopOpmaakWeg(platteTekst(node)) : null;
    const kopSignaal = kop?.opgeschoond
      ? [`Sterretjes (**) rond de kop "${kop.tekst}" zijn weggehaald.`]
      : [];

    if (level === 1) {
      hoofdstuk = { naam: kop!.tekst, vestigingIds: vestigingenInKop(kop!.tekst, vestigingen) };
      hoofdstukken.push(hoofdstuk.naam);
      pagina = null;
      gesplitst = null;
      continue;
    }
    if (!hoofdstuk) {
      if (level === 2)
        algemeen.push(
          `De kop "${kop!.tekst}" staat vóór het eerste hoofdstuk (Kop 1) en is niet geïmporteerd.`,
        );
      voorblad = true;
      continue;
    }
    if (level === 2) {
      const eigen = vestigingenInKop(kop!.tekst, vestigingen);
      pagina = nieuw(kop!.tekst, eigen.length ? eigen : hoofdstuk.vestigingIds, kopSignaal);
      gesplitst = null;
      continue;
    }
    if (level >= 3) {
      const eigen = vestigingenInKop(kop!.tekst, vestigingen);
      // Einde van een gesplitste vestigingspagina: terug naar de algemene pagina.
      if (gesplitst && level <= 3) {
        pagina = gesplitst.ouder;
        gesplitst = null;
      }
      if (level === 3 && eigen.length > 0 && (!pagina || pagina.pagina.vestigingIds.length === 0)) {
        gesplitst = { ouder: pagina };
        pagina = nieuw(kop!.tekst, eigen, kopSignaal);
        continue;
      }
      if (!pagina) pagina = nieuw(hoofdstuk.naam, hoofdstuk.vestigingIds);
      if (eigen.length > 0 && eigen.join() !== pagina.pagina.vestigingIds.join()) {
        pagina.pagina.signaleringen.push(
          `De tussenkop "${kop!.tekst}" noemt een andere vestiging dan de pagina; die tekst blijft op deze pagina staan.`,
        );
      }
      pagina.pagina.signaleringen.push(...kopSignaal);
      const kopNode = kop!.opgeschoond
        ? { ...node, content: [{ type: "text" as const, text: kop!.tekst }] }
        : node;
      pagina.blokken.push(paginaKop(kopNode));
      continue;
    }
    // Gewone inhoud. Direct onder een Kop 1 → eerste pagina met de naam van het hoofdstuk.
    if (!pagina) pagina = nieuw(hoofdstuk.naam, hoofdstuk.vestigingIds);
    pagina.blokken.push(node);
  }
  if (voorblad)
    algemeen.push("Tekst vóór het eerste hoofdstuk (zoals het titelblad) is niet geïmporteerd.");

  for (const b of bezig) {
    const signaleringen = [...new Set(b.pagina.signaleringen)];
    const signaal = (s: string) => {
      if (!signaleringen.includes(s)) signaleringen.push(s);
    };
    let inhoud: InhoudNode = {
      type: "doc",
      content: b.blokken.length
        ? b.blokken.map((n) => schoonLinks(n, signaal))
        : [{ type: "paragraph" }],
    };
    inhoud = verwijderOngeldigeAfbeeldingen(inhoud, signaal);
    try {
      editorSchema.nodeFromJSON(inhoud).check();
    } catch {
      signaal(
        "De opmaak van deze pagina past niet in de editor; controleer de pagina na de import.",
      );
    }
    const tekst = platteTekst(inhoud);
    const aantalAfbeeldingen = telNodes(inhoud, "image");
    if (/<<[\s\S]*?>>/.test(tekst)) signaal("Bevat een redactienotitie (<<…>>).");
    if (/\*\*/.test(tekst))
      signaal("Bevat sterretjes (**) die waarschijnlijk opmaak hadden moeten zijn.");
    if (b.pagina.vestigingIds.length > 1)
      signaal("De kop noemt meer dan één vestiging. Kies voor wie deze pagina geldt.");
    paginas.push({
      ...b.pagina,
      signaleringen,
      inhoud,
      tekst,
      leeg: tekst === "" && aantalAfbeeldingen === 0,
      aantalTabellen: telNodes(inhoud, "table"),
      aantalAfbeeldingen,
    });
  }

  return { hoofdstukken, paginas, afbeeldingen, signaleringen: algemeen };
}

function verwijderOngeldigeAfbeeldingen(
  node: InhoudNode,
  signaal: (s: string) => void,
): InhoudNode {
  if (!node.content) return node;
  const content = node.content
    .filter((c) => {
      const src = String(c.attrs?.src ?? "");
      if (c.type === "image" && src.startsWith(`${AFBEELDING_PREFIX}ongeldig:`)) {
        signaal(
          `Een afbeelding is niet geïmporteerd (${src.slice(`${AFBEELDING_PREFIX}ongeldig:`.length)}).`,
        );
        return false;
      }
      return true;
    })
    .map((c) => verwijderOngeldigeAfbeeldingen(c, signaal));
  return {
    ...node,
    content: content.length || node.type !== "tableCell" ? content : [{ type: "paragraph" }],
  };
}

/**
 * Vingerafdruk van de inhoud: gelijk als tekst, opmaak en afbeeldingen gelijk zijn.
 * Afbeeldingen tellen mee via de hash van hun bytes (niet via hun tijdelijke verwijzing).
 */
export function vingerafdruk(
  inhoud: InhoudNode,
  afbeeldingen: ReadonlyMap<string, ImportAfbeelding>,
): string {
  const json = JSON.stringify(inhoud, (k, v) =>
    k === "src" && typeof v === "string" && afbeeldingen.has(v)
      ? `afbeelding:${afbeeldingen.get(v)!.hash}`
      : v,
  );
  return createHash("sha256").update(json).digest("hex");
}
