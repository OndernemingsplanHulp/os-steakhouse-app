# Beheer: wat kan duidelijker?

Onderzoek van 30 december 2026. Schetsen: [beheer-voorstel-2.html](beheer-voorstel-2.html) (klikbaar, er wordt niets opgeslagen). Het oudere `beheer-voorstel.html` van 14 december is het ontwerp van het huidige Beheer en blijft staan.

**Kort:** alles zit erin, maar elk scherm vraagt eerst om lezen. Drie dingen helpen het meest: een vaste navigatie in Beheer, rustige rijen die je gewoon aantikt, en bewerkschermen die beginnen met waar je voor komt.

Bekeken als testbeheerder op 1280 × 800; op 768 × 1024 het overzicht, Handboek, Taken, Startscherm, een weeklijst en een formulier. Grootte: klein = opmaak of tekst, middel = een scherm anders opbouwen, groot = meerdere schermen.

## Per scherm, grootste effect eerst

### 1. Heel Beheer: geen vaste navigatie (middel)

- **Gezien:** Handboek, Taken en Registraties hebben buiten Beheer een linkerkolom, Beheer niet. Van Taken naar Gebruikers is altijd: terug, dan opnieuw kiezen. De schermnaam staat dubbel: "Beheer taken & checklists" in de balk en "Taken & checklists" eronder.
- **Voorstel:** dezelfde linkerkolom als in de rest van de app: Overzicht, Handboek, Taken & checklists, Registraties, Gebruikers, Startscherm. Met een cijfer waar iets aandacht nodig heeft. In een bewerkscherm op een staande iPad is de kolom ingeklapt.
- **Waarom:** zichtbare navigatie met woorden werkt beter dan verstopte [1]. Apple raadt aan de kolom niet standaard te verbergen en hooguit twee niveaus te tonen [2]. Notion werkt ook met een kolom die je kunt inklappen [3]. De kolom bestaat al in de app, dus niemand hoeft iets nieuws te leren.

### 2. Weeklijst bewerken: de aantallen staan te laag (middel)

- **Gezien:** bij "Voorbereiding koude kant" begint de tabel op 732 px, op een scherm van 800 px hoog. Bij de dagkaart begint hij op 1322 px, na 42 invulvelden en keuzes op de pagina. Op de staande iPad ligt het lege vak "Kies een regel in de tabel" over de tabel heen.
- **Voorstel:** de aantallen bovenaan. De instellingen worden één regel ("Front of house · Overdag · Elke dag") met de knop *Instellingen wijzigen*; de groepen gaan daarin mee. Het bewerkvak verschijnt pas als je een regel aantikt.
- **Waarom:** toon eerst wat mensen vaak nodig hebben en zet de rest achter een duidelijke knop [4]. GOV.UK vat gegevens ook samen met een wijzig-link erbij [5].

### 3. Lijst met taken: te veel knoppen per rij (middel)

- **Gezien:** elke rij heeft een oogknop, een schakelaar Afvinken en een pijl. Daarboven staan op Heiloo vijf filters, *Volgorde* en *Selecteren*. Op de naam tikken doet niets, alleen de pijl opent; bij Gebruikers opent de hele rij wel. "Zichtbaar" op een knop kan ook gelezen worden als "maak zichtbaar". Afvinken staat bij alle 15 lijsten uit.
- **Voorstel:** tik op de naam om te openen. Eén schakelaar: *Zichtbaar*. Afvinken, volgorde en selecteren onder de drie puntjes; staat afvinken aan, dan staat dat onder de naam. "Versie 1" weg uit de rij.
- **Waarom:** een schakelaar past bij iets dat meteen geldt [6]. Bij meer dan twee acties per rij raadt het ontwerpsysteem Carbon een menu aan [7].

### 4. Handboek: hoofdstukken op drie plekken (groot)

