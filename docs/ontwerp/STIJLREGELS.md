# Stijlregels: marges, ruimtes en maten

Status: **toegepast** (2026-12-30). Kleuren en huisstijl: SPEC §9.7. Uitgangspunt: vaste treden, gebaseerd op 8 px met een halve stap van 4 ([Atlassian](https://atlassian.design/foundations/spacing)); wat bij elkaar hoort staat dichter bij elkaar.

## De regels

**1. Ruimte: alleen deze treden:** 4 · 8 · 12 · 16 · 24 · 32 · 48 px. Geen tussenmaten (6, 10, 14, 20).

| Waar | Maat |
|---|---|
| Zijmarge van de pagina | telefoon 16, vanaf tablet 32 (24 naast een linkerkolom op tablet) |
| Boven de inhoud / onder de inhoud | 24 (telefoon 16) / 48 |
| Tussen tegels | 16 |
| Tussen losse regels in een lijst | 8 |
| Binnenruimte van een kaart | 24 (telefoon 16) |
| Tussen twee blokken met een eigen kop | 32 |
| Tussen een kop en wat eronder hoort | 12 |
| Tussen icoon en tekst | 12 (tegel 16) |
| Tussen knoppen naast elkaar | 8 |

**2. Breedte van de inhoud:** lezen, invullen en lijsten 768 px; alleen de weeklijst en het formulier in Beheer 1280 px. Midden in de ruimte tussen de linkerkolom en de rechterkant: links en rechts evenveel ruimte, meebewegend met de kolom. Waarom: regels blijven leesbaar (50–75 tekens, [Baymard](https://baymard.com/blog/line-length-readability)) en het scherm verspringt niet tussen onderdelen; [Shopify Polaris](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/page) gebruikt ook één standaardbreedte met breed als uitzondering.

**3. Hoeken:** kaart en tegel 16, knop, veld en rij 12, label rond.

**4. Hoogtes:** bovenbalk 72 (telefoon 64), knop, veld en menurij minimaal 48, lijstregel 64, tegel 88.

**5. Letters:** paginatitel 34 (telefoon 28), blokkop 20, handboektekst en tegel 17, gewone tekst 16, bijschrift 14, klein label 13. Niets kleiner dan 13.

**6. Open onderdeel in de linkerkolom:** zachte gouden tint en vette tekst, geen streepje. Uitleg die langer is dan één regel zit achter "Meer uitleg".

**7. Eén bron:** de maten staan in de gedeelde onderdelen (`src/kern/ui`: Inhoudsvlak, Paginakop, tegels, kaart). Schermen zetten geen eigen paginamarge.

**8. Bediening is overal hetzelfde** (uit `CONSISTENTIE-AUDIT.md`):

- Instellingen wijzig je alleen in Beheer, nooit op een lees- of invulscherm.
- Schakelaars en volgorde in lijsten gelden meteen, met "Ongedaan maken" in de melding. Tegels: Bewaren of Herstel. Inhoud (lijst, formulier, pagina) geldt pas na Publiceren.
- Verwijderen, terugzetten en publiceren krijgen één vraag op de plek van de knop, met "Ja, …" en rechts daarvan "Annuleren". Alleen Afronden heeft een paneel onderin. Geen vensters van de browser, behalve bij het sluiten van het tabblad.
- Volgorde wijzig je door te slepen, met pijltjes als tweede manier.
- Hoofdknop eerst, Annuleren rechts ernaast. Tijdens het laden staat er "Bezig…".
- "… toevoegen" is een knop met rand en plus-icoon. "Nieuwe …" staat rechts naast de titel en opent een blok boven de lijst.
- Balk onderin: tekst links, knoppen rechts. In Beheer zwevend, bij invullen een strook.
- Tekstveld, keuzelijst en tekstvak zien er gelijk uit. Aankruisvakje 24 px, schakelaar 48×28.
- Labels en meldingen alleen uit de gedeelde onderdelen; een melding is fout, waarschuwing of gelukt.
- Openklappen heeft altijd een pijltje rechts: omlaag als het dicht is, omhoog als het open is. Een pijltje naar rechts betekent: opent een andere pagina. Een lege lijst is een kaart met één zin.
- Bovenbalk: "Onderdeel – naam", in Beheer "Beheer – naam".

Uitzonderingen: startscherm (eigen middenas), inlogschermen en de printweergave (A4).

## Wat er afweek (rechtgetrokken op 2026-12-30)

| Onderdeel | Was | Is |
|---|---|---|
| Zijmarge | 48 op de meeste schermen, 40 bij Taken; telefoon 16 en 20 | 32 / telefoon 16 |
| Ruimte boven de inhoud | 4, 8 en 24 | 24 |
| Ruimte onder de inhoud | 56, 64 en 88 | 48 (meer waar een vaste onderbalk staat) |
| Tussen tegels | 14 (startscherm 10 en 16) | 16 |
| Binnenruimte kaart | meestal 20, soms 16, 24 of 32 | 24 |
| Hoeken van kaarten en regels | 14 en 16 door elkaar | 16 |
| Letters | 16 verschillende maten in gebruik, waaronder 10 en 11 | 7 vaste maten |
