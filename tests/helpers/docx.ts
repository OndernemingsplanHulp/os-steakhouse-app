/**
 * Maakt kleine Word-documenten (.docx) met nep-inhoud voor tests. Een .docx is een zip met XML;
 * hier zonder compressie ("stored"), dat is genoeg voor Word en mammoth.
 */
import { crc32 } from "node:zlib";

export type Blok =
  | { kop: 1 | 2 | 3 | 4; tekst: string }
  | { tekst: string }
  | { lijst: string[] }
  | { tabel: string[][] }
  | { afbeelding: Uint8Array };

// 1×1 png (doorzichtig).
export const NEP_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const alinea = (tekst: string, stijl?: string) =>
  `<w:p>${stijl ? `<w:pPr><w:pStyle w:val="${stijl}"/></w:pPr>` : ""}<w:r><w:t xml:space="preserve">${esc(tekst)}</w:t></w:r></w:p>`;

function afbeeldingXml(rid: string, nr: number) {
  return `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="914400" cy="914400"/><wp:docPr id="${nr}" name="Afbeelding ${nr}" descr="Testafbeelding"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${nr}" name="afb${nr}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/></pic:blipFill><pic:spPr/></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

export function maakDocx(blokken: Blok[]): Uint8Array<ArrayBuffer> {
  const media: { pad: string; data: Uint8Array; rid: string }[] = [];
  const body = blokken
    .map((b) => {
      if ("kop" in b) return alinea(b.tekst, `Kop${b.kop}`);
      if ("lijst" in b)
        return b.lijst
          .map((t) =>
            alinea(t, "Lijstalinea").replace(
              "<w:pPr>",
              '<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>',
            ),
          )
          .join("");
      if ("tabel" in b) {
        const rijen = b.tabel
          .map((rij) => `<w:tr>${rij.map((c) => `<w:tc>${alinea(c)}</w:tc>`).join("")}</w:tr>`)
          .join("");
        return `<w:tbl><w:tblPr/>${rijen}</w:tbl>`;
      }
      if ("afbeelding" in b) {
        const nr = media.length + 1;
        const rid = `rIdAfb${nr}`;
        media.push({ pad: `word/media/afb${nr}.png`, data: b.afbeelding, rid });
        return afbeeldingXml(rid, nr);
      }
      return alinea(b.tekst);
    })
    .join("");

  const ns =
    'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const stijl = (id: string, naam: string) =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${naam}"/></w:style>`;
  const bestanden: Record<string, string | Uint8Array> = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/_rels/document.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStijl" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${media.map((m) => `<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.pad.slice(5)}"/>`).join("")}</Relationships>`,
    "word/styles.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${stijl("Kop1", "heading 1")}${stijl("Kop2", "heading 2")}${stijl("Kop3", "heading 3")}${stijl("Kop4", "heading 4")}${stijl("Lijstalinea", "List Paragraph")}</w:styles>`,
    "word/numbering.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
    "word/document.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}><w:body>${body}</w:body></w:document>`,
  };
  for (const m of media) bestanden[m.pad] = m.data;
  return zip(bestanden);
}

/** Minimale zip-schrijver (zonder compressie). */
function zip(bestanden: Record<string, string | Uint8Array>): Uint8Array<ArrayBuffer> {
  const delen: Buffer[] = [];
  const centraal: Buffer[] = [];
  let positie = 0;
  for (const [naam, inhoud] of Object.entries(bestanden)) {
    const data = typeof inhoud === "string" ? Buffer.from(inhoud, "utf8") : Buffer.from(inhoud);
    const naamBuf = Buffer.from(naam, "utf8");
    const crc = crc32(data);
    const lokaal = Buffer.alloc(30);
    lokaal.writeUInt32LE(0x04034b50, 0);
    lokaal.writeUInt16LE(20, 4);
    lokaal.writeUInt16LE(0x0800, 6); // utf-8 namen
    lokaal.writeUInt32LE(crc, 14);
    lokaal.writeUInt32LE(data.length, 18);
    lokaal.writeUInt32LE(data.length, 22);
    lokaal.writeUInt16LE(naamBuf.length, 26);
    const kop = Buffer.alloc(46);
    kop.writeUInt32LE(0x02014b50, 0);
    kop.writeUInt16LE(20, 4);
    kop.writeUInt16LE(20, 6);
    kop.writeUInt16LE(0x0800, 8);
    kop.writeUInt32LE(crc, 16);
    kop.writeUInt32LE(data.length, 20);
    kop.writeUInt32LE(data.length, 24);
    kop.writeUInt16LE(naamBuf.length, 28);
    kop.writeUInt32LE(positie, 42);
    delen.push(lokaal, naamBuf, data);
    centraal.push(kop, naamBuf);
    positie += lokaal.length + naamBuf.length + data.length;
  }
  const centraalBuf = Buffer.concat(centraal);
  const eind = Buffer.alloc(22);
  eind.writeUInt32LE(0x06054b50, 0);
  eind.writeUInt16LE(centraal.length / 2, 8);
  eind.writeUInt16LE(centraal.length / 2, 10);
  eind.writeUInt32LE(centraalBuf.length, 12);
  eind.writeUInt32LE(positie, 16);
  return Uint8Array.from(Buffer.concat([...delen, centraalBuf, eind]));
}
