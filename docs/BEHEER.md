# Beheer — OS Steakhouse platform

Praktische informatie voor beheer en overdracht. Wordt per mijlpaal aangevuld; secties met *(M5)* worden bij de livegang ingevuld.

## Accounts en eigendom

- **Git-repository:** tot de oplevering privé onder een GitHub-organisatie van BPC; bij M5 overdragen aan een organisatie van Os (SPEC §9.9, besluit 2026-12-07).
- **Hosting en database:** Scalingo (Frankrijk), op naam van Os. Foto's staan in de database; een aparte opslag- of e-maildienst is niet nodig.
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
| `GEHEUGEN_MB` | Alleen online: geheugen voor de app zelf. Leeg = 160 (container S); bij container M: `400` |
| `SMTP_HOST` / `SMTP_PORT` | E-mail (lokaal Mailpit) |

## Inloggen en beveiliging

- Inloggen met naam + wachtwoord (min. 8 tekens; voor de hand liggende wachtwoorden zoals Welkom2026 worden geweigerd). **Tweestapsverificatie is voorlopig niet verplicht** (vraag aan Robert, SPEC §13.30); aanzetten voor iedereen: `TWEESTAPS_VERPLICHT=ja`.
- Op een computer: uitgelogd na 30 minuten niets doen en bij het sluiten van de browser. Op een iPad of telefoon: 8 uur ingelogd. De app herkent dat zelf aan het aanraakscherm; een gedeelde computer met alleen een aanraakscherm telt dus als iPad.
- Blokkade: na 5 foute wachtwoorden binnen een kwartier is die naam 15 minuten dicht (beheerder kan opheffen); daarnaast 10 inlogpogingen per 15 minuten per IP-adres. Na 5 foute TOTP-codes 15 minuten dicht.

## Gebruikers (Beheer)

- Alleen beheerder: `Beheer → Gebruikers`, ingedeeld in Beheerders en daarna per vestiging Managers en Medewerkers. **Nieuwe gebruiker** → naam, e-mail, rol, vestiging → persoonlijke link kopiëren en zelf doorsturen (er gaat geen e-mail uit). De link werkt één keer, 7 dagen.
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
- Weghalen = **verbergen** (oogje) of **uitzetten**; archiveren bestaat niet meer. Elke lijst heeft bovenaan zoeken en een filter (Verborgen, Verwijderd, Concepten). Hoofdstukken en vestigingen klap je uit, één tegelijk. Onder de drie puntjes van een regel: Wijzigen, Volgorde wijzigen (slepen of pijltjes, geldt meteen, met Ongedaan maken), Meerdere selecteren en Verwijderen. Publiceren vraagt altijd eerst om bevestiging.

## Startscherm (Beheer)

- Alleen beheerder: `Beheer → Startscherm`. Tegels per vestiging (en voor beheerders) op hun plek slepen, daarna **Bewaren**; **Herstel** zet de bewaarde volgorde terug. Per tegel (Inklokken, Handboek, Taken & checklists, Registraties) per rol een schakelaar: uit = tegel weg én onderdeel dicht voor die rol. De beheerder ziet altijd alles.
- Inklokken: vul per vestiging de Nostradamus-link in (begint met `https://`) en kies Bewaren. Leeg = knop "binnenkort". Iedereen ziet de link van de eigen vestiging.

## Online zetten bij Scalingo

Voorbereid en lokaal geoefend op 2026-12-23; nog niet bij Scalingo zelf uitgevoerd. Prijs (excl. btw, 2026-12-23): app S € 7,20 of M € 14,40, database € 7,20 per maand. S is krap (gemeten piek ± 230–245 MB van 256 MB); voor dagelijks gebruik M.

**1. Account (Os zelf).** Account aanmaken op scalingo.com, betaalgegevens en btw-nummer invullen, technisch beheerder uitnodigen als medewerker (collaborator).

