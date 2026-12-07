# CLAUDE.md — OS Steakhouse platform

Interne webapplicatie (PWA) voor OS Steakhouse (vestigingen Heerhugowaard `HHW`, Heiloo `HEI`, later meer).
Eerste oplevering: **Inloggen/rechten**, **Handboek** (incl. import bestaand handboek), **Registraties**, **Beheeromgeving**. Vervolg: **Financieel dashboard**, **AI-beheerassistent**.
De app moet volledig werken en beheerbaar zijn **zonder** AI of Claude Code.

**Centrale vraag bij elke keuze:** levert dit aantoonbaar een eenvoudigere, betrouwbaardere en beter onderhoudbare applicatie op die past bij de dagelijkse bedrijfsvoering van Os? Zo niet: kies het eenvoudiger alternatief.

## Belangrijkste documenten

- `docs/SPEC.md` — **de specificatie (het WAT).** Bron van waarheid. Lees eerst **§0.1 (status van eisen)**.
- `docs/mijlpalen/M*.md` — **per mijlpaal**: doel, gebruikersstroom, randvoorwaarden, verplichte tests, acceptatie. Geen voorgeschreven takenlijst: maak die zelf.
- `docs/BESLUITEN.md` — besluitenregister. Voeg een regel toe bij elk nieuw besluit of elke onderbouwde afwijking (datum, besluit, reden).
- `docs/LOGBOEK.md` — compact ontwikkellogboek: **één regel per afgeronde taak** (datum, mijlpaal, wat).
- `docs/BEHEER.md` — accounts, omgevingen, deploy, back-up/herstel, export, onderhoud; bijhouden zodra iets relevant verandert.
- `assets/os-steakhouse-logo.png` — officieel logo (wit op donker).

## Werkwijze

1. **Werk per mijlpaal** in kleine, complete gebruikersstromen die de eigenaar kan zien. M0 → M1 eerst; M2/M3 daarna; M4 **alleen na besluit van de eigenaar**; M5 als laatste. Begin een mijlpaal pas als de vorige is geaccepteerd.
2. **Lees eerst** het mijlpaalbestand en de genoemde SPEC-secties. Maak een korte takenlijst en werk die af. Bouw infrastructuur pas wanneer een stroom die nodig heeft.
3. **Bij twijfel of ontbrekende info: stop en vraag.** Vul open punten (SPEC §13) en *aannames* **nooit** zelf in. Bedenk geen functies die niet gevraagd zijn. Werk nooit met verzonnen bedrijfsinhoud (rekenregels, procedures) — vraag erom.
4. **Tests horen bij de taak.** Een taak is pas af als de tests erbij geschreven zijn en slagen. Voor rechten: altijd "mag wel" én "mag niet", op UI-, API-, database- en bestandsniveau waar relevant.
5. **Na elke taak:** `pnpm lint && pnpm typecheck && pnpm test` groen.
6. **Na elke mijlpaal:** acceptatielijst nalopen, `pnpm test:e2e` draaien, per punt ✅ / ❌ rapporteren, en de gebruikersstroom laten zien aan de eigenaar.
7. **Kleine commits** per afgeronde taak, Nederlandstalige commitberichten (bijv. `M1: versie herstellen in handboek`).

## Harde eisen, voorkeuren en ruimte

- **Harde eisen** (nooit afwijken): de beveiligingsregels hieronder, SPEC §3, §4, §7, §8, §9.9.
- **Technische voorkeuren** (volgen; afwijken alleen met onderbouwing, eerst voorleggen, dan in `BESLUITEN.md`): de stack hieronder en de autorisatie-aanpak in SPEC §9.8. **Nieuwe dependency: eerst melden met reden.**
- **Indicatief** (vrij te verbeteren, afwijking noteren in `BESLUITEN.md`): mappenstructuur, functienamen, datamodellen en veldnamen in SPEC.

## Stack (technische voorkeur, zie SPEC §9.8)

TypeScript (strict) · Next.js App Router · PostgreSQL 16+ · Drizzle ORM + drizzle-kit · Zod · **Better Auth** (username + two-factor, DB-sessies; zo weinig mogelijk eigen auth-logica) · Tailwind + shadcn/ui (donker) · Tiptap · Vitest + Playwright (Chromium desktop/tablet + WebKit/iPad) · Docker Compose · pnpm.
**Hosting-onafhankelijk** bouwen: alleen standaard Postgres, S3-compatibele opslag en SMTP. Hostingkeuze valt in M5. AI- en dashboardtechniek worden pas gekozen bij die uitbreidingen.
**Raadpleeg bij twijfel de actuele documentatie** (Better Auth, Drizzle, Next.js) in plaats van te gokken.

## Commando's (streefbeeld; aanmaken zodra nodig)

| Commando | Doel |
|---|---|
| `pnpm dev` | Lokale ontwikkelserver |
| `pnpm db:up` / `pnpm db:down` | Docker Compose (Postgres + e-mail-testserver) |
| `pnpm db:generate` / `pnpm db:migrate` | Migratie genereren / uitvoeren (met beheerrol) |
| `pnpm db:seed` | Seed voor lokaal/test (nep-data) |
| `pnpm setup:install` | Eenmalige installatie live (interactief) |
| `pnpm lint` / `pnpm typecheck` | ESLint / `tsc --noEmit` |
| `pnpm test` / `pnpm test:e2e` | Vitest (incl. integratie tegen echte Postgres) / Playwright |
| `pnpm job:opschonen` | Bewaartermijn-opschoontaak |

