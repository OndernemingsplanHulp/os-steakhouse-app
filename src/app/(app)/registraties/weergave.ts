/** Datum- en tijdweergave voor registraties, altijd in Nederlandse tijd. */

const dag = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dagKort = new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const uur = new Intl.DateTimeFormat("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" });

/** "maandag 7 december" voor een datum JJJJ-MM-DD (geen tijdzoneverschuiving). */
export function dagNaam(datum: string, kort = false): string {
  const d = new Date(`${datum}T00:00:00Z`);
  const s = (kort ? dagKort : dag).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "19:42" in Nederlandse tijd. */
export function tijd(d: Date): string {
  return uur.format(d);
}