- **Gezien:** een hoofdstuk staat in de lijst, op het scherm *Hoofdstukken* en op een eigen hoofdstukscherm. In de lijst heeft elke rij links én rechts een pijl die iets anders doet. Het filter zegt "Alle 146", maar dat zijn hoofdstukken en pagina's samen.
- **Voorstel:** één lijst. Tik op een hoofdstuk om het open te klappen; naam, icoon, volgorde en verwijderen onder de drie puntjes. *Nieuwe pagina* is de hoofdknop, *Importeren* de tweede. In het filter alleen pagina's tellen.
- **Waarom:** meerdere wegen naar dezelfde functie maken een scherm onrustig [4].

### 5. Handboekpagina: vijf knoppen en twee keer "verbergen" (middel)

- **Gezien:** *Wijzig, Versies, Instellingen, Intrekken* en *Verwijderen* staan naast elkaar over twee regels. *Intrekken* heeft hetzelfde oogje als *Verborgen* in de lijst, maar doet iets anders: het haalt de publicatie weg.
- **Voorstel:** *Wijzig* (en bij een concept *Publiceren*) zichtbaar, de rest onder de drie puntjes. *Intrekken* wordt *Publicatie intrekken* met een ander icoon.
- **Waarom:** één hoofdactie per pagina, met een werkwoord dat zegt wat er gebeurt [8].

### 6. Formulier bewerken: alles staat open (groot)

- **Gezien:** elk veld is een groot blok met naam, toelichting, vinkje, pijlen en prullenbak. Het FOH-logboek is daardoor 3639 px lang, ruim vier schermen.
- **Voorstel:** elk veld één regel (naam, soort, verplicht). Tik om dat ene veld te openen. *Voorbeeld* blijft bovenaan.
- **Waarom:** zelfde reden als bij de weeklijst [4].

### 7. Overal: drie manieren van bewaren (klein)

- **Gezien:** verbergen geldt meteen, een gebruiker *bewaar* je, de instellingen van een pagina sla je *op*, een lijst *publiceer* je. De balk met *Publiceren* staat er ook als er niets gewijzigd is.
- **Voorstel:** overal *Bewaren* in plaats van *Opslaan*. De publiceerbalk alleen tonen na een wijziging, met "Je wijzigingen zijn nog niet zichtbaar voor managers."
- **Waarom:** Toast, een systeem voor horeca, toont ook pas na een wijziging een melding om te publiceren [9].

### 8. Nieuw maken: steeds op een andere plek (klein)

- **Gezien:** bij Gebruikers een witte knop bovenaan, bij Handboek een grijze knop tussen twee andere, bij Taken en Registraties een open formulier onderaan de pagina.
- **Voorstel:** altijd één witte knop rechtsboven: *Nieuwe pagina, Nieuwe lijst, Nieuw formulier, Nieuwe gebruiker*. Het formulier opent bovenaan.
- **Waarom:** een vaste plek hoef je maar één keer te leren.

### 9. Registraties: dubbele namen (klein)

- **Gezien:** FOH-logboek en Kastelling staan er twee keer; alleen een klein label zegt welke vestiging. Het onderdeel heet *Registraties*, maar de titel is *Formulieren*.
- **Voorstel:** dezelfde vestigingskeuze als bij Taken en de titel *Registraties*. Formulieren voor alle vestigingen blijven bij beide zichtbaar met het label *Algemeen*.

### 10. Overzicht van Beheer (klein, samen met punt 1)

- **Gezien:** "Aandacht nodig" is goed. Daaronder staan vijf grote kaarten met uitleg en tellers zoals "0 verborgen".
- **Voorstel:** met een linkerkolom vervallen de kaarten. Over blijven *Aandacht nodig* en snelkoppelingen naar de bestaande "nieuw"-formulieren. Op de telefoon is de lijst met onderdelen het scherm.
- **Waarom:** Shopify raadt af de navigatie nog eens in de pagina te herhalen [8].

### 11. Gebruikers en Startscherm (klein)

