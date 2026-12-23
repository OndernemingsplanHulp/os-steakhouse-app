import { normaliseerNaam } from "./naam";

/** Minimale lengte (besluit eigenaar 2026-12-23). */
export const MIN_WACHTWOORD = 8;

/** Woorden die iedereen als eerste probeert; ook met cijfers of leestekens eromheen geweigerd. */
const VOOR_DE_HAND = new Set(
  `welkom wachtwoord password passwort geheim geheimpje inloggen login admin beheerder manager test tester testtest
  steakhouse ossteakhouse steak restaurant horeca keuken bediening heiloo heerhugowaard alkmaar nederland holland amsterdam
  lente voorjaar zomer herfst najaar winter januari februari maart april mei juni juli augustus september oktober november december
  maandag dinsdag woensdag donderdag vrijdag zaterdag zondag
  qwerty qwertyui qwertyuiop azerty asdfgh asdfghjkl zxcvbnm abc abcd abcdef abcdefgh abcdefghij
  iloveyou ikhouvanjou schatje liefje voetbal football baseball ajax feyenoord psv dragon monkey sunshine princess superman batman pokemon computer letmein welcome hallo hallohallo`.split(/\s+/),
);

/** Reden waarom een wachtwoord te makkelijk te raden is, of `null` als het goed is. */
export function teMakkelijk(wachtwoord: string, naam: string): string | null {
  const kaal = normaliseerNaam(wachtwoord);
  const plat = kaal.replace(/[^a-z0-9]/g, "");
  if (plat.includes(normaliseerNaam(naam).replace(/[^a-z0-9]/g, ""))) return "Gebruik niet je eigen naam als wachtwoord.";
  // Veelgebruikte vervangingen terugdraaien (W3lk0m → welkom), daarna cijfers en leestekens aan de randen weg.
  const letters = (s: string) => s.replace(/^[^a-z]+|[^a-z]+$/g, "").replace(/[^a-z]/g, "");
  const terug = kaal.replace(/^[\d\W]+|[\d\W]+$/g, "").replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/[4@]/g, "a").replace(/[5$]/g, "s");
  const alleenCijfers = !/[a-z]/.test(kaal);
  const weinigTekens = new Set(kaal).size < 4;
  if (alleenCijfers || weinigTekens || VOOR_DE_HAND.has(letters(kaal)) || VOOR_DE_HAND.has(letters(terug))) {
    return "Dit wachtwoord is te makkelijk te raden. Kies iets anders.";
  }
  return null;
}
