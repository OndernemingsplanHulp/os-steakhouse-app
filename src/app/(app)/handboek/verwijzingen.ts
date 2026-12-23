/**
 * Verwijzingen vanuit het handboek naar registraties en werklijsten. Een alinea volgens de
 * afgesproken schrijfwijze "Verwijzing: Registraties → Naam (Vestiging)" of "Verwijzing: Taken &
 * checklists → Naam (Vestiging)" wordt bij het tonen een link naar dat formulier of die lijst van
 * die vestiging. Zonder "(Vestiging)" opent de regel de lijst van de eigen vestiging van de lezer; zo
 * werkt een algemene pagina ook voor een nieuwe vestiging. Met vestiging geldt: bestaat er geen werklijst met die naam, dan gaat de link naar het takenoverzicht
 * van de vestiging. De opgeslagen pagina verandert niet; oude namen blijven werken. Zonder toegang
 * (of zonder treffer) blijft het gewone tekst.
 *
 * Bewust in de app-laag: hier komen handboek en registraties samen, de modules kennen elkaar niet.
 */
import type { InhoudNode } from "@/modules/handboek/inhoud";

export type Verwijzing = { onderdeel: "registraties" | "taken"; namen: string[]; vestigingNamen: string[]; url: string };

const PATROON = /^\s*Verwijzing:\s*(Registraties|Taken\s*(?:&|en)\s*checklists)\s*(?:→|->|>)\s*(.+?)\s*(?:\(([^()]+)\))?\s*\.?\s*$/i;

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

/**
 * Zonder vestiging in de regel: de lijsten met die naam van elke vestiging van de lezer. De vestiging
 * staat er alleen bij als de lezer er meer heeft; de echte naam alleen als één naam voor meer lijsten
 * staat (bijv. "Openlijst front of house" voor voorkant en koude kant).
 */
function eigenVerwijzingen(onderdeel: Verwijzing["onderdeel"], naam: string, lijst: readonly Verwijzing[]): { tekst: string; url: string }[] {
  const n = normaliseer(naam);
  const vestigingen = [...new Set(lijst.map((x) => x.vestigingNamen[0]!))].sort((a, b) => a.localeCompare(b, "nl"));
  return vestigingen.flatMap((v) => {
    const hier = lijst.filter((x) => x.onderdeel === onderdeel && x.vestigingNamen[0] === v && x.namen.some((y) => normaliseer(y) === n));
    return hier.map((x) => ({ tekst: (hier.length > 1 ? x.namen[0]! : naam) + (vestigingen.length > 1 ? ` (${v})` : ""), url: x.url }));
  });
}

/**
 * Geeft een kopie van de inhoud met verwijzingen als links. Een regel zonder vestiging verdwijnt als
 * de lezer zo'n lijst niet heeft; met `toonOnbekend` (wie de pagina beheert) blijft hij als tekst staan.
 */
export function koppelVerwijzingen(inhoud: InhoudNode, lijst: readonly Verwijzing[], toonOnbekend = false): InhoudNode {
  const loop = (n: InhoudNode): InhoudNode[] => {
    if (n.type === "paragraph") {
      const m = PATROON.exec(tekstVan(n));
      if (!m) return [n];
      const onderdeel = /^taken/i.test(m[1]!) ? "taken" : "registraties";
      const [naam, vestiging] = [m[2]!, m[3]];
      const doel = vestiging ? zoekVerwijzing(onderdeel, naam, vestiging, lijst) : null;
      const links = vestiging ? (doel ? [{ tekst: `${naam} (${vestiging})`, url: doel.url }] : []) : eigenVerwijzingen(onderdeel, naam, lijst);
      if (links.length === 0) return vestiging || toonOnbekend ? [n] : [];
      return links.map((l) => ({
        ...n,
        content: [
          { type: "text", text: `Verwijzing: ${onderdeel === "taken" ? "Taken & checklists" : "Registraties"} → ` },
          { type: "text", text: l.tekst, marks: [{ type: "link", attrs: { href: l.url, target: "_self", rel: null } }] },
        ],
      }));
    }
    if (!n.content) return [n];
    const content = n.content.flatMap(loop);
    // Geen leeg opsommingsteken overhouden.
    return content.length === 0 && n.content.length > 0 && /^(listItem|bulletList|orderedList)$/.test(n.type) ? [] : [{ ...n, content }];
  };
  return loop(inhoud)[0]!;
}
