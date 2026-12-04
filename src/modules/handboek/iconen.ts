/** Iconen die een beheerder voor een hoofdstuktegel kan kiezen (namen; de weergave koppelt ze). */
export const HOOFDSTUK_ICONEN = [
  "boek",
  "keuken",
  "bediening",
  "bar",
  "schoonmaak",
  "veiligheid",
  "personeel",
  "klok",
  "lijst",
  "info",
] as const;
export type HoofdstukIcoon = (typeof HOOFDSTUK_ICONEN)[number];

export const ICOON_LABELS: Record<HoofdstukIcoon, string> = {
  boek: "Boek",
  keuken: "Keuken",
  bediening: "Bediening",
  bar: "Bar",
  schoonmaak: "Schoonmaak",
  veiligheid: "Veiligheid",
  personeel: "Personeel",
  klok: "Klok",
  lijst: "Lijst",
  info: "Informatie",
};
