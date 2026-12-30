# To-do

Openstaande punten die nog moeten gebeuren. Afgevinkt = weghalen en een regel in `LOGBOEK.md`.

- [ ] **Knop "Alles publiceren"** in Beheer → Handboek: alle concepten (of een selectie) in één keer publiceren, met de gebruikelijke rechtencontrole. Let op: onder Beheer → Handboek → Importeren bestaat al "Publiceer de import" (niet-lege import-concepten; pagina's met <<…>> worden sinds 2026-12-23 overgeslagen); bekijken of die kan opgaan in de nieuwe knop.
- [ ] **Verwijzingen zonder lijst** (eigenaar kiest): "Telefonische aannamelijst" en "Klusjeslijst front of house" staan in het handboek en in Word, maar niet als lijst in de app. Managers zien die regels niet op algemene pagina's. Alsnog als lijst toevoegen, of de regel weghalen. In Word nog aanpassen: "(Heiloo)"/"(Heerhugowaard)" uit de verwijzingen op algemene pagina's, en de paragraafnummers (in de app hersteld op 2026-12-23).
- [ ] **"Bekijk als manager"** in Beheer: alleen-lezen voorbeeld van wat een manager van een vestiging ziet (geen prioriteit).
- [ ] **Vestigingen beheren** in de app (gebruikers beheren is klaar). Bij een nieuwe vestiging: registraties klaarzetten en lijsten kopiëren van een bestaande vestiging (hoeveelheden leeg, namen én aliassen mee, dan werken de handboekverwijzingen meteen). Handboek via Word-sjabloon met koppen; geen AI nodig.
- [ ] **Allergenenprotocollen bevestigen** (Os): actualiteit, kruisbesmetting en het onderscheid allergie, coeliakie en intolerantie; daarna de pagina Allergenen publiceren.
- [ ] **Laatste 10 losse linkpagina's verwijderen** (Klachten registreren, Klantfeedback registreren, Derving registreren, Kastellingsformulier, Schoonmaak en schoonmaakschema's; elk Heiloo + Heerhugowaard): pas nadat de concepten van "Klachten aannemen en oplossen", "Reviews en klantfeedback", "Derving registreren", "Financiële dagsluiting" en "Schoonmaak en schoonmaakschema's" zijn gepubliceerd; daarna verwijzingsnummers nalopen. Alle 22 linkpagina's ook uit Word halen.
- [ ] **Dagkaart bestellen Heerhugowaard**: bestellijst ontbreekt in de aangeleverde documenten (andere lijsten verwijzen er wel naar). Nodig van Os: producten per leverancier en hoeveelheden per dag, en of Heerhugowaard zelf bestelt of via Heiloo. Niet kopiëren van Heiloo.
- [ ] **Taken & checklists: ingevulde waarden bewaren?** (navragen bij Robert) Registraties blijven bewaard; van werklijsten hoeft dat waarschijnlijk niet. Nu worden invulvelden (Bestel, Voorraad, Te pompen) nog per dag bewaard (SPEC §13.28). Keuze: **na de dag wissen** (advies) of **nooit bewaren**. Ook vragen: moeten afgeronde lijsten bewaard blijven als afvinken later aangaat? Daarna SPEC en BESLUITEN bijwerken en de oude testinvoer van lijsten wissen.
- [ ] **AI-hulp** (later, na de test door Robert; spelregels in SPEC §11). Eerst Robert vragen welk werk hem de meeste tijd kost. Voorgestelde volgorde: (1) schrijfhulp in het handboek, (2) rommelig Word-document sorteren tot concepten, pas bij een nieuwe vestiging, (3) lijsten met hoeveelheden uit een document halen, altijd laten nakijken, (4) chat-assistent in Beheer, voorlopig niet. Vooraf nodig: aanbieder kiezen, maandkosten uitzoeken, account en verwerkersovereenkomst op naam van Os.
- [ ] **Vragen aan Robert over inloggen**: (1) tweestapsverificatie (code op de telefoon) wel of niet; advies: alleen voor hem en de tweede beheerder, één keer per apparaat; staat nu uit. (2) Vult personeel zonder account straks iets in op het gedeelde scherm in de vestiging?
- [ ] **Online zetten bij Scalingo**: de app is voorbereid (stappen in BEHEER.md). Nodig van Robert: Scalingo-account met betaalgegevens en btw-nummer, gewenst webadres, naam en e-mail van de eerste beheerder. Daarna: uitrollen, gegevens overzetten, nalopen op een echte iPad, herstel van een back-up oefenen.

## Feedback na doorloop met collega (2026-12-30)

Gebouwd op 2026-12-30, behalve wat hieronder nog open staat.

**A. Vaste bovenbalk op elk scherm**
- [x] A1. Overal dezelfde balk: linksboven het logo (naar het startscherm) met direct ernaast één pijltje terug; rechtsboven Beheer en het account.
- [x] A2. Logo ook buiten het handboek tonen; Beheer ook op de schermen waar die nu ontbreekt (o.a. handboekpagina, lijst, registratie). Beheer blijft alleen zichtbaar voor wie iets mag beheren.

