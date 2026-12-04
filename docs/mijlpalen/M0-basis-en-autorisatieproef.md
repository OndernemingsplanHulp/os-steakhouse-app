# M0 — Basis en autorisatieproef

**Doel:** een klein, werkend project waarin de gekozen autorisatiearchitectuur **aantoonbaar** werkt, vóór er functionaliteit op wordt gebouwd.
**Lees eerst:** `CLAUDE.md`, SPEC §0.1, §4.3, §6.1, §8, §9.4–9.9.
**Vereist vooraf:** Node.js LTS, pnpm, Docker Desktop, Git. Git-repository in een account/organisatie van Os (SPEC §9.9) — vraag de eigenaar welke.

---

## Gebruikersstroom

1. Een beheerder (testaccount) logt in met wachtwoord + TOTP.
2. Hij ziet een eenvoudige lijst "proefitems" van HHW en HEI en kan er één aanmaken met een bijlage.
3. Een manager van HHW logt in en ziet alleen de HHW-items en kan alleen HHW-bijlagen downloaden.

De proeftabel en -schermen zijn tijdelijk; ze worden in M1 vervangen door het handboek. Het **patroon** (wrapper, policies, tests) blijft.

## Wat er moet staan

**Projectbasis**
- Next.js (App Router), TypeScript strict, ESLint + Prettier, pnpm, Tailwind + shadcn/ui (alleen donker thema, kleuren SPEC §9.7), logo in de basislayout.
- ESLint-regel die imports tussen `src/modules/*` onderling verbiedt (SPEC §9.3).
- Docker Compose met PostgreSQL 16+ en een e-mail-testserver; twee databaserollen: een beheerrol voor migraties en een app-rol **zonder** `SUPERUSER` en `BYPASSRLS`.
- `.env.example` zonder echte waarden; `.env*` in `.gitignore`.
- Vitest (integratietests tegen een echte testdatabase) en Playwright met drie projecten: desktop (Chromium), tablet 1024×768 (Chromium), iPad (WebKit).
- CI (GitHub Actions): lint, typecheck, tests, e2e.
- Beveiligingsheaders (HSTS, nosniff, frame-deny, referrer-policy, basis-CSP).
- `README.md` (lokaal starten), `docs/LOGBOEK.md`, `docs/BEHEER.md` (koppen, wordt gaandeweg gevuld). `docs/BESLUITEN.md` bestaat al: alleen aanvullen.

**Inloggen (alleen beheerder/manager in M0)**
- Better Auth met gebruikersnaam + wachtwoord (min. 12 tekens, controle tegen veelgebruikte wachtwoorden) en TOTP. Database-sessies. Gebruik zoveel mogelijk de ingebouwde mogelijkheden (rate limiting, sessiebeheer).
- **Validatie van Better Auth** (resultaat als korte notitie in `BESLUITEN.md`): gebruikersnaam-login, TOTP, blokkering na herhaalde fouten, sessie-timeouts en -intrekking, uitnodiging/reset per e-mail, samenwerking met de RLS-wrapper. Kan iets niet zonder omweg: **stop en meld**.

**Autorisatie (SPEC §9.8 — twee lagen)**
- Centrale rechtencontrole in code (bijv. `vereisRecht(gebruiker, recht, vestigingId)`), deny by default.
- Database-wrapper die per verzoek een transactie opent en `set_config('app.gebruiker_id', …, true)` zet. Queries op gebruikersdata gaan alleen via deze wrapper.
- RLS op de proeftabel en de bijbehorende bestandsmetadata: `ENABLE` + `FORCE`; zichtbaar alleen voor rol op die vestiging of beheerder; dicht falen zonder gebruikerscontext.
- Bestanden: download alleen via een eigen route ná rechtencontrole; geen publieke bucket. Lokale opslag voor dev/test achter een interface die later S3-compatibel kan.

## Indicatief (mag anders, met onderbouwing)

Mappenstructuur uit `CLAUDE.md`, namen van helpers, UUID's als sleutels, `timestamptz` in UTC.

## Verplichte tests (de proef zelf)

Voor beheerder, manager HHW en manager HEI, **op vier niveaus**:
- [ ] **UI:** manager HHW ziet geen HEI-items.
- [ ] **API:** directe aanroep van de server action/route voor een HEI-item door manager HHW → geweigerd (403), ook met gemanipuleerd `vestiging_id`.
- [ ] **Database:** query via de wrapper als manager HHW geeft 0 HEI-rijen; query zonder gebruikerscontext geeft 0 rijen; app-rol heeft geen `BYPASSRLS`/`SUPERUSER`.
- [ ] **Bestand:** download van een HEI-bijlage door manager HHW → 403, ook met geraden id/URL.
- [ ] Inloggen zonder TOTP buiten de zaak lukt niet; foute pogingen worden geblokkeerd; foutmelding is generiek.
- [ ] ESLint blokkeert een import van `modules/a` naar `modules/b` (tijdelijke overtreding, daarna weghalen).
- [ ] Rooktest in alle drie Playwright-projecten.

## Acceptatie

- [ ] Alle tests hierboven groen in CI.
- [ ] Notitie in `BESLUITEN.md`: Better Auth-validatie en autorisatieproef (wat werkte, wat bijgesteld is).
- [ ] Is het patroon onnodig complex of onbetrouwbaar gebleken? Dan **vóór M1** een voorstel aan de eigenaar.
- [ ] Repository staat onder Os; geen geheimen in Git.
- [ ] `docs/LOGBOEK.md` bijgewerkt.
