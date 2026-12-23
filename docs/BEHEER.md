# Beheer — OS Steakhouse platform

Praktische informatie voor beheer en overdracht. Wordt per mijlpaal aangevuld; secties met *(M5)* worden bij de livegang ingevuld.

## Accounts en eigendom

- **Git-repository:** tot de oplevering privé onder een GitHub-organisatie van BPC; bij M5 overdragen aan een organisatie van Os (SPEC §9.9, besluit 2026-12-07).
- **Hosting, database, opslag, e-mail:** *(M5)*. Accounts staan op naam van Os.
- **Contactpersonen:** *nog in te vullen* (eigenaren als beheerder van de app; technisch contactpersoon).

## Omgevingen

| Omgeving | Waar | Database |
|---|---|---|
| Lokaal | `pnpm dev`, poort 3000 | `os_dev` |
| Test (automatisch) | Vitest en Playwright (poort 3100) | `os_test` |
| CI | GitHub Actions, wegwerp-PostgreSQL | `os_dev` / `os_test` |
| Online test / productie | *(M5)* | *(M5)* |

## Database

- **`os_beheer`**: eigenaar van het schema; draait migraties. Alleen voor migraties, seed en installatie.
- **`os_app`**: waarmee de app draait. Géén `SUPERUSER`, géén `BYPASSRLS`, alleen lezen/schrijven op tabellen. Dit wordt getest.
- Alle queries op gebruikersdata lopen via `withGebruiker` (`src/kern/db/withGebruiker.ts`), dat `app.gebruiker_id` per transactie zet. RLS-policies staan in `drizzle/0001_rls_en_hulpfuncties.sql`.
- Let op: tabellen met `FORCE ROW LEVEL SECURITY` gelden ook voor `os_beheer`. Gegevens in die tabellen zetten gaat daarom via de app-rol met de context van een beheerder (zie `scripts/seed-basis.ts`).
- Nieuwe migratie: schema aanpassen in `src/kern/db/schema/`, dan `pnpm db:generate`, controleren, en `pnpm db:migrate`. RLS-policies schrijf je als eigen migratie (`pnpm db:generate --custom`).

## Geheimen en instellingen

Alleen via omgevingsvariabelen (lokaal: `.env.local`, nooit in Git). Overzicht in `.env.example`.

| Sleutel | Doel |
|---|---|
| `DATABASE_URL_APP` / `DATABASE_URL_BEHEER` | Verbinding app-rol / beheerrol |
| `BETTER_AUTH_SECRET` | Ondertekening van sessies en versleuteling van TOTP-geheimen. **Niet wijzigen** zonder plan: alle TOTP-instellingen worden dan onbruikbaar. |
| `BETTER_AUTH_URL` | Publieke basis-URL van de app; staat ook in de persoonlijke links |
| `TWEESTAPS_VERPLICHT` | `ja` = tweestapsverificatie verplicht voor iedereen; leeg = uit |
| `AUTH_IP_HEADER` | Alleen zetten achter een vertrouwde proxy (bijv. `x-forwarded-for`); anders delen alle bezoekers één inloglimiet. In te vullen bij de hostingkeuze *(M5)*. |
| `OPSLAG_MAP` | Lokale bestandsopslag (dev/test). Online: S3-compatibele opslag *(M5)*. |
| `SMTP_HOST` / `SMTP_PORT` | E-mail (lokaal Mailpit) |

## Inloggen en beveiliging

- Inloggen met naam + wachtwoord (min. 8 tekens; voor de hand liggende wachtwoorden zoals Welkom2026 worden geweigerd). **Tweestapsverificatie is voorlopig niet verplicht** (vraag aan Robert, SPEC §13.30); aanzetten voor iedereen: `TWEESTAPS_VERPLICHT=ja`.
- Op een computer: uitgelogd na 30 minuten niets doen en bij het sluiten van de browser. Op een iPad of telefoon: 8 uur ingelogd. De app herkent dat zelf aan het aanraakscherm; een gedeelde computer met alleen een aanraakscherm telt dus als iPad.
- Blokkade: na 5 foute wachtwoorden binnen een kwartier is die naam 15 minuten dicht (beheerder kan opheffen); daarnaast 10 inlogpogingen per 15 minuten per IP-adres. Na 5 foute TOTP-codes 15 minuten dicht.

## Gebruikers (Beheer)

- Alleen beheerder: `Beheer → Gebruikers`. **Nieuwe gebruiker** → naam, e-mail, rol, vestiging → persoonlijke link kopiëren en zelf doorsturen (er gaat geen e-mail uit). De link werkt één keer, 7 dagen.
- Wachtwoord vergeten: open de gebruiker → **Nieuwe link maken**. Nieuwe telefoon bij tweestapsverificatie: **Tweestapsverificatie resetten**.
- Vertrek: **Account uitzetten** (meteen uitgelogd, historie blijft). Je eigen rol of account kan alleen een andere beheerder wijzigen; er blijft altijd een actieve beheerder.
- Wijzigingen aan accounts staan in de tabel `logboek` (nog geen scherm; in- en uitloggen wordt nog niet vastgelegd).

## Handboek importeren uit Word