- **Gebruikers** is het duidelijkste scherm: hele rij aantikbaar, alleen een label als er iets afwijkt. Neem dit als voorbeeld. Square deelt een teamlid ook op in blokken [10].
- **Startscherm:** de knoppen "Managers: zichtbaar" worden dezelfde schakelaars als bij punt 3. Het slepen van tegels valt buiten dit voorstel.

### 12. Woorden (klein)

"Kop van de normkolom" wordt "Kop boven de aantallen", "normen ontbreken" wordt "aantallen ontbreken". Als een scherm deze voorstellen volgt, kan de uitlegregel onder de titel meestal weg. De uitleg bij wachtwoorden en bij uitzetten blijft: daar voorkomt hij fouten.

## Twee indelingen

| | A: linkerkolom | B: tabbladen boven |
|---|---|---|
| Sterk | Zelfde als de rest van de app; ruimte voor cijfers en groei | Meer breedte voor de inhoud; minder werk |
| Zwak | Kost breedte op een staande iPad | Nieuw patroon in de app; stapelt met vestiging en filter; zes past net op 768 px |

**Advies: A.** B is niet fout: Apple noemt tabbladen juist als eerste optie bij weinig onderdelen [2]. Maar deze app gebruikt overal al een linkerkolom, en dat weegt zwaarder.

## Volgorde van bouwen

1. Klein: punten 7, 8, 9 en 12.
2. Linkerkolom en overzicht: punten 1 en 10.
3. Rustige rijen en de weeklijst: punten 2 en 3, daarna 11.
4. Handboek en formulier: punten 4, 5 en 6.

Rechten en vestigingsafscherming veranderen nergens. Een manager ziet in de kolom alleen de eigen onderdelen, dus geen Gebruikers.

## Keuzes voor de eigenaar

1. **Linkerkolom of tabbladen?** Advies: linkerkolom.
2. **Afvinken in de rij of onder de drie puntjes?** Advies: onder de puntjes, zolang het bijna nooit aan staat.
3. **Oogknop of schakelaar voor zichtbaar?** Advies: schakelaar. Dit vervangt de oogknop uit het ontwerp van 14 december.
4. **Mag het aparte scherm Hoofdstukken weg?** Advies: ja, alles in één lijst.
5. **"Normen" of "aantallen"?** Advies: aantallen, tenzij managers zelf "normen" zeggen.

## Bronnen

Alle pagina's zijn gelezen via een hulpmiddel dat een samenvatting maakt; bij Apple kwam de volledige tekst mee. Van Carbon is alleen de samenvatting in de zoekresultaten gezien.

1. [Nielsen Norman Group: verticale navigatie](https://www.nngroup.com/articles/vertical-nav/)
2. [Apple: Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars.md)
3. [Notion: de zijbalk](https://www.notion.com/help/navigate-with-the-sidebar)
4. [Nielsen Norman Group: stap voor stap tonen](https://www.nngroup.com/articles/progressive-disclosure/)
5. [GOV.UK: Summary list](https://design-system.service.gov.uk/components/summary-list/)
6. [Nielsen Norman Group: schakelaars](https://www.nngroup.com/articles/toggle-switch-guidelines/)
7. [Carbon: Data table](https://v10.carbondesignsystem.com/components/data-table/usage/) (alleen zoekresultaat; oudere versie 10)
8. [Shopify: navigatie](https://shopify.dev/docs/apps/design-guidelines/navigation)
9. [Toast: publiceren](https://doc.toasttab.com/doc/platformguide/platformHowToPublish.html)
10. [Square: teamleden beheren](https://squareup.com/help/us/en/article/8356-add-and-manage-team-members)

## Niet bekeken

- Beheer als echte manager; de verschillen komen uit de code.
- De schermen Importeren, Versies en de teksteditor van het handboek.
- Telefoonformaat, een echte iPad en echte gebruikers. Laat een manager na de bouw zonder hulp één aantal wijzigen en publiceren; dat zegt meer dan dit onderzoek.
