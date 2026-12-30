# Consistentie-audit van de hele app

Datum: 2026-12-30. Bekeken als Test Beheerder, vooral op 1280 breed en een deel van de schermen op 768 en 375. De code is nagelopen; er is niets gewijzigd.
Regelnummers horen bij de stand van 15:25. Anderen werkten toen nog in Beheer, dus een regel kan verschoven zijn. Paden beginnen bij `src/app/(app)/`, tenzij er `kern/` staat.

**Klein** = één of twee bestanden, **middel** = een gedeeld onderdeel maken en op enkele plekken gebruiken, **groot** = werkwijze op meerdere schermen veranderen.

## Verschillen

| Nr | Waar | Verschil | Zo hoort het | Ernst | Werk |
|---|---|---|---|---|---|
| 1 | Taken, lijst openen: `taken/[vestiging]/[lijstId]/lijst.tsx:284`, `taken/afvink-schakelaar.tsx` | De beheerder zet Afvinken aan of uit op het invulscherm. Dit is een instelling, en die staat ook al in Beheer (drie puntjes). | Schakelaar weg uit Taken, alleen in Beheer. Volgt uit het besluit "aanpassen alleen in Beheer". | hoog | klein |
| 2 | Beheer, Startscherm: `beheer/startscherm/volgorde.tsx:150-157` | Na het slepen van een tegel moet je nog op Bewaren drukken. De schakelaars eronder en de volgorde in de lijsten gelden wel meteen. | Loslaten = bewaard, met alleen de knop "Herstel". Volgt uit het besluit "meteen klaar". (Dit bestand werd net gewijzigd: eerst nagaan of Bewaren bewust is.) | hoog | klein |
| 3 | Registratieformulier wijzigen: `beheer/registraties/[formulierId]/formulier-editor.tsx:239` (sectie) en `:521` (veld). Takenlijst: `beheer/taken/[lijstId]/weeklijst-editor.tsx:226` en `:373` | Een sectie of veld is met één tik weg, zonder vraag. Bij een takenlijst wordt wel gevraagd "Regel verwijderen?". | Overal dezelfde vraag, met "Ja, verwijderen" en "Annuleren". | hoog | klein |
| 4 | Vragen "weet je het zeker": `kern/ui/bevestig-knop.tsx`, `beheer/handboek/pagina/[paginaId]/beheerbalk.tsx:204`, `beheer/beheer-lijst.tsx:328`, `taken/[vestiging]/[lijstId]/lijst.tsx:769` | Vier uitvoeringen: vraag bij de knop, twee eigen vlakken en een paneel dat van onderen opkomt. In dat paneel heet Annuleren "Verder invullen". | Eén gedeelde vraag op de plek van de knop, altijd met "Ja, …" en "Annuleren". Over Afronden: zie vraag 4. | hoog | middel |
| 5 | Publiceren: `formulier-editor.tsx:306`, `weeklijst-editor.tsx:522`, `beheerbalk.tsx:119` | Registratieformulier vraagt eerst, takenlijst staat meteen live, handboekpagina vraagt een vinkje "goedgekeurd door Os" (zonder Annuleren). | Altijd één korte vraag. Bij het handboek blijft het vinkje, met Annuleren erbij. Zie vraag 2. | hoog | klein |
| 6 | Volgorde wijzigen: `volgorde.tsx` (tegels), `beheer-lijst.tsx:308` en `:429` (hoofdstukken, pagina's, lijsten), `formulier-editor.tsx:222` (secties) en `:516` (velden), `weeklijst-editor.tsx:220` (regels) | Tegels sleep je. Lijsten hebben een aparte stand met pijltjes en "Klaar". Secties hebben altijd pijltjes. Bij velden en regels moet je het onderdeel eerst openen. | Eén manier. Zie vraag 1. | hoog | groot |
| 7 | Laatste wijziging terugdraaien: `beheer-lijst.tsx:488`, `beheer/startscherm/instellingen.tsx:76`, `volgorde.tsx:155` | Twee keer "Ongedaan maken", één keer "Herstel". Ook de plek verschilt: zwevend onderin, onder de lijst, in de kaart. | Overal "Herstel" (staat zo in de WOORDENLIJST), in dezelfde zwevende melding onderin. | hoog | klein |
| 8 | Schakelaars: `beheer/schakelaar.tsx:29`, `taken/afvink-schakelaar.tsx:28`, `lijst.tsx:301`, `registraties/velden.tsx:118` | Vier keer apart gebouwd, in drie maten: 48×28, 40×24 (twee keer) en 52×32. | Eén gedeelde schakelaar van 48×28, met een aanraakvlak van 48. | hoog | middel |
| 9 | Handboek, link toevoegen: `beheer/handboek/pagina/[paginaId]/bewerken/editor.tsx:189`; weggaan zonder bewaren: `kern/ui/verlaten.ts:15` | Hier verschijnt een venster van de browser zelf. Er is besloten (2026-12-04) dat vragen in het scherm staan. | Linkveld in de werkbalk van de editor; de vraag bij weggaan in de eigen stijl. Alleen bij het sluiten van het tabblad kan het niet anders. | hoog | middel |
| 10 | Balk onderin: `beheer/publiceerbalk.tsx`, `editor.tsx:107`, `registraties/invulformulier.tsx:114`, `lijst.tsx:453`, `import-scherm.tsx:276` | Zwevend en rond in Beheer, een strook over de breedte bij invullen en in de handboekeditor. In de editor staan de knoppen links en de tekst rechts, bij de andere andersom. | Twee vaste soorten: Beheer zwevend, invullen een strook. Altijd tekst links, knoppen rechts. | middel | middel |
| 11 | Corrigeren: `registraties/…/registratie/[registratieId]/page.tsx:39` en `lijst.tsx:492` | Bij een registratie staat Corrigeren in de bovenbalk, bij een takenlijst onderin. | Beide in de balk onderin. | middel | klein |
| 12 | Reden van de correctie: `registraties/correctie-formulier.tsx:59` en `lijst.tsx:505` | Registratie: groot tekstvak in een eigen kaart, knoppen niet vast. Takenlijst: één regel in de vaste balk. | Eén manier: tekstvak boven de vaste balk, knoppen in de balk. | middel | middel |
| 13 | Invulvelden: `kern/ui/input.tsx` tegenover keuzelijsten en tekstvakken in o.a. `beheer/registraties/nieuw-formulier.tsx:43`, `beheer/taken/nieuwe-lijst.tsx:42`, `beheer/gebruikers/formulier.tsx:33`, `beheer/handboek/nieuw/formulier.tsx:49` | Binnen één formulier is het tekstveld lichter dan de keuzelijst ernaast (nagemeten bij Nieuw registratieformulier). Bij Nieuwe pagina zijn ze wel gelijk. Er is geen gedeelde keuzelijst of tekstvak. | Gedeelde keuzelijst en gedeeld tekstvak, met dezelfde kleur, hoogte en focusrand als het tekstveld. | middel | middel |
| 14 | Toevoegen: `formulier-editor.tsx:282, 338`, `weeklijst-editor.tsx:387, 488`, `velden.tsx:485, 547`, `lijst-invoer.tsx:93`, `lijst.tsx:444` | Gevulde knop, knop met rand of knop met stippellijn. Soms een plus-icoon, soms een getypte "+". "Ander product" mist het woord toevoegen. | Knop met rand, plus-icoon, tekst "… toevoegen". | middel | klein |
| 15 | Nieuw maken: `beheer/handboek/nieuw/`, `nieuwe-lijst.tsx`, `nieuw-formulier.tsx`, `beheer-lijst.tsx:408-424` | Nieuwe pagina is een eigen scherm zonder Annuleren. Lijst, formulier en gebruiker openen een blok boven de lijst. Nieuw hoofdstuk staat onderaan de lijst. | Knop rechts naast de titel, blok boven de lijst, met Annuleren. | middel | middel |
| 16 | Verwijderde onderdelen: `beheer-lijst.tsx:55` (filter), `:421` (link), `beheer/handboek/verwijderd.tsx:31, 52` | Taken en Registraties: filter "Verwijderd", openen en dan terugzetten met een vraag. Handboek: apart scherm via een link onderaan, terugzetten zonder vraag. | Overal het filter "Verwijderd". Terugzetten overal met dezelfde vraag. | middel | middel |
| 17 | Labels: `beheer-lijst.tsx:255-259` tegenover `kern/ui/labels.tsx`; `import-scherm.tsx:326`; `beheer/gebruikers/status.tsx:9` | De lijst in Beheer bouwt eigen labels: vestiging grijs en Concept met een gouden rand, terwijl de gedeelde labels een andere kleur en een stippelrand hebben. Bij importeren zijn labels niet rond. | Alle labels uit `labels.tsx`, altijd rond. | middel | klein |
| 18 | Meldingen: `weeklijst-editor.tsx:396`, `lijst.tsx:324`, `velden.tsx:268`, registratiedetail `page.tsx:58`, `kern/ui/merk.tsx` (Foutmelding) | Waarschuwing met of zonder gekleurde achtergrond. Fout soms in een vak, soms als losse rode tekst (o.a. `lijst.tsx:521`). | Eén meldingsvak met drie soorten: fout, waarschuwing, gelukt. | middel | middel |
| 19 | Openklappen: `beheer/handboek/importeren/page.tsx:42`, `publiceer-import.tsx:14`, `import-scherm.tsx:239` tegenover `kern/ui/uitklap.tsx` | Bij Importeren is niet te zien dat iets open kan: het pijltje ontbreekt. | Overal het gedeelde uitklaponderdeel, pijltje rechts. | middel | klein |
| 20 | Vestiging kiezen: `navigatie.tsx` (VestigingKeuze) en `beheer/vestiging-keuze.tsx` | Dezelfde keuze is twee keer gebouwd. In Taken en Registraties staat hij in de linkerkolom, in Beheer boven de lijst. | Plek mag blijven (Beheer heeft een andere kolom), maar één gedeeld onderdeel. | middel | klein |
| 21 | Titel in de bovenbalk van Beheer: `beheer/taken/[lijstId]/page.tsx:20`, `beheer/registraties/[formulierId]/page.tsx:20`, `beheer/handboek/nieuw/page.tsx:25`, `importeren/page.tsx:24`, `pagina/[paginaId]/page.tsx:23` | "Beheer · naam", "Beheer handboek", "Nieuwe pagina" of "Hoofdstuk – Titel". Bij de handboekschermen zie je in de titel niet dat je in Beheer bent. | In Beheer altijd "Beheer – naam", hetzelfde streepje als in de rest van de app. | middel | klein |
| 22 | Knoppen tijdens het laden: "Bezig…" in `handboek/nieuw/formulier.tsx:82` en de inlogschermen; niet bij Publiceren in `weeklijst-editor.tsx:522` en `formulier-editor.tsx:306` | Soms zie je "Bezig…", soms wordt de knop alleen grijs. | Altijd "Bezig…" op de knop, vanuit de gedeelde knop. | middel | klein |
| 23 | Telefoon: `taken/[vestiging]/page.tsx`, `registraties/[vestiging]/page.tsx` tegenover het handboek | Taken, Registraties en Beheer beginnen met het menu. Het handboek opent meteen de Leeswijzer. | Zie vraag 5. | middel | klein |
| 24 | Aankruisvakjes: `formulier-editor.tsx:447, 482`, `weeklijst-editor.tsx:323, 363, 368` (20 px) tegenover `beheerbalk.tsx:133`, `import-scherm.tsx:222` (24 px) | Twee maten; bij selecteren in Beheer nog een derde (`beheer-lijst.tsx:279`, 28 px). | Overal 24 px. De grote afvinkvakjes in Taken blijven een uitzondering. | laag | klein |
| 25 | Annuleren: `lijst.tsx:513`, `correctie-formulier.tsx:79` | Bij een correctie staat Annuleren links van de hoofdknop, bij alle andere formulieren en vragen rechts. | Eerst de hoofdknop, daarnaast rechts Annuleren. | laag | klein |
| 26 | Lijst zonder inhoud: `beheer-lijst.tsx:392`, `handboek/zoeken/page.tsx:45` tegenover de geschiedenis en Taken | Losse grijze tekst op de ene plek, een kaart met tekst op de andere. | Overal een kaart met één zin. | laag | klein |
| 27 | Zoeken: `beheer-lijst.tsx:366` | In Beheer handboek filtert de lijst tijdens het typen, maar er staat ook een zoekknop die niets extra's doet. | Zoekknop weg waar de lijst vanzelf filtert. | laag | klein |
| 28 | Datum: `taken/datum-kiezer.tsx` en `registraties/invulformulier.tsx:105` | Taken heeft pijltjes voor vorige en volgende dag, Registraties een kaal datumveld. | Dezelfde datumkiezer. | laag | klein |
| 29 | Losse kleuren: `beheer-lijst.tsx:280`, `lijst.tsx:596`, `volgorde.tsx:134, 171` | Drie grijstinten staan los in de code en niet in de huisstijl. | Kleuren uit de huisstijl, of één keer als vaste kleur toevoegen. | laag | klein |
| 30 | Printvoorbeeld: `taken/…/print/page.tsx:53` | De keuze Leeg / Zoals ingevuld is 44 px hoog en grijs als hij aan staat; andere keuzes zijn 48 en goud getint. | 48 px en de gouden tint. | laag | klein |

Totaal: 9 hoog, 14 middel, 7 laag.

**Bewust niet genoemd als fout:** bij takenlijsten en registratieformulieren is er geen knop Verwijderen, alleen verbergen (besluit 2026-12-14). Het startscherm, de inlogschermen en de printweergave hebben een eigen opmaak (STIJLBOEK.md).

## Vragen aan de eigenaar

1. **Hoe wil je de volgorde wijzigen in lijsten?**
   A. Overal slepen, met pijltjes als tweede manier. B. Tegels slepen, alle lijsten met pijltjes.
   *Advies: A.* Dan werkt alles zoals bij de tegels. Pijltjes blijven nodig voor toetsenbord en lange lijsten.
2. **Moet Publiceren altijd eerst iets vragen?**
   A. Ja, altijd één korte vraag. B. Nee, meteen live.
   *Advies: A.* Publiceren is meteen zichtbaar voor anderen.
3. **Moet een registratie zichzelf bewaren, zoals een takenlijst?** Nu moet je bij een registratie zelf op "Bewaren als concept" drukken.
   A. Automatisch bewaren. B. Zo laten.
   *Advies: A.* Er gaat dan geen werk verloren. Dit raakt het opslaan van registraties en moet dus volledig getest worden.
4. **Hoe vraagt de app "Afronden?" bij een takenlijst en een registratie?**
   A. Allebei bij de knop. B. Allebei in een paneel onderin, met wat nog open staat en ruimte voor een toelichting.
   *Advies: B, alleen voor Afronden.* De open regels zijn daar nuttig. Alle andere vragen blijven bij de knop.
5. **Waarmee begint het handboek op de telefoon?**
   A. Met het menu, zoals Taken en Registraties. B. Meteen met de Leeswijzer.
   *Advies: A.* Dan werken alle onderdelen hetzelfde.

## Voorgestelde vaste regels

Deze staan inmiddels in STIJLBOEK.md. Regels met een * hangen af van een antwoord hierboven.

1. **Beheren:** instellingen wijzig je alleen in Beheer, nooit op een lees- of invulscherm.
2. **Wat meteen geldt:** schakelaars en volgorde gelden meteen, met "Herstel". Inhoud (lijst, formulier, pagina) geldt pas na Publiceren.
3. **Vragen:** verwijderen, terugzetten en publiceren* krijgen één vraag bij de knop, met "Ja, …" en "Annuleren". Geen vensters van de browser.
4. **Volgorde*:** slepen, met pijltjes als tweede manier.
5. **Knoppen:** één gouden hoofdknop per blok, met Annuleren er rechts naast. Tijdens het laden "Bezig…".
6. **Toevoegen en nieuw:** "… toevoegen" is een knop met rand en plus-icoon. "Nieuwe …" staat rechts naast de titel en opent een blok boven de lijst.
7. **Balk onderin:** tekst links, knoppen rechts. In Beheer zwevend, bij invullen een strook.
8. **Velden:** tekstveld, keuzelijst en tekstvak zien er gelijk uit. Aankruisvakje 24 px, schakelaar 48×28.
9. **Labels en meldingen:** alleen uit de gedeelde onderdelen. Melding is fout, waarschuwing of gelukt.
10. **Openklappen:** altijd een pijltje rechts dat draait.
11. **Bovenbalk:** "Onderdeel – naam"; in Beheer altijd "Beheer – naam".
12. **Lege lijst:** een kaart met één zin.

## Niet gecontroleerd

- Inloggen, tweestaps en wachtwoord kiezen: alleen in de code, niet op het scherm.
- De weergave als vestigingsmanager of medewerker.
- Geopende menu's, vragen en foutmeldingen: alleen in de code.
- Takenlijsten met Afvinken aan: geen bekeken lijst had dit aan staan.
- Een echte iPad of telefoon, en een deel van de schermen op 768 en 375.
