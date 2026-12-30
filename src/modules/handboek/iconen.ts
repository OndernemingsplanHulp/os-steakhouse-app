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
  "rol",
  "systemen",
  "locatie",
  "gast",
  "voorraad",
  "geld",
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
  rol: "Rol en taken",
  systemen: "Systemen",
  locatie: "Locatie",
  gast: "Klantcontact",
  voorraad: "Voorraad",
  geld: "Financiën",
};

/** Passend icoon bij de titel van een hoofdstuk (bij het importeren); in Beheer altijd te wijzigen. */
const BIJ_TITEL: [RegExp, HoofdstukIcoon][] = [
  [/leeswijzer/i, "info"],
  [/\brol\b/i, "rol"],
  [/systeem|systemen|software/i, "systemen"],
  [/locatie|faciliteit/i, "locatie"],
  [/verkoop|klant|gast/i, "gast"],
  [/inkoop|voorraad/i, "voorraad"],
  [/keuken/i, "keuken"],
  [/personeel|\bhr\b/i, "personeel"],
  [/financ|administratie/i, "geld"],
  [/veiligheid|regelgeving/i, "veiligheid"],
  [/schoonmaak|hygi/i, "schoonmaak"],
];
export const icoonBijTitel = (titel: string): HoofdstukIcoon => BIJ_TITEL.find(([r]) => r.test(titel))?.[1] ?? "boek";
