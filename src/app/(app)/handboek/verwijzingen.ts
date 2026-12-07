/**
 * Verwijzingen vanuit het handboek naar registraties. Een alinea volgens de afgesproken
 * schrijfwijze "Verwijzing: Registraties → Naam (Vestiging)" wordt bij het tonen een link naar
 * die registratie van die vestiging. De opgeslagen pagina verandert niet; oude namen van een
 * registratie blijven werken. Zonder toegang (of zonder treffer) blijft het gewone tekst.
 *
 * Bewust in de app-laag: hier komen handboek en registraties samen, de modules kennen elkaar niet.
 */
import type { InhoudNode } from "@/modules/handboek/inhoud";

export type Verwijzing = { namen: string[]; vestigingNamen: string[]; url: string };

const PATROON = /^\s*Verwijzing:\s*Registraties\s*(?:→|->|>)\s*(.+?)\s*\(([^()]+)\)\s*\.?\s*$/i;

/** Vergelijkbaar maken: kleine letters, alle streepjes gelijk, enkele spaties. */
export function normaliseer(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‐‑‒–—―-]/g, "-")
    .replace(/\s*-\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim();
}

function tekstVan(n: InhoudNode): string {
  if (n.type === "text") return n.text ?? "";
  if (n.type === "hardBreak") return " ";
  return (n.content ?? []).map(tekstVan).join("");
}

/** Zoekt de registratie bij naam + vestiging uit de verwijzing. */
export function zoekVerwijzing(naam: string, vestiging: string, lijst: readonly Verwijzing[]): Verwijzing | null {
  const n = normaliseer(naam);
  const v = normaliseer(vestiging);
  return (
    lijst.find((x) => x.vestigingNamen.some((y) => normaliseer(y) === v) && x.namen.some((y) => normaliseer(y) === n)) ?? null
  );
}

/** Geeft een kopie van de inhoud met registratieverwijzingen als links. */
export function koppelVerwijzingen(inhoud: InhoudNode, lijst: readonly Verwijzing[]): InhoudNode {
  if (lijst.length === 0) return inhoud;
  const loop = (n: InhoudNode): InhoudNode => {
    if (n.type === "paragraph") {
      const m = PATROON.exec(tekstVan(n));
      const doel = m ? zoekVerwijzing(m[1]!, m[2]!, lijst) : null;
      if (!m || !doel) return n;
      return {
        ...n,
        content: [
          { type: "text", text: "Verwijzing: Registraties → " },
          {
            type: "text",
            text: `${m[1]} (${m[2]})`,
            marks: [{ type: "link", attrs: { href: doel.url, target: "_self", rel: null } }],
          },
        ],
      };
    }
    return n.content ? { ...n, content: n.content.map(loop) } : n;
  };
  return loop(inhoud);
}