**B. Handboek: navigatie en lezen**
- [x] B1. "Alle secties" weg, uit de zijbalk en als pagina met tegels.
- [x] B2. Handboek opent op de Leeswijzer. De Leeswijzer is één pagina: klikken opent hem direct, zonder uitklappen.
- [x] B3. Eén sectie tegelijk open: een andere sectie openen sluit de vorige.
- [x] B4. Klikken op de naam van een open sectie sluit hem ook, niet alleen het pijltje.
- [x] B5. Klikken op een sectie opent rechts de startpagina van die sectie: een korte inleiding, zonder de lijst met pagina's (die staat al links).
- [ ] B6. Inleidingen voor de startpagina's: concept in `ontwerp/inleidingen-concept.md`, **wacht op akkoord van de eigenaar**; daarna in Beheer → Handboek → Hoofdstukken invullen.
- [x] B8. Bovenbalk op een handboekpagina toont sectie én pagina, bijv. "Jouw rol als vestigingsmanager – Het concept".
- [x] B7. Zoekbalk: onderzocht, advies is bovenaan de linkerkolom laten, met "Zoek in het handboek" en vast bovenin (`ontwerp/UX-ONDERZOEK.md`). Gebouwd, met zoekknop rechts voor aanraakschermen.

**C. Lezen en beheren strikt gescheiden**
- [x] C1. Aanpassen kan alleen in Beheer. Uit het handboek weg: nieuwe pagina, importeren, volgorde, verwijderd/terugzetten, Wijzig, Versies en de beheerbalk op een pagina.
- [x] C2. Deze functies een plek geven in Beheer → Handboek, inclusief nieuwe pagina toevoegen. Rechten blijven gelijk.

**D. Beheer: gebruikers**
- [x] D1. Kop "Wachtwoord" duidelijker. Voorstel: "Wachtwoord vergeten?" met knop "Link voor nieuw wachtwoord maken"; bij wie nog geen wachtwoord koos: "Nog geen wachtwoord" met knop "Nieuwe uitnodigingslink maken".

**E. Taken & checklists en Registraties in de stijl van het handboek**
- [x] E1. Gekozen: voorstel 1. Voor Taken zonder momenten: afdeling uitklappen, daaronder direct de lijsten, datum bij de titel (`ontwerp/taken-registraties-voorstellen.html`). Akkoord op die indeling, met **blokken** Openen, Voorbereiden, Sluiten (vanaf vier lijsten). Titel links en datum rechts op dezelfde regel (vorm 2). Daarna bouwen.

- [x] E2. Zelfde regels als het handboek voor de linkerkolom (Taken én Registraties): één sectie tegelijk open, een andere openen sluit de vorige, klikken op de tekst opent én sluit.

**F. Vaste stijlregels**
- [x] F1. Regels voor marges, ruimte tussen tegels, hoeken en letters: voorstel in `ontwerp/STIJLREGELS.md`; toegepast.
- [x] F2. Alle schermen gelijk trekken volgens die regels (tegelijk met A).

**G. Tweede ronde (2026-12-30)**
- [x] G1. Registraties: duidelijke knop "+ Nieuwe registratie" en overal dezelfde woorden (Nieuwe registratie, Registratiegeschiedenis).
- [x] G2. Titel in de bovenbalk begint bij de rand van de linkerkolom en schuift mee.
- [x] G3. Volgorde van de tegels op het startscherm per vestiging instelbaar in Beheer (manager: eigen vestiging).
- [x] G4. Passend icoon per handboeksectie.
- [x] G5. Eén breedte voor alle pagina's; breed alleen voor de weeklijst en het formulier in Beheer.
- [x] G6. FOH-logboek: namen onder het invulveld, tijden bij twee of meer bestuurders, vestiging geen invulveld meer. Auto's in Beheer op dezelfde manier toevoegen, aanpassen en verwijderen.
- [x] G7. Knop om de linkerkolom te verbergen staat rechts boven die kolom en beweegt mee; bovenbalk iets groter.
- [x] G8. Uitleg bij taken achter "Meer uitleg"; één korte regel (tot 60 tekens) blijft staan. Open onderdeel: gouden tint in plaats van een streepje.
- [x] G9. Registratiegeschiedenis inklapbaar, met dezelfde zoekbalk als het handboek.
- [x] G10. Tegels slepen in Beheer (of kiezen en verplaatsen met knoppen).
- [x] G11. Korte inleiding per handboeksectie (lokaal ingevuld; teksten in `ontwerp/inleidingen-concept.md`).
- [ ] G12. Beheer eenvoudiger maken: voorstel in `ontwerp/beheer-voorstel-2.html` en `ontwerp/BEHEER-ONDERZOEK.md`, keuze eigenaar.

**Besloten (2026-12-30)**
1. Pijltje terug gaat naar het scherm waar je net was.
2. Inleidingen: Claude maakt concepten op basis van de bestaande pagina's, de eigenaar keurt goed.
3. Concepten zijn alleen in Beheer te zien, niet in het leesscherm.
4. De zoekbalk zoekt alleen in het handboek.
