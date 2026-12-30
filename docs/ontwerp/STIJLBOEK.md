# Stijlboek

De basis voor elk scherm in de app. Goedgekeurd door de eigenaar op 30 december 2026. Getekende voorbeelden: `stijlboek.html`. Vaste woorden: `WOORDENLIJST.md`.

**Uitgangspunt: osbestellen.nl is leidend.** Zwart, goud, rood, letter en strakke hoeken komen van de site. Alleen waar iets in de keuken slecht leesbaar is, wijken we af.

## Kleuren

Kleuren staan op één plek: `src/app/globals.css`. Nooit een losse kleur in een scherm. De norm voor contrast (WCAG 2.2 AA) is 4,5 voor tekst en 3 voor lijnen en iconen die je nodig hebt.

| Kleur | Wel | Niet | Contrast op zwart / kaart |
|---|---|---|---|
| Zwart `#0A1114` | Achtergrond van elk scherm | Los vlak op een kaart (behalve een veld) | |
| Kaart `#141C20` | Kaarten, tegels, lijsten | Tekst, lijnen | |
| Aangeraakt `#1E282D` | Aangeraakte regel, vak van een vraag, zwevende balk | | |
| Kolom `#0D1518` | Linkerkolom | | |
| Lijn `#263238` | Dunne scheiding tussen regels | Enige rand van een veld of knop | 1,4 / 1,3 |
| Veldrand `#6F7C83` | Rand van velden, vakjes, schakelaars en randknoppen | Tekst | 4,4 / 4,0 |
| Wit `#F5F5F5` | Tekst; hoofdknop met zwarte letters | Grote vlakken | 17,4 / 15,8 |
| Grijs `#A7AFB3` | Bijschrift en uitleg | Iets dat je moet lezen om verder te kunnen | 8,5 / 7,7 |
| Goud `#C6A57D` | Paginatitel, waar je bent, wat aan staat, iconen, links | Hoofdknop, rand om een knop | 8,2 / 7,4 |
| Rood `#9A1915` | Alleen een gevulde knop met witte letters: de laatste stap. Aangeraakt `#B3221C` | Tekst, lijn, fout of verwijderen | 2,2 / 2,0 (witte letters erop 7,6) |
| Foutkleur `#F08A7E` | Fout en verwijderen: tekst en icoon | Gevuld vlak; zonder icoon of woord | 7,8 / 7,1 |
| Amber `#E0A43A` | Let op, concept, niet vandaag | Zonder icoon of woord (lijkt op goud) | 8,6 / 7,8 |
| Groen `#4CAF7A` | Gelukt, bewaard, gepubliceerd | Knoppen | 6,9 / 6,3 |

- Kleur is nooit de enige aanwijzing: er staat altijd een woord of icoon bij.
- Alleen een donker thema. Print is zwart op wit.

## Letter

DM Sans voor alles; de app levert de letter zelf mee (`src/app/fonts`).

| Waar | Grootte |
|---|---|
| Paginatitel, vet en goud | 34 (telefoon 28) |
| Kop van een blok, wit | 20 |
| Handboektekst en tegel | 17 |
| Gewone tekst en knoppen | 16 |
| Bijschrift | 14 |
| Klein label; niets kleiner | 13 |

- Eén gouden titel (h1) per scherm. Koppen van blokken en koppen in handboektekst blijven wit.
- Startscherm: de groet is goud ("Goedemiddag,"), de naam wit.
- Geen woorden in hoofdletters, alleen in het logo.

## Knoppen

Alle knoppen zijn minimaal 48 hoog. Onderdeel: `src/kern/ui/button.tsx`.

| Knop | Wanneer | Variant |
|---|---|---|
| Rood, gevuld, zonder rand | De laatste stap: Inloggen, Afronden, Publiceren. **Hooguit één per scherm** | `laatste` |
| Wit | Al het andere: Bewaren, Nieuw…, Wijzigen | gewoon |
| Grijze rand | Tweede keuze, "… toevoegen" (met plus) | `outline` |
| Alleen tekst | Annuleren | `ghost` |
| Grijze rand, lichtrood woord en icoon | Verwijderen en weggooien | `destructive` |
| Goud | Knoppen in de bovenbalk | `werkbalk`, `tekst` |

- **Geen gekleurde rand om een knop.** Uitzondering: Inklokken op het startscherm (SPEC §10.4). "Beheer sluiten" heeft een grijze rand.
- Staat er een vraag open, dan is alleen de bevestiging rood.
- Hoofdknop eerst, Annuleren rechts ernaast. Tijdens het laden staat er "Bezig…".
- "… toevoegen" heeft een rand en een plus-icoon. "Nieuwe …" staat rechts naast de titel en opent een blok boven de lijst.
- **Toetsenbord:** een witte lijn van 2 px met 2 px afstand, overal dezelfde (`globals.css`). Bij klikken of tikken zie je die niet; alleen een veld waarin je typt heeft hem altijd. Zet dus nooit een eigen focusrand in een scherm.

## Velden

- Label erboven, fout eronder met icoon (`Foutregel`).
- Tekstveld, keuzelijst en tekstvak zien er gelijk uit: zwart vlak, grijze veldrand.
- Aankruisvakje 24, raakvlak 48. Schakelaar 48 × 28; geldt meteen.

## Meldingen

- Fout, waarschuwing of gelukt (`Melding`): rand en icoon in kleur, tekst wit.
- Zeg wat er is en wat je kunt doen.
- Een lege lijst is een kaart met één zin (`Leeg`).

## Vragen

