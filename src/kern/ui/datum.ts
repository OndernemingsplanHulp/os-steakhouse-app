const opmaak = new Intl.DateTimeFormat("nl-NL", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Amsterdam",
});

/** Datum en tijd zoals in Nederland gebruikelijk, altijd in Nederlandse tijd. */
export function datumTijd(d: Date): string {
  return opmaak.format(d);
}

const uur = new Intl.DateTimeFormat("nl-NL", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Amsterdam" });

/**
 * Begroeting op het tijdstip in Nederland met de voornaam (eerste woord van de naam).
 * Geen "Goedenacht": dat is een afscheidsgroet, dus na middernacht blijft het "Goedenavond".
 */
export function begroeting(naam: string, nu: Date = new Date()): string {
  const u = Number(uur.format(nu));
  const groet = u >= 5 && u < 12 ? "Goedemorgen" : u >= 12 && u < 18 ? "Goedemiddag" : "Goedenavond";
  const voornaam = naam.trim().split(/\s+/)[0];
  return voornaam ? `${groet}, ${voornaam}` : groet;
}