- Beheerder: `Handboek → importicoon rechtsboven → Handboek importeren`. Kies het .docx-bestand (max. 50 MB); de app toont eerst wat er verandert en doet pas iets na "Importeren".
- Word-koppen: Kop 1 = hoofdstuk, Kop 2 = pagina, Kop 3 en lager = tussenkop. Een vestigingsnaam in de kop (zoals hij in de app heet) maakt dat deel alleen voor die vestiging.
- Alles komt als concept binnen. Daarna "Publiceer de import" (lege en intussen in de app gewijzigde pagina's gaan niet mee).
- Nieuwe Word-versie: gewoon opnieuw uploaden. Bestaande pagina's krijgen een nieuwe conceptversie; niets wordt verwijderd. Pagina's die niet meer in Word staan, worden gemeld; archiveer ze zelf als ze weg mogen.
- Afbeeldingen: png, jpg, webp of gif tot 10 MB. Grotere eerst verkleinen in Word.
- Het echte brondocument hoort niet in Git (map `bronnen/` staat in `.gitignore`).

## Registraties

- Standaardformulieren (FOH-logboek en kastelling per vestiging) installeren: `pnpm registraties:installeren`. Veilig om opnieuw te draaien; bestaande formulieren blijven ongewijzigd. De seed doet dit lokaal automatisch.
- Lijsten van Taken & checklists importeren (eenmalig per vestiging): `pnpm taken:importeren bronnen/taken-heiloo.json` en `pnpm taken:importeren bronnen/taken-heerhugowaard.json` (gemaakt met `bronnen/maak_taken_heerhugowaard.py`; de periodieke klusjeslijst en de telefonische aannamelijst zitten er bewust niet in). Het bestand bevat echte bedrijfsinhoud en staat **niet in Git** (map `bronnen/`); het is gemaakt uit de bronbijlage van het Word-document met `bronnen/maak_taken_heiloo.py` (python-docx-uitvoer). De app controleert het bestand (Zod). Veilig om opnieuw te draaien: lijsten met dezelfde naam bij die vestiging blijven ongemoeid. Daarna beheren managers en beheerders de lijsten in de app (Beheer → Taken & checklists). De seed zet lokaal nep-lijsten klaar.
- Formulieren aanpassen: `Registraties → vestiging → Beheer`. Beheerder: alle formulieren; vestigingsmanager: die van de eigen vestiging. Publiceren maakt een nieuwe versie; eerdere registraties blijven ongewijzigd.
- Velden met een slotje horen bij de berekening van de kastelling en zijn alleen via code aan te passen.
- Een afgeronde registratie is niet te wijzigen of te verwijderen; alleen corrigeren met reden.

## Zichtbaarheid en afvinken (Beheer)

- `Startscherm → Beheer`: per onderdeel (Handboek, Taken & checklists, Registraties) een overzicht met per regel een **oogje** (Zichtbaar/Verborgen) en bij werklijsten de schakelaar **Afvinken**. Geldt meteen; "Ongedaan maken" staat kort onderin. Met **Selecteren** meerdere tegelijk verbergen of tonen.
- Verborgen = verborgen voor managers (later ook medewerkers): niet in lijsten, zoeken, zijbalk, directe links of printen. De beheerder ziet het gedimd met het label "Verborgen". Een verborgen hoofdstuk verbergt al zijn pagina's. Niets wordt verwijderd.
- Beheerder: alles. Manager: alleen onderdelen van de eigen vestiging (ook als de beheerder ze verborg); geen algemene onderdelen en geen hoofdstukken.
- Afvinken uit (startstand van elke lijst): de lijst is een werkdocument zonder vinkjes, voortgang of Afronden; invulvelden (bestellen, voorraad) blijven en worden per dag bewaard.

## Beheer: overzicht

- Alles staat onder `Beheer` (rechtsboven): Handboek, Taken & checklists, Registraties, Startscherm (beheerder). Bovenaan staat wat aandacht nodig heeft (zichtbare lijsten zonder normen, ontbrekende inkloklinks); concepten staan als telling bij Handboek.
- Weghalen = **verbergen** (oogje) of **uitzetten**; archiveren bestaat niet meer. Handboek beheer heeft zoeken, een filter Concepten en alles openklappen. Werklijsten: Selecteren (verbergen, afvinken aan/uit) en Volgorde.

## Startscherm (Beheer)

- Alleen beheerder: `Beheer → Startscherm`. Per tegel (Inklokken, Handboek, Taken & checklists, Registraties) per rol een oogje: verborgen = tegel weg én onderdeel dicht voor die rol. De beheerder ziet altijd alles.
- Inklokken: vul per vestiging de Nostradamus-link in (begint met `https://`) en kies Bewaren. Leeg = knop "binnenkort". Iedereen ziet de link van de eigen vestiging.

## Deploy *(M5)*

## Back-up en herstel *(M5)*

## Export *(M5)*

## Onderhoud

- Na elke wijziging: `pnpm lint && pnpm typecheck && pnpm test`; per mijlpaal ook `pnpm test:e2e`.
- Afhankelijkheden bijwerken: *(werkwijze vastleggen in M5)*.
