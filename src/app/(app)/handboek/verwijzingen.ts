/**
 * Verwijzingen vanuit het handboek naar registraties en werklijsten. Een alinea volgens de
 * afgesproken schrijfwijze "Verwijzing: Registraties → Naam (Vestiging)" of "Verwijzing: Taken &
 * checklists → Naam (Vestiging)" wordt bij het tonen een link naar dat formulier of die lijst van
 * die vestiging. Bestaat er geen werklijst met die naam, dan gaat de link naar het takenoverzicht
 * van de vestiging. De opgeslagen pagina verandert niet; oude namen blijven werken. Zonder toegang
 * (of zonder treffer) blijft het gewone tekst.
 *
 * Bewust in de app-laag: hier komen handboek en registraties samen, de modules kennen elkaar niet.
 */
import type { InhoudNode } from "@/modules/handboek/inhoud";

export type Verwijzing = { onderdeel: "registraties" | "taken"; namen: string[]; vestigingNamen: string[]; url: string };

const PATROON = /^\s*Verwijzing:\s*(Registraties|Taken\s*(?:&|en)\s*checklists)\s*(?:→|->|>)\s*(.+?)\s*\(([^()]+)\)\s*\.?\s*$/i;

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

/** Zoekt het doel bij onderdeel + naam + vestiging; bij Taken zonder treffer het overzicht. */
export function zoekVerwijzing(onderdeel: Verwijzing["onderdeel"], naam: string, vestiging: string, lijst: readonly Verwijzing[]): Verwijzing | null {
  const n = normaliseer(naam);
  const v = normaliseer(vestiging);
  const hier = lijst.filter((x) => x.onderdeel === onderdeel && x.vestigingNamen.some((y) => normaliseer(y) === v));
  return hier.find((x) => x.namen.some((y) => normaliseer(y) === n)) ?? hier.find((x) => x.namen.length === 0) ?? null;
}

/** Geeft een kopie van de inhoud met registratieverwijzingen als links. */
export function koppelVerwijzingen(inhoud: InhoudNode, lijst: readonly Verwijzing[]): InhoudNode {
  if (lijst.length === 0) return inhoud;
  const loop = (n: InhoudNode): InhoudNode => {
    if (n.type === "paragraph") {
      const m = PATROON.exec(tekstVan(n));
      const onderdeel = m && /^taken/i.test(m[1]!) ? "taken" : "registraties";
      const doel = m ? zoekVerwijzing(onderdeel, m[2]!, m[3]!, lijst) : null;
      if (!m || !doel) return n;
      return {
        ...n,
        content: [
          { type: "text", text: `Verwijzing: ${onderdeel === "taken" ? "Taken & checklists" : "Registraties"} → ` },
          {
            type: "text",
            text: `${m[2]} (${m[3]})`,
            marks: [{ type: "link", attrs: { href: doel.url, target: "_self", rel: null } }],
          },
        ],
      };
    }
    return n.content ? { ...n, content: n.content.map(loop) } : n;
  };
  return loop(inhoud);
}