**2. App en database.** Nieuwe app in regio `osc-fr1` (Frankrijk). Add-on **PostgreSQL**, plan Starter 512M; kies versie 17 of nieuwer als dat kan. Zet bij de database **Force TLS** aan.

**3. Databasegebruiker voor de app.** Database → Settings → Database users → *Add a database user*: naam precies `os_app`, **Write** aan. Bewaar het wachtwoord. Doe dit vóór de eerste uitrol.

**4. Instellingen (Environment).**

| Sleutel | Waarde |
|---|---|
| `DATABASE_URL_APP` | Kopie van `SCALINGO_POSTGRESQL_URL`, met gebruiker `os_app` en diens wachtwoord |
| `BETTER_AUTH_SECRET` | Nieuw geheim van minstens 32 tekens (niet het lokale) |
| `BETTER_AUTH_URL` | Het adres van de app, `https://…`, zonder schuine streep aan het eind |
| `AUTH_IP_HEADER` | `x-real-ip` (Scalingo overschrijft deze header zelf) |
| `GEHEUGEN_MB` | Leeg bij container S, `400` bij M |

De app gebruikt nooit `SCALINGO_POSTGRESQL_URL` (de eigenaar); alleen de uitrolstap doet dat.

**5. Uitrollen.** Koppel de GitHub-repository (Deploy → GitHub, branch `main`) en start de uitrol. Na het bouwen draait `scripts/online.mjs`: migraties plus controle dat `os_app` niet te veel mag. Klopt er iets niet, dan stopt de uitrol (*hook-error*) met een uitleg en blijft de oude versie draaien. De melding "os_app mag tabellen aanmaken" is een waarschuwing, geen fout.

**6. Gegevens overzetten (één keer, vanaf de computer met de lokale app).** Installeer de Scalingo-CLI en open de tunnel: `scalingo --app <naam> db-tunnel SCALINGO_POSTGRESQL_URL` (blijft open staan, poort 10000). Maak `.env.online` (komt nooit in Git):

```
ONLINE_DATABASE_URL=postgres://<eigenaar>:<wachtwoord>@127.0.0.1:10000/<database>?sslmode=no-verify
ONLINE_DATABASE_URL_APP=postgres://os_app:<wachtwoord>@127.0.0.1:10000/<database>?sslmode=no-verify
ONLINE_URL=https://<adres van de app>
```

Draai `pnpm online:vullen`. Vraagt naam en e-mail van de eerste beheerder en geeft een persoonlijke link. Mee gaan: handboek (alle versies en foto's), lijsten, formulieren en instellingen. Niet mee: wachtwoorden, rollen, registraties en ingevulde lijsten. De lokale (test)accounts staan online uit, alleen voor "gewijzigd door". Het script weigert een database die al gegevens bevat. Verwijder daarna `.env.online`.

**7. Nalopen.** Link openen, wachtwoord kiezen, inloggen; foto in het handboek; lijst openen en printen op de iPad; tweede beheerder en een manager aanmaken; als manager controleren dat de andere vestiging niet te zien is.

**Vanaf dan is online de echte versie.** Wijzigingen in de lokale app gaan niet meer vanzelf mee.

**Nieuwe versie:** wijziging naar `main`, daarna uitrollen (handmatig of automatisch).

**Eigen adres:** in Scalingo bij Domains toevoegen en bij de domeinbeheerder een CNAME zetten; daarna `BETTER_AUTH_URL` aanpassen en opnieuw starten.

## Back-up en herstel

- Scalingo maakt dagelijks een back-up van de database (Starter: laatste 10 bewaard). Omdat ook de foto's in de database staan, zit alles erin.
- *Nog te doen na het online zetten:* één keer een herstel oefenen (SPEC §9.5).

## Export *(M5)*

## Onderhoud

- Na elke wijziging: `pnpm lint && pnpm typecheck && pnpm test`; per mijlpaal ook `pnpm test:e2e`.
- Afhankelijkheden bijwerken: *(werkwijze vastleggen in M5)*.
