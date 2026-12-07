/** Tekst vergelijkbaar maken: hoofdletters, spaties en soorten streepjes maken niet uit. */
export function normaliseer(tekst: string): string {
  return tekst.normalize("NFC").replace(/[‐-―]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
}

type Knoop = { type: string; text?: string; content?: Knoop[] };

function tekstVan(node: Knoop): string {
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? [])
    .map(tekstVan)
    .join(node.type === "paragraph" || node.type === "heading" ? "" : " ");
}

/** Alle tekst van een pagina (Tiptap-JSON) als één regel. */
export function platteTekst(doc: Knoop): string {
  return tekstVan(doc).replace(/\s+/g, " ").trim();
}
