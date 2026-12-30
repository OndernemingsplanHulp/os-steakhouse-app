import { normaliseer } from "./import/tekst";

/**
 * Sectienummering van het handboek (zoals kop 1 en kop 2 in Word):
 * - hoofdstukken 1, 2, 3 … op volgorde; de Leeswijzer krijgt geen nummer (en zijn pagina's ook niet);
 * - pagina's 3.1, 3.2 … binnen hun hoofdstuk;
 * - vestigingspagina's ("Titel – Heiloo") horen bij het onderwerp "Titel": 3.1.1, 3.1.2 …;
 *   staat er een algemene pagina "Titel", dan is dat 3.1.
 * Verborgen en verwijderde onderdelen tellen niet mee (die geef je hier niet mee).
 */
export type NummerHoofdstuk = { id: string; naam: string };
export type NummerPagina = { id: string; hoofdstukId: string; titel: string; vestigingNaam: string | null };

/** De Leeswijzer is het begin van het handboek en krijgt geen nummer. */
export const isLeeswijzer = (hoofdstukNaam: string) => normaliseer(hoofdstukNaam) === "leeswijzer";

/** Onderwerp van een vestigingspagina: de titel zonder " – Vestiging". */
function onderwerp(p: NummerPagina): string | null {
  if (!p.vestigingNaam) return null;
  const t = normaliseer(p.titel);
  const staart = ` - ${normaliseer(p.vestigingNaam)}`;
  return t.endsWith(staart) ? t.slice(0, -staart.length).trim() : null;
}

/** Hoofdstukken en pagina's op volgorde in; geeft per id het nummer (ontbreekt = geen nummer). */
export function nummering(hoofdstukken: readonly NummerHoofdstuk[], paginas: readonly NummerPagina[]) {
  const nummers = new Map<string, string>();
  let h = 0;
  for (const hfd of hoofdstukken) {
    if (isLeeswijzer(hfd.naam)) continue;
    const hn = `${++h}`;
    nummers.set(hfd.id, hn);
    // Per onderwerp: nummer en hoeveel vestigingspagina's al genummerd zijn.
    const onderwerpen = new Map<string, { nr: string; algemeen: boolean; varianten: number }>();
    let p = 0;
    for (const pag of paginas.filter((x) => x.hoofdstukId === hfd.id)) {
      const variant = onderwerp(pag);
      const sleutel = variant ?? normaliseer(pag.titel);
      let o = onderwerpen.get(sleutel);
      // Een tweede algemene pagina met dezelfde titel is een eigen onderwerp.
      if (!o || (!variant && o.algemeen)) {
        o = { nr: `${hn}.${++p}`, algemeen: false, varianten: 0 };
        onderwerpen.set(sleutel, o);
      }
      if (variant) nummers.set(pag.id, `${o.nr}.${++o.varianten}`);
      else {
        o.algemeen = true;
        nummers.set(pag.id, o.nr);
      }
    }
  }
  return nummers;
}

/** "3.1.2 Titel" (of alleen de titel als er geen nummer is). */
export function metNummer(nummer: string | null | undefined, titel: string): string {
  return nummer ? `${nummer} ${titel}` : titel;
}
