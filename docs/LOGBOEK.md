# Ontwikkellogboek

Eén regel per afgeronde taak. Nieuwste onderaan.

| Datum | Mijlpaal | Wat |
|---|---|---|
| 2026-12-04 | — | Bouwpakket herzien naar SPEC 2.0 met mijlpalen M0–M5 |
| 2026-12-04 | M0 | Projectbasis: Next.js, TypeScript strict, Tailwind + shadcn/ui (donker), ESLint-modulegrens, Prettier |
| 2026-12-04 | M0 | Lokale PostgreSQL 17 + Mailpit; databaserollen `os_beheer`/`os_app` en databases via `pnpm db:init` |
| 2026-12-04 | M0 | Schema (Better Auth-tabellen, vestiging, gebruiker_rol, proeftabellen) en RLS-migratie met hulpfuncties |
| 2026-12-04 | M0 | Inloggen met naam + wachtwoord + TOTP, tweestaps instellen, rechtenlaag, proefmodule met bijlagen |
| 2026-12-04 | M0 | Seed met nepdata; integratietests voor rechten, RLS, opslag, sessies en modulegrens |
| 2026-12-04 | M0 | Playwright-tests voor inloggen, blokkade en autorisatie (UI/API/bestand) op desktop, tablet en iPad |
| 2026-12-04 | M0 | CI-workflow (GitHub Actions), README, BEHEER en besluiten M0 |
| 2026-12-04 | M0 | Tijdelijke testinlogknoppen op het inlogscherm (testfase) |
| 2026-12-04 | M1 | Startscherm met tegels per rol (nog niet gebouwde onderdelen als "Binnenkort"); proefscherm naar /proef (later verwijderd) |
| 2026-12-04 | M1 | Handboek: datamodel met RLS, append-only versies, publicatielog en service met rechtencontrole |
| 2026-12-04 | M1 | Handboek-schermen: hoofdstukken, pagina's, editor (tabellen, afbeeldingen), publiceren, versies terugzetten |
| 2026-12-04 | M1 | Proefmodule verwijderd; tests (integratie + e2e desktop/tablet/iPad) op het handboek; eigen 404-pagina |
| 2026-12-07 | M1 | Rechtenwijziging handboek (manager: eigen vestigingspagina's) vastgelegd als to-do; UX-onderzoek en drie ontwerpvarianten in `docs/ontwerp/` |
| 2026-12-07 | M1 | Ontwerp A uitgewerkt als klikbaar voorbeeld (`docs/ontwerp/ontwerp-a.html`); huisstijlkleuren naar het zwart van het logo |
| 2026-12-07 | M1 | Ontwerp A gebouwd: logo-zwart, tegels, werkbalk (Apple HIG), accountmenu, handboek-zijbalk (in-/uitklapbaar, overlay op iPad staand, vegen), zoeken met rechtencontrole + tests |
| 2026-12-07 | M1 | Responsive voor telefoon: kleinere marges/koppen, werkbalktitel verborgen naast acties, compacte opslaanbalk in editor, 404 met werkbalk; e2e-project "telefoon" (iPhone, WebKit) + zijbalktest |
| 2026-12-07 | M1 | Desktop: inhoud gecentreerd (max. 1280 px, leespagina 768 px) en tegels vullen samen de volle breedte |
| 2026-12-07 | M1 | Skill ui-ux-pro-max beoordeeld en geïnstalleerd in `.claude/skills/` (alleen als nakijklijst), afspraak in CLAUDE.md |
| 2026-12-07 | M1 | Startscherm: tegels horizontaal en verticaal in het midden van het scherm (gecompenseerd voor de werkbalk) + e2e-test |
| 2026-12-07 | M1 | Taken & checklists als derde hoofdonderdeel vastgelegd (SPEC §10.5, M3-stroom D, besluiten); tegel gedimd op het startscherm |
| 2026-12-07 | M2 | Handboekimport uit Word: vestiging uit de kop, voorbeeld met signaleringen en keuzes, herimport werkt bij (nieuw/gewijzigd/verplaatst/conflict/twijfel/verdwenen), één transactie, "Publiceer de import"; tests (unit, integratie, e2e desktop/tablet/iPad). Proefimport echt handboek lokaal: 10 hoofdstukken, 97 pagina's |
| 2026-12-07 | M2 | Zijbalk versleepbaar (breder/smaller, onthouden, toetsenbord), volledige naam bij aanwijzen, importknop ook in een sectie; e2e desktop/tablet/iPad; telefoontest niet meer afhankelijk van hoofdstukvolgorde |
| 2026-12-07 | M3 | Registraties: FOH-logboek en kastelling (HEI/HHW) met concept/afronden/correctie, vestigingskeuze, berekeningen in code, formulieren aanpassen door beheerder en manager (eigen vestiging), RLS, verwijzingen vanuit het handboek; tests (unit, integratie, e2e desktop/tablet/iPad) |
| 2026-12-07 | M3 | Startscherm: gedimde tegel Financieel dashboard (beheerders) + e2e; klikbare HTML-demo voor de opdrachtgever (map `demo/`, niet in Git) |
| 2026-12-07 | M3 | Startpagina herzien na UX-onderzoek: kaarten met uitleg, tandwiel naar nieuwe beheerpagina per rol, Nostradamus als snelkoppelingsstrook; tests (unit, e2e desktop/tablet/iPad/telefoon) |
| 2026-12-07 | M3 | Startpagina variant 3: logo, begroeting op tijdstip, Inklokken-knop (nog niet klikbaar tot het Nostradamus-adres er is), "Wat wil je doen?", 2×2 gecentreerd; unit-test begroeting, e2e desktop/tablet/iPad/telefoon |
| 2026-12-09 | — | Werkwijze aangepast: controle naar gewicht van de wijziging (CLAUDE.md, besluiten) |
| 2026-12-09 | M3 | Taken & checklists: herzien Heiloo-document gecontroleerd tegen de bronbijlage, ontwerpvoorstel v2 (incl. printen), SPEC §10.5, besluiten en M3-stroom D bijgewerkt |
| 2026-12-09 | M3 | Taken & checklists: dagkaart = uitvoeringsdag (geen verschuiving), melding "Dagkaart leeg" in ontwerp en SPEC |
| 2026-12-09 | M3 | Taken & checklists: UX-toets en ontwerpvoorstel v3 (automatisch bewaren, afrondpaneel, compacter overzicht, bestelsamenvatting, beheer-paneel) |
| 2026-12-09 | M3 | Taken & checklists gebouwd (ontwerp v3): overzicht per dag met FOH/Keuken, invullen met automatisch bewaren per regel, afrondpaneel, correctie, printweergave, weeklijst-editor in beheer, import Heiloo (buiten Git); unit-, integratie- (mag wel/mag niet, RLS) en e2e-tests |
| 2026-12-09 | M3 | Taken: nummering op elke lijst, vakjes rechts, weekbalk + kalender voor datumkeuze |
| 2026-12-09 | M3 | Taken-overzicht: groep "Voor morgen" (uithalen, bestellen) vóór Sluiting; sluitlijsten onderaan |
| 2026-12-09 | M3 | Taken: Heerhugowaard omgezet uit de bronbijlage (10 lijsten, 0 verschillen met bron en importdeel), lokaal geïmporteerd; klusjeslijst (periodiek) nog niet |
| 2026-12-14 | M1 | Handboek: vestigingsmanager maakt, wijzigt, publiceert, archiveert en herstelt pagina's van de eigen vestiging (rechten, service, RLS-migratie 0013, schermen); hoofdstukken, paginavolgorde en import alleen beheerder; tests mag wel/mag niet (code, RLS, API, e2e alle apparaten) |
| 2026-12-14 | M3 | Besluiten afvinken aan/uit en zichtbaarheid (SPEC §13.28, BESLUITEN, CLAUDE.md); klikbaar ontwerp nieuw Beheer (`docs/ontwerp/beheer-voorstel.html`) |
| 2026-12-14 | M3 | Afvinken aan/uit per lijst (startstand uit, werkdocument met invulvelden) en verbergen van lijsten, hoofdstukken, pagina's en formulieren (migratie 0014, services, schermen); nieuw Beheer (start, taken, handboek, registraties) met oogje, schakelaar, selecteren en ongedaan maken; tests mag wel/mag niet (code, SQL, e2e) |
| 2026-12-14 | M3 | Beheer → Startscherm: tegels per rol verbergen (onderdeel ook dicht via layouts, acties en API), Nostradamus-link per vestiging voor Inklokken (migratie 0015 met RLS); tests mag wel/mag niet (code, SQL, e2e) |
| 2026-12-14 | M3 | Beheer verbeterd: archiveren weg (verbergen/uitzetten), alles onder /beheer, aandachtspunten, zoeken/concepten in handboek, afvinken in bulk en volgorde van lijsten, ongedaan maken en link testen bij Startscherm; e2e-controle op to-do (`docs/TODO.md`) |
| 2026-12-14 | M1 | Handboekimport: pagina's buiten Word blijven onder hun vorige buur en hoofdstukken worden doorgenummerd (test); volgorde na import van 14-12 lokaal rechtgezet, 46 pagina's zonder placeholder gepubliceerd, 17 oude pagina's verborgen |
| 2026-12-14 | M1 | Verwijzingen naar Taken & checklists (lijst of takenoverzicht), knop Verwijderen voor beheerder (pagina, hoofdstuk, selectie), import stelt voor vervangen algemene pagina's weg te halen; 14 vervangen pagina's lokaal opgeruimd; tests |
| 2026-12-14 | M1 | Verwijderen en terugzetten van handboekpagina's alleen door beheerder (code + databasetrigger), verwijderde pagina's onzichtbaar voor anderen; tests |
| 2026-12-14 | M1 | Sectienummering in het handboek (1, 3.1, 3.1.1 per vestiging; Leeswijzer zonder nummer), testhoofdstuk verwijderd; tests |
| 2026-12-23 | M3 | E2e desktop nagelopen: twee verouderde tests hersteld, importscherm en startscherm groen; Beheer op de telefoon nagekeken, te brede werkbalk bij Handboek hersteld |
| 2026-12-23 | M1 | Gluten- en lactoseprotocol van Os ingevoegd op handboekpagina Allergenen (concept, lokaal) |
| 2026-12-23 | M1 | Verkeerde paragraafnummers in 12 handboekpagina's hersteld, met paginatitel erachter (6 gepubliceerd, 6 concept; lokaal) |
| 2026-12-23 | M1 | 12 handboekpagina's met alleen een link verwijderd (links staan op de uitlegpagina's; terug te zetten), nummers en verwijzingen bijgewerkt en gecontroleerd (lokaal) |
| 2026-12-23 | M3 | Taken & checklists: groepen in lijsten; bestellijsten keuken Heiloo samengevoegd tot één lijst zoals op papier (scherm, print, beheer); alle 7 dagen gelijk aan het Word-bestand |
| 2026-12-23 | M3 | Dagkaart keuken Heiloo (2 bladen) en Heerhugowaard (1 blad) op scherm, print en in beheer; 908 regels over 7 dagen gelijk aan Word; handboeklink "Dagkaarten keuken" opent de kaart |
| 2026-12-23 | M3 | Dagkaart Heiloo gesplitst in keuken en bestellen; opnieuw gelijk aan Word |
| 2026-12-23 | M3 | Dagkaart hernoemd naar "Dagkaart MEP en taken"; overzicht toont de onderdelen van een dagkaart |
| 2026-12-23 | M3 | Twee sluitlijsten keuken Heiloo samengevoegd tot "Sluitlijst keuken"; 23 regels gelijk aan Word |
| 2026-12-23 | M1 | Handboekverwijzingen volgen de vestiging van de lezer; 15 algemene pagina's aangepast (7 gepubliceerd, 8 blijven concept) |
| 2026-12-23 | M3 | Schermen nagelopen op iPad (liggend/staand), iPad mini en desktop: weeklijst-editor past op staande iPad, hoofdstuktitels niet meer afgekapt, grotere aanraakvlakken; Taken ook in de tablet- en iPad-tests; knop Beheer overal gelijk |
| 2026-12-23 | M3 | Beheer: aandachtspunten openen op het juiste filter, archief apart, dubbel label Verborgen weg, import publiceren toont en slaat onzekere pagina's over, nieuwe lijst staat op de gekozen vestiging |
| 2026-12-23 | M1 | Verwijderde hoofdstukken staan niet meer in het handboek van de beheerder, alleen onder Verwijderd bij Hoofdstukken beheren |
| 2026-12-23 | M5 | App op het beginscherm te zetten (manifest, icoon met de stierenschedel uit het logo, volledig scherm) en een Nederlandse foutpagina met "Probeer opnieuw" en foutcode |
| 2026-12-23 | M1 | Beheer → Gebruikers: accounts aanmaken met eenmalige link, wijzigen, uitzetten, wachtwoord opnieuw kiezen; blokkade per naam, sessieduur per apparaat, wachtwoord min. 8 tekens, accountlogboek; tweestapsverificatie voorlopig uit |
| 2026-12-23 | M5 | Klaargemaakt voor Scalingo: foto's in de database, uitrolstap met rechtencontrole, script om gegevens over te zetten met eerste beheerder, lichtere start; geoefend op een wegwerpdatabase |
| 2026-12-30 | M1 | Wachtwoord kiezen: regels vooraf bij het veld en per fout een eigen melding met wat je moet aanpassen |
| 2026-12-30 | Ontwerp | Feedback na doorloop vastgelegd; onderzoek, drie klikbare voorstellen voor Taken en Registraties en voorstel voor vaste stijlregels |
| 2026-12-30 | M1 | Handboek: bovenbalk toont sectie en pagina ("sectie – pagina") |
| 2026-12-30 | M1 | Vaste bovenbalk en stijlregels op elk scherm; handboek lezen en beheren gescheiden, Leeswijzer als start, zoekknop, passende iconen |
| 2026-12-30 | M3 | Taken en Registraties met linkerkolom; knop "Nieuwe registratie"; waarschuwing bij weggaan met niet-opgeslagen werk |
| 2026-12-30 | M3 | FOH-logboek: namen onder het veld, tijden bij meer bestuurders, voertuigen in Beheer toevoegen, aanpassen en verwijderen |
| 2026-12-30 | M1 | Volgorde van de tegels op het startscherm per vestiging (migratie 0020), met slepen |
| 2026-12-30 | M3 | Uitleg bij taken en registratiegeschiedenis inklapbaar, één zoekbalk voor de hele app |
| 2026-12-30 | M1 | Bovenbalk groter, zijbalk-knop boven de linkerkolom, korte inleiding per handboeksectie, laatste afwijkingen van de stijlregels weg |
| 2026-12-30 | M1 | Hele app gelijkgetrokken na een controle op 30 verschillen: gedeelde knoppen, velden, meldingen en vragen, vaste woordenlijst, één pijltje voor uitklappen (audit in docs/ontwerp) |
| 2026-12-30 | M1 | Beheer: vestigingen en hoofdstukken uitklapbaar, zoeken en filter op één regel, volgorde overal slepen, gebruikers per vestiging en rol, tegels slepen met Bewaren en Herstel |
| 2026-12-30 | M3 | Registratie bewaart zichzelf automatisch, met samenvoegen bij gelijktijdig invullen; afronden via een paneel onderin |
| 2026-12-30 | M1 | Handboek: nieuw hoofdstuk 1 "Over Os Steakhouse" (lokaal), pagina's "Het concept" en "Kennismaken met het management" verplaatst |
| 2026-12-30 | M1 | Stijlboek toegepast in de hele app (kleuren, DM Sans, rode laatste stap, logo) en vastgelegd als basis in docs/ontwerp/STIJLBOEK.md |
| 2026-12-30 | M1 | Beheer herkenbaar aan een eigen gouden bovenbalk, met "Beheer sluiten" terug naar dezelfde plek |
| 2026-12-30 | M3 | Brede dagbalk bij takenlijsten en registraties |
| 2026-12-30 | M1 | Handboek: vier verwijzingen naar hoofdstuknummers verbeterd (lokaal) |