## Mappenstructuur (indicatief)

```
src/
  app/            Next.js routes: (auth)/ en (app)/{handboek,registraties,beheer}
  kern/           GEDEELDE BASIS — auth, rechten, db (wrapper), logboek, opslag, bewaartermijnen, ui
  modules/        handboek/, registraties/ (later financieel/, ai-assistent/)
drizzle/          migraties (incl. RLS-policies)
tests/            integratie/ en e2e/
scripts/          setup:install, seed, jobs
docs/             SPEC, BESLUITEN, mijlpalen, LOGBOEK, BEHEER
```

**Modulegrenzen (harde eis):** `modules/X` importeert nooit uit `modules/Y`, alleen uit `kern/`. Uitzondering later: financieel leest registraties via één publieke functie van registraties. Afdwingen met een ESLint-regel.

## Naamgeving en taal

- **UI-teksten:** Nederlands, informeel-zakelijk ("je").
- **Domeintermen** in code en database Nederlands, zoals in SPEC (`vestiging`, `gebruiker`, `registratie`, …). Technische namen mogen Engels. Database `snake_case`, TypeScript `camelCase`/`PascalCase`.

## Beveiligingsregels (harde eisen — nooit overtreden)

- **Autorisatie in twee lagen (SPEC §9.8):** elke actie controleert rechten server-side via één centrale functie; RLS is het smalle vangnet (vestigingsafscherming, handboek-schrijfrecht, append-only). De UI verbergen is nooit genoeg.
- **Elke databasequery** op gebruikersdata loopt via de wrapper die per transactie `set_config('app.gebruiker_id', …, true)` zet. Uitzonderingen alleen: migraties, seeds en de auth-laag.
- De app-databaserol heeft **geen** `SUPERUSER` en **geen** `BYPASSRLS`. Vestigingstabellen: `ENABLE` + `FORCE ROW LEVEL SECURITY`.
- Gebruikers zien **nooit** gegevens of bestanden van een vestiging waarvoor ze niet bevoegd zijn. Bestanden alleen downloaden na rechtencontrole.
- **Handboekinhoud wijzigen:** een beheerder alles (algemeen + elke vestiging); een vestigingsmanager **alleen vestigingspagina's van de eigen vestiging** (besloten 2026-12-07, nog te bouwen, details SPEC §13.22). Algemene pagina's en andere vestigingen nooit — ook niet via directe API-aanroepen of SQL (test dit).
- Registraties en versies zijn onveranderbaar; correctie = nieuwe versie met reden.
- **Nooit** wachtwoorden, pincodes, tokens, TOTP-secrets of -codes loggen, tonen of in foutmeldingen zetten. Generieke inlogfoutmeldingen.
- Wachtwoorden/pincodes alleen via Better Auth; eigen tokens alleen als hash in de database. Geen eigen cryptografie.
- Een gekoppeld zaakapparaat is een "vertrouwd apparaat", **geen** tweede factor — noem het nooit 2FA.
- Rekensystematiek, workflow en rechten zijn **niet** instelbaar via de beheeromgeving of AI; alleen via code + tests.
- Geheimen alleen via omgevingsvariabelen (nooit in Git); `.env.example` zonder echte waarden.
- Alle server actions/route handlers valideren invoer met Zod.
- Geen persoonsgegevens naar AI-diensten (SPEC §11.2).
- Geen echte namen/e-mailadressen in code, seeds of tests. Testdata duidelijk nep (`Test Manager HHW`).
- **Geen accounts aanmaken, betaalde diensten afnemen of DNS wijzigen** zonder expliciete opdracht van de eigenaar.

## Huisstijl (zie SPEC §9.7)

Donker, minimalistisch, rustig. Achtergrond `#131313` (zwart van het logo), kaarten `#1C1C1C`, randen `#2A2A2A`, tekst `#F5F5F5` / `#A3A3A3`, accent spaarzaam `#B08D57`. Tablet-first: knoppen/velden ≥ 48 px. WCAG 2.2 AA (contrast, zichtbare focus, labels). Alleen donker thema. Gekozen ontwerp: **variant A** (`docs/ontwerp/ontwerp-a.html`).

**Skill `ui-ux-pro-max`** (`.claude/skills/ui-ux-pro-max`, extern, MIT, versie `10228aa`): **alleen als nakijklijst** voor UX, toegankelijkheid, aanraken, formulieren, navigatie en schermformaten (`references/quick-reference.md`, `--domain`/`--stack nextjs`). **Nooit** kleuren, lettertypes, stijlen of een ontwerpsysteem overnemen; sla zijn stap "Generate Design System" en `--persist` over. Huisstijl, ontwerp A en SPEC gaan altijd voor. `references/pro-rules.md` geldt voor native apps, niet voor deze web-app.

## Definitie van "klaar" (per taak)

- [ ] Doet wat SPEC en het mijlpaalbestand vragen — niet meer
- [ ] Tests groen, incl. "mag niet"-tests waar rechten een rol spelen
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` groen
- [ ] Werkt op desktop, tablet (1024×768) en iPad (WebKit) als er UI is
- [ ] Regel in `docs/LOGBOEK.md` (en `BESLUITEN.md` bij een besluit of afwijking)
