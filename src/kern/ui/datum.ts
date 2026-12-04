const opmaak = new Intl.DateTimeFormat("nl-NL", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Amsterdam",
});

/** Datum en tijd zoals in Nederland gebruikelijk, altijd in Nederlandse tijd. */
export function datumTijd(d: Date): string {
  return opmaak.format(d);
}
