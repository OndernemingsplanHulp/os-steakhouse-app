import { isLeeswijzer } from "@/modules/handboek/nummering";
import type { NavigatieSectie } from "@/modules/handboek/service";

/** De Leeswijzer heeft één pagina: die opent direct, zonder startpagina en zonder uitklappen. */
export function directePagina(s: NavigatieSectie): string | null {
  return isLeeswijzer(s.naam) && s.paginas.length === 1 ? `/handboek/pagina/${s.paginas[0]!.id}` : null;
}

/** Waar een sectie opent: haar startpagina, of bij de Leeswijzer meteen de pagina. */
export const sectieLink = (s: NavigatieSectie) => directePagina(s) ?? `/handboek/${s.id}`;
