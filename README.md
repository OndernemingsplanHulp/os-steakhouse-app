# OS Steakhouse platform

Interne webapplicatie (PWA) voor OS Steakhouse: handboek, registraties en beheer.
Specificatie: [`docs/SPEC.md`](docs/SPEC.md) · werkwijze: [`CLAUDE.md`](CLAUDE.md) · beheer: [`docs/BEHEER.md`](docs/BEHEER.md).

## Vereisten

- Node.js 24 of nieuwer en pnpm (`corepack enable` of `winget install pnpm.pnpm`)
- PostgreSQL 16 of nieuwer, lokaal op poort 5432. Kies één van beide:
  - **Native** (zo is het nu ingericht op Windows): `winget install PostgreSQL.PostgreSQL.17`
  - **Docker**: `docker compose up -d` (zie `docker-compose.yml`)
- Optioneel: Mailpit als e-mail-testserver (`winget install axllent.mailpit`, web-UI op http://localhost:8025). Nodig vanaf M1.

## Eerste keer starten

1. `pnpm install`
2. Maak `.env.local` met één regel: `PG_SUPERUSER_WACHTWOORD=<wachtwoord van de postgres-gebruiker>` (bij Docker: `postgres`).
3. `pnpm db:init` maakt de databaserollen (`os_beheer`, `os_app`), de databases `os_dev` en `os_test` en vult `.env.local` aan met verbindingen en geheimen.
4. `pnpm db:migrate` voert de migraties uit (inclusief RLS).
5. `pnpm db:seed` maakt nepdata: vestigingen HHW en HEI, plus de testgebruikers `Test Beheerder`, `Test Manager HHW` en `Test Manager HEI`. Het testwachtwoord staat in `tests/helpers/testdata.ts`.
6. `pnpm dev` en open http://localhost:3000. Bij de eerste keer inloggen stel je tweestapsverificatie in met een authenticator-app.

`.env.local` bevat geheimen en staat niet in Git. Zie `.env.example` voor alle sleutels.

## Commando's

| Commando | Doel |
|---|---|
| `pnpm dev` | Ontwikkelserver (poort 3000) |
| `pnpm db:init` | Rollen en databases aanmaken (eenmalig; veilig om te herhalen) |
| `pnpm db:generate` | Migratie genereren uit het schema |
| `pnpm db:migrate` / `pnpm db:migrate:test` | Migraties uitvoeren (ontwikkel- of testdatabase) |
| `pnpm db:seed` | Nepdata (alleen op een lokale database); `-- --opnieuw` leegt eerst |
| `pnpm lint` / `pnpm typecheck` | ESLint / TypeScript |
| `pnpm test` | Vitest: unit- en integratietests tegen de testdatabase |
| `pnpm test:e2e` | Playwright: desktop, tablet (1024×768) en iPad (WebKit) |

Voor `pnpm test:e2e` moet eenmalig `pnpm exec playwright install chromium webkit` gedraaid zijn. De e2e-tests starten zelf een server op poort 3100 met de testdatabase; laat `pnpm dev` daarbij niet tegelijk draaien.

## Structuur

```
src/app/       routes en schermen
src/kern/      gedeelde basis: auth, rechten, db (wrapper), opslag, ui
src/modules/   functionele modules (importeren elkaar nooit, alleen kern)
drizzle/       migraties, incl. RLS-policies
tests/         integratie/, e2e/, helpers/
scripts/       db-init, migrate, seed
docs/          SPEC, BESLUITEN, mijlpalen, LOGBOEK, BEHEER
```