- Verwijderen, terugzetten en publiceren krijgen één vraag op de plek van de knop (`BevestigKnop`), met "Ja, …" en rechts daarvan "Annuleren". Het vak is grijs, zonder gekleurd kader.
- Alleen Afronden heeft een paneel onderin.
- Geen vensters van de browser, behalve bij het sluiten van het tabblad.

## Labels

Altijd tekst, hoeken 4, dunne rand in kleur (`src/kern/ui/labels.tsx`). Stippellijn: kan nog veranderen.

## Hoeken

Knop, veld, rij en label 4. Kaart en tegel 8. Alleen de schakelaar, het accountbolletje, de voortgangsstreep en een stip zijn rond.

## Ruimte

Alleen deze treden: 4 · 8 · 12 · 16 · 24 · 32 · 48. Geen tussenmaten (6, 10, 14, 20). Wat bij elkaar hoort, staat dichter bij elkaar ([Atlassian](https://atlassian.design/foundations/spacing)).

| Waar | Maat |
|---|---|
| Zijmarge van de pagina | telefoon 16, vanaf tablet 32 (24 naast een linkerkolom op tablet) |
| Boven / onder de inhoud | 24 (telefoon 16) / 48 |
| Tussen tegels | 16 |
| Tussen losse regels in een lijst | 8 |
| Binnenruimte van een kaart | 24 (telefoon 16) |
| Tussen twee blokken met een eigen kop | 32 |
| Tussen een kop en wat eronder hoort | 12 |
| Tussen icoon en tekst | 12 (tegel 16) |
| Tussen knoppen naast elkaar | 8 |

## Breedte

Lezen, invullen en lijsten: 768. Alleen de weeklijst en het formulier in Beheer: 1280. De inhoud staat midden in de ruimte naast de linkerkolom en beweegt mee. Waarom: regels blijven leesbaar ([Baymard](https://baymard.com/blog/line-length-readability)) en het scherm verspringt niet; [Shopify Polaris](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/page) doet het ook zo.

## Hoogtes

Knop, veld en menurij minimaal 48. Lijstregel 64. Bovenbalk 72 (telefoon 64). Tegel 88.

## Iconen

Eén set (Lucide), dunne lijn. Goud voor onderdelen, grijs voor bediening, eigen kleur voor een stand. Nooit OS-rood.

## Uitklappen

- Pijltje rechts: omlaag is dicht, omhoog is open. De hele regel is klikbaar.
- Een pijltje naar rechts betekent: opent een andere pagina.
- Uitleg langer dan één regel zit achter "Meer uitleg".

## Vaste plekken

- **Bovenbalk in de app:** logo links, titel "Onderdeel – naam", rechts "Beheer" (alleen voor wie mag).
- **Bovenbalk in Beheer:** gouden tint met 2 px gouden lijn, moersleutel + "Beheer" op de plek van het logo, alleen de naam als titel (niet op de telefoon) en rechts "Beheer sluiten" met kruisje (telefoon: "Sluiten").
- Beide knoppen gaan naar dezelfde plek aan de andere kant; bestaat die niet, dan naar het onderdeel of het startscherm.
- Een gouden lijn onder de bovenbalk betekent: je zit in Beheer. De gewone balk heeft geen lijn; de lijn van osbestellen.nl nemen we dus bewust niet over.
- **Linkerkolom:** gouden iconen. Wat open staat: zachte gouden tint en vette tekst, geen streepje.
- **Dag kiezen:** de dag kies je in één brede balk boven de titel: pijl, kalender met datum, pijl; hij blijft in beeld bij scrollen. Niet op vandaag wordt de balk amber, met een korte zin en de knop "Naar vandaag"; een maandkeuze heeft dezelfde vorm maar wordt nooit amber.
- **Balk onderin:** tekst links, knoppen rechts. In Beheer zwevend, bij invullen een strook.

## Bediening is overal hetzelfde

- Instellingen wijzig je alleen in Beheer, nooit op een lees- of invulscherm.
- Schakelaars en volgorde in lijsten gelden meteen, met "Ongedaan maken" in de melding. Tegels: Bewaren of Herstel. Inhoud (lijst, formulier, pagina) geldt pas na Publiceren.
- Volgorde wijzig je door te slepen, met pijltjes als tweede manier.

## Toon

De site verkoopt, de app helpt. Zelfde "je", minder bijvoeglijke woorden.

- Hele werkwoorden op knoppen: "Ja, afronden", niet "OK".
- "Niet bewaard. Geen verbinding." en niet "Er is een fout opgetreden (500)."
- Geen uitroeptekens in meldingen.

## Eén bron

Maten en vormen staan in de gedeelde onderdelen (`src/kern/ui`: Inhoudsvlak, Paginakop, knop, veld, melding, label). Schermen zetten geen eigen paginamarge of kleur.

Uitzonderingen met een eigen indeling: startscherm (middenas), inlogschermen en de printweergave (A4).

## Nakijklijst voor een nieuw scherm

- [ ] Eén gouden titel; blokkoppen wit
- [ ] Hooguit één rode knop, en alleen voor de laatste stap
- [ ] Geen gekleurde rand om knoppen of vragen
- [ ] Verwijderen: grijze rand, lichtrood woord en prullenbak
- [ ] Alleen gedeelde onderdelen; geen losse kleuren of maten
- [ ] Alles wat je aanraakt is minimaal 48 hoog
- [ ] Met Tab zie je overal de witte lijn
- [ ] Kleur staat nooit alleen: er is een woord of icoon
- [ ] Woorden uit de woordenlijst
- [ ] Bekeken op 1280, tablet en 375 breed
