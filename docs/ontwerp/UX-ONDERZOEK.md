# UX-onderzoek: hoe het startscherm en de onderdelen eruit moeten zien

Datum: 2026-12-07 · Status: **gekozen: variant A**, uitgewerkt in [`ontwerp-a.html`](ontwerp-a.html) (de drie oorspronkelijke varianten staan in [`ontwerpvoorbeelden.html`](ontwerpvoorbeelden.html)). Startpagina herzien op 2026-12-07: zie [`startpagina-voorstel.html`](startpagina-voorstel.html) en de sectie onderaan

Doel: een rustige, snelle app voor eigenaren en vestigingsmanagers, vooral op de iPad in de zaak (staand en liggend) en op de pc. Niet een "dashboard vol cijfers", maar een **werkplek**: snel het juiste handboekblad vinden, een registratie invullen en beheren.

## Bronnen en wat we eruit halen

| Bron | Kernpunt | Wat het voor ons betekent |
|---|---|---|
| **Apple Human Interface Guidelines** — navigatie, tab bars, sidebars, layout | Tab bar voor een **klein aantal** hoofdonderdelen; op iPad mag die een **zijbalk** worden als er meer onderdelen zijn. Aanraakdoelen minimaal **44×44 pt**. Inhoud gaat voor, de interface treedt terug ("deference", "clarity"). | Maximaal 4–5 hoofdonderdelen. Knoppen ≥ 48 px (wij zitten al ruim boven Apple's 44). Weinig decoratie, inhoud groot. |
| **Steve Krug — *Don't Make Me Think*** | Elke pagina moet zonder nadenken duidelijk zijn: waar ben ik, wat kan ik hier, hoe kom ik terug. Mensen scannen, ze lezen niet. | Altijd een duidelijke paginatitel + kruimelpad. Labels in gewone taal ("Sluitlijst", niet "Documenten"). |
| **Don Norman — *The Design of Everyday Things*** | Zichtbaarheid, feedback, voorkomen van fouten, herkennen in plaats van herinneren. | Bereik-label (Algemeen / HHW / HEI) altijd zichtbaar. Bevestiging bij publiceren. Direct zichtbaar of iets opgeslagen is. |
| **Jakob Nielsen — 10 usability-heuristieken (NN/g)** | o.a. herkennen boven herinneren, consistentie, minimalistisch ontwerp, foutpreventie; *progressive disclosure*: zelden gebruikte functies naar een tweede scherm. | Beheerfuncties (versies, archiveren) niet op de leespagina tonen voor managers; voor beheerders achter één knop. |
| **Stephen Few — *Information Dashboard Design*** | Een dashboard is **in één oogopslag** te lezen: het belangrijkste het grootst en linksboven, minder belangrijk lager. Geen sier. | Op het startscherm alleen wat vandaag telt: zoeken, de 2–3 meest gebruikte acties, recente wijzigingen. Cijfers pas bij het financieel dashboard. |
| **Laws of UX (Jon Yablonski)** — Fitts, Hick, Jakob | Fitts: grote, nabije doelen zijn sneller. Hick: meer keuzes = langer kiezen. Jakob: mensen verwachten dat jouw app werkt zoals apps die ze al kennen. | Grote tegels/knoppen, weinig keuzes per scherm, navigatie zoals iPad-apps (tab bar of zijbalk). |
| **Refactoring UI (Wathan & Schoger)** | Hiërarchie via grootte, gewicht en kleur — niet alles even hard. Grijstinten met één accentkleur. Ruimte geeft rust. | Past op onze huisstijl: donker, grijzen, spaarzaam goud (`#B08D57`) voor de belangrijkste actie. |
| **WCAG 2.2 AA** (W3C) | Aanraakdoel min. 24×24 px (2.5.8), contrast ≥ 4,5:1, zichtbare focus, geen informatie alleen via kleur. | Bereik-label = tekst én kleur. Focusrand goud. Al harde eis in SPEC. |

## Ontwerpregels die in alle drie de varianten gelden

1. **Maximaal 5 hoofdonderdelen:** Start, Handboek, Registraties, Beheer (alleen beheerders), later Dashboard.
2. **Zoeken staat altijd binnen één tik**, want managers zoeken vooral iets op (G1, G5).
3. **Bereik altijd als tekstlabel** (Algemeen / Heerhugowaard / Heiloo), nooit alleen kleur.
4. **Eén hoofdactie per scherm** in goud; de rest rustig grijs.
5. **Leespagina = leesbaar:** maximaal ~70 tekens per regel, grote letter (18 px), ruime regelafstand.
6. **Knoppen en tegels ≥ 48 px**, ook op de pc (consistent).
7. **Beheerfuncties pas zichtbaar als je ze mag gebruiken** (en altijd ook server-side gecontroleerd).

## Apple-principes in variant A (uitwerking 2026-12-07)

Bron: Apple HIG — [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars), [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars), [SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols), [Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls).

| Apple-richtlijn | Zo toegepast |
|---|---|
| Werkbalk heeft drie zones: leidend (links), midden, volgend (rechts). Links uiterst: *terug* en *zijbalk tonen/verbergen*, daarna de titel. | Werkbalk: [zijbalk-icoon] [‹ terug] Titel van de sectie … rechts de acties en het account. |
| Rechts staan de acties die altijd zichtbaar moeten zijn, met de hoofdactie als tekstknop. | Beheerder: icoon *Versies* en tekstknop **Wijzig** in goud. Managers zien geen knoppen. |
| Terugknop als los symbool, niet als één capsule met tekst. | Alleen een chevron ‹. |
| Zijbalk mag verborgen worden voor meer ruimte, maar staat standaard zichtbaar (vindbaarheid). | Zijbalk standaard open, verbergen/tonen met het zijbalk-icoon. Op iPad straks ook vegen vanaf de linkerrand. |
| Zijbalk voor een diepe structuur; uitklappen met een *disclosure*-pijl. | Secties (Kop 1) met pijl om pagina's (Kop 2) te tonen; "Alle secties" bovenaan; zoeken bovenaan de zijbalk. |
| Symbolen in één consistente lijnstijl; tekst + icoon in lijsten. | Eén set lijniconen (lijndikte 1,75), goud alleen voor iconen en de hoofdactie. |
| Grote titel bovenaan de inhoud. | Paginatitel 34 px vet; werkbalk-titel toont de sectie. |
| Aanraakdoelen ≥ 44 pt. | Alle knoppen en rijen ≥ 44–48 px. |

## De drie varianten

| | **A — Tegels** | **B — Zijbalk** | **C — Taken & zoeken** |
|---|---|---|---|
| Idee | Startscherm met grote tegels, bovenbalk met kruimelpad. Elk onderdeel opent schermvullend. | Vaste zijbalk links (zoals Notities, Instellingen en Bestanden op iPad); inhoud rechts. | Startscherm is "Wat wil je doen?": grote zoekbalk + snelle acties + recent gewijzigd. Navigatie onderaan als tab bar. |
| Sterk in | Eenvoudigst, heel herkenbaar, beste voor wie de app weinig gebruikt. | Snel wisselen tussen onderdelen, je ziet altijd waar je bent. Sterk op pc en iPad liggend. | Snelst voor dagelijks gebruik: 1 tik naar de sluitlijst of een registratie. |
| Minder sterk | Meer heen-en-weer tikken (terug naar start). | Neemt ruimte in op iPad staand (zijbalk klapt dan in). | Iets meer ontwerp- en bouwwerk; "snelle acties" moeten goed gekozen worden. |
| Past bij bron | Fitts, Hick, Krug | Apple HIG (sidebar/split view), Norman (zichtbaarheid) | Few (één oogopslag), Krug (scannen), Apple HIG (tab bar) |

## Webbronnen

- [Apple HIG — Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars) · [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) · [Navigation and search](https://developer.apple.com/design/human-interface-guidelines/navigation-and-search) · [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- [Apple — UI Design Tips (44×44 pt)](https://developer.apple.com/design/tips)
- [Apple — Elevating your iPad app with a tab bar and sidebar](https://developer.apple.com/documentation/uikit/elevating-your-ipad-app-with-a-tab-bar-and-sidebar)
- [W3C — Understanding SC 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)
- [WHO dashboard guide (citeert Stephen Few)](https://extranet.who.int/map/help/en/dashboards/11.1/reference/author-effective-dashboards.htm)
- Boeken: Krug, *Don't Make Me Think, Revisited* (2014) · Norman, *The Design of Everyday Things* (2013) · Few, *Information Dashboard Design* (2013) · Yablonski, *Laws of UX* (2020/2024) · Wathan & Schoger, *Refactoring UI* (2018) · Nielsen, *10 Usability Heuristics* (NN/g)

## Herontwerp startpagina (2026-12-07, goedgekeurd door de eigenaar)

Kritiek op het vorige startscherm: zes even zware tegels (geen rangorde), vier gedimd (oogt kapot), indeling die per rol en schermbreedte verschuift, alleen titels (Taken & checklists en Registraties lijken op elkaar).

| Bron | Kernpunt | Toegepast |
|---|---|---|
| [NN/g – Utility navigation](https://nngroup.com/articles/utility-navigation/) | Hulpfuncties rechtsboven | Tandwiel rechtsboven, links van het account |
| [Microsoft – App settings](https://learn.microsoft.com/en-us/windows/apps/design/app-settings/guidelines-for-app-settings) | Instellingen apart van en na de hoofdnavigatie | Beheer weg uit het raster |
| [NN/g – Icon usability](https://www.nngroup.com/articles/icon-usability/) | Navigatie-iconen met zichtbaar label | Kaart = icoon + titel + één regel uitleg |
| [NN/g – F-pattern](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/) | Eerst linksboven | Handboek linksboven, vaste volgorde |
| [Android – Adaptive navigation](https://developer.android.com/develop/adaptive-apps/guides/build-adaptive-navigation) | Compact: lijst/balk; breder: meer naast elkaar | Telefoon lijst, tablet/desktop raster |
| [NN/g – New windows and tabs](https://www.nngroup.com/articles/new-browser-windows-and-tabs/) | Links die de site verlaten herkenbaar anders | Nostradamus als strook met extern-icoon, geen kaart |

Keuzes: vast 2×2-raster (manager 3 naast elkaar), max. 880–960 px breed; "Binnenkort" als label in plaats van dimmen; tandwiel voor iedereen die iets mag beheren, inhoud per rol; snelkoppelingen als lage strook die meegroeit bij meer links.

## Startpagina variant 3 (2026-12-07, goedgekeurd)

Voorbeelden: [`startpagina-voorstel-2.html`](startpagina-voorstel-2.html) (varianten 1–3).

| Bron | Kernpunt | Toegepast |
|---|---|---|
| [NN/g – Centered logos](https://nngroup.com/articles/centered-logos/) | Logo in het midden maakt teruggaan naar home moeilijker; geen verschil in merkherkenning | Op de startpagina zelf geen bezwaar: logo groot in het midden; andere pagina's ongewijzigd |
| [WebAIM – Text layout](https://webaim.org/techniques/textlayout/) | Centreren alleen voor korte koppen en tekst | Kaarten: titel + één regel uitleg gecentreerd |
| [Material 3 – Buttons](https://m3.material.io/components/buttons/overview), [Apple HIG – Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) | Omrande knop = belangrijke, niet dominante actie | Inklokken zwart met gouden rand; goud blijft spaarzaam |
| [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) / [1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast) | Tekst ≥ 4,5:1, rand ≥ 3:1 | `#B08D57` op `#131313` ≈ 6:1 |
| [NN/g – Proximity](https://www.nngroup.com/articles/gestalt-proximity/) | Nabijheid bepaalt wat bij elkaar hoort | Veel ruimte boven "Wat wil je doen?", weinig eronder: de kop hoort bij de kaarten |
| [Notion Home](https://thomasjfrank.com/learn-notion/notion-home/) | Begroeting op tijdstip als persoonlijke start | "Goedemiddag, [voornaam]" |

## Taken & checklists en Registraties in handboekstijl, plek van de zoekbalk (2026-12-30)

Klikbaar: [`taken-registraties-voorstellen.html`](taken-registraties-voorstellen.html). Status: **eigenaar kiest nog**.

| Bron | Kernpunt | Betekenis voor ons |
|---|---|---|
| [NN/g – Vertical navigation](https://www.nngroup.com/articles/vertical-nav/) | Links kijkt men het meest (ca. 80% van de tijd naar de linkerhelft); goed te scannen en uit te breiden. Kost breedte, vooral op tablet. Niet hetzelfde menu op twee plekken | Linkerkolom past; rechts de lijst niet herhalen |
| [Apple – Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars) | Maximaal twee niveaus in een zijbalk; dieper = extra kolom | Moment → lijst en formulier → vandaag/eerder passen precies |
| [Apple – Split views](https://developer.apple.com/design/human-interface-guidelines/split-views) | Selectie blijft zichtbaar in elke kolom; niet voor smalle schermen | Gouden streep bij de gekozen regel; telefoon toont één kolom |
| [Android – Canonical layouts](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) | Lijst + detail naast elkaar op breed, één tegelijk op smal; terug gaat naar de lijst | Gedrag op telefoon |
| [NN/g – Hamburger menus](https://www.nngroup.com/articles/hamburger-menus/) | Verborgen navigatie wordt veel minder gevonden (179 deelnemers) | Kolom standaard open op computer en tablet |
| [NN/g – Dashboards](https://www.nngroup.com/articles/dashboards-preattentive/) | Operationeel dashboard: in één blik zien wat nu aandacht vraagt; lengte leest beter dan ronde meters; kleur nooit als enige signaal | Vandaag staat voorop; voortgang als balk en getal in plaats van ring |
| [Bach e.a. – Dashboard Design Patterns](https://arxiv.org/abs/2205.00757) | 144 dashboards, 42 patronen; keuze is een afweging tussen schermruimte, interactie en hoeveelheid informatie | Drie voorstellen verschillen precies daarin |
| [GOV.UK – Task list](https://design-system.service.gov.uk/components/task-list/) en [Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/) | Hele regel klikbaar, taken groeperen, zo min mogelijk statussen | Groepen per moment; alleen een status als afvinken aan staat |
| [NN/g – Visibility of system status](https://www.nngroup.com/articles/visibility-system-status/) | Direct laten zien wat er gebeurt | "Automatisch bewaard" blijft |
| [Degani & Wiener – Flight-deck checklists](https://ntrs.nasa.gov/citations/19910017830) (alleen samenvatting gelezen) | Vorm, lengte en werkdruk bepalen of een checklist goed gebruikt wordt | Rustige lijst, weinig tikken |

**De voorstellen**

| | 1. Zoals het handboek | 2. Dagoverzicht | 3. Drie kolommen |
|---|---|---|---|
| Links | Momenten of formulieren, uitklapbaar | Filters: dag, afdeling, formulier | Vestiging en afdeling/formulier; daarnaast de lijsten |
| Rechts | Direct de lijst of het formulier | Tegels, daarna de lijst | Direct de lijst of het formulier |
| Sterk | Eén bediening voor de hele app; snel wisselen | Beste overzicht van de hele dag | Meeste tegelijk zichtbaar; snel door eerdere registraties |
| Zwak | Niet alle momenten tegelijk zichtbaar | Extra tik per lijst; links is geen navigatie | Smal op de iPad, meer onrust, meeste bouwwerk |

**Advies: voorstel 1.** Het voldoet het best aan de wens "zoals het handboek", past op de iPad en heeft de minste nieuwe onderdelen nodig.

**Reactie eigenaar (2026-12-30):** voorstel 2 valt af; voorkeur voor voorstel 1 met de meest linkse balk van voorstel 3. Uitgewerkt in twee combinaties: **A** (balk van 3 als eigen kolom, daarnaast de uitklapbare momenten van 1) en **B** (beide onder elkaar in één linkerkolom). Advies: B, want op iPad staand past de extra kolom van A niet en verdwijnt juist de balk; B is op elk scherm hetzelfde en deelt de indeling met het handboek.

**Tweede reactie (2026-12-30):** toch voorstel 1, maar de momenten (Opening t/m Sluiting) zijn niet duidelijk. Oorzaak: een afdeling heeft 1 tot 5 lijsten, dus onder een moment zit vaak één lijst of geen, terwijl de naam (Openlijst, Sluitlijst) het moment al zegt. Nieuw idee: geen momenten; de **afdeling is de sectie** en de **lijst is de pagina**, in de volgorde van de dag. De datum staat bij de titel van de lijst. **Akkoord eigenaar**, met de lijsten in **blokken**: Openen, Voorbereiden, Sluiten (niet klikbaar, alleen vanaf vier lijsten; gekozen boven losse kopjes en lijntjes). De datum onder de titel beviel niet; drie alternatieven staan in het ontwerp.

**Zoekbalk: advies is bovenaan de linkerkolom van het handboek laten**, met drie verbeteringen: tekst "Zoek in het handboek" in plaats van "Zoeken", vast bovenin zodat hij niet wegscrolt, en een link terug naar de pagina waar je was. Onderbouwing: rechtsboven verwacht men zoeken het eerst, maar links werkt bijna even goed ([NN/g](https://www.nngroup.com/articles/search-visible-and-simple/), oud onderzoek uit 2001). Een zoekbalk in de vaste bovenbalk wekt de verwachting dat hij de hele app doorzoekt; het bereik moet juist duidelijk zijn ([NN/g – Scoped search](https://www.nngroup.com/articles/scoped-search/), [Apple – Searching](https://developer.apple.com/design/human-interface-guidelines/searching)). Zoekt hij later in alles, dan hoort hij in de bovenbalk.

**Kanttekening:** over één sectie tegelijk open in een navigatiemenu is geen direct onderzoek gevonden. Bij uitklapbare *inhoud* raadt [NN/g](https://www.nngroup.com/articles/accordions-on-desktop/) het af, omdat je dan niet kunt vergelijken; in een navigatie speelt dat minder.
