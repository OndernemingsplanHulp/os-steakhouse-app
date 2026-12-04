# Besluitenregister — OS Steakhouse platform

Eén regel per besluit. Nieuwste onderaan. Details staan in `docs/SPEC.md`.

| Datum | Besluit | Reden / toelichting |
|---|---|---|
| 2026-12-04 | Drie rollen: beheerder (eigenaren), vestigingsmanager, medewerker; rechten per vestiging | Groei naar meer vestigingen zonder codewijziging |
| 2026-12-04 | Algemene informatie alleen bewerkbaar door beheerders | Eigenaren bewaken centrale inhoud |
| 2026-12-04 | Handboekinhoud (ook vestigingspagina's) alleen bewerkbaar door beheerders; managers alleen lezen | Eis uit intern projectvoorstel |
| 2026-12-04 | Manager beheert medewerkers van de eigen vestiging; beheerders beheren iedereen | Snel personeel toevoegen/blokkeren op de vestiging |
| 2026-12-04 | Inlog "variant B": iedereen gebruikersnaam + wachtwoord; gekoppeld zaakapparaat telt als tweede factor; managers/beheerders buiten de zaak met TOTP | Uniforme, snelle inlog én AVG art. 32 — **deels herzien 2026-12-04, zie onder** |
| 2026-12-04 | Medewerkers: naam ("Voornaam Achternaam") intypen + pincode = zelfde code als inklokken; alleen op zaakapparaten | Eén code onthouden, snel inloggen — **heroverwegen (SPEC §13.18–13.19)** |
| 2026-12-04 | Inkloksysteem is Nostradamus; geen integratie, alleen snelkoppeling-tegel | Eenvoud; geen koppeling nodig |
| 2026-12-04 | Medewerker kan registraties alleen invullen en versturen, niet terugkijken; alleen manager/beheerder corrigeert | Eenvoud en controle |
| 2026-12-04 | Managers raadplegen registraties per formulier instelbaar | Eis uit intern projectvoorstel |
| 2026-12-04 | Kassatelling in v1 als simpel formulier; uitgebreide telling later | Eerst basis live |
| 2026-12-04 | Architectuur: modulaire monoliet, één PostgreSQL-database met RLS, PWA | Klein team, één rechtensysteem, AVG eenvoudiger |
| 2026-12-04 | Stack: TypeScript, Next.js, Drizzle, Zod, Better Auth, Tailwind/shadcn, Vitest/Playwright | Goed ondersteund door Claude Code; bewezen authenticatie |
| 2026-12-04 | Hosting-onafhankelijk bouwen; keuze vóór online test (Scaleway / Vercel+Supabase / bestaande partij) | Eerst bestaande hosting navragen, kosten vergelijken |
| 2026-12-04 | Eerste oplevering = fase 0–4 (t/m livegang); dashboard en AI-assistent zijn vervolguitbreidingen | Eis uit intern projectvoorstel; sneller waarde |
| 2026-12-04 | AI-assistent maakt alleen concepten; beheerder publiceert; app werkt volledig zonder AI | Veiligheid en onafhankelijkheid |
| 2026-12-04 | Rekensystematiek, workflow en rechten alleen via geteste code, niet via beheeromgeving/AI | Eis uit intern projectvoorstel |
| 2026-12-04 | Huisstijl: donker, minimalistisch, officieel OS-logo | Keuze eigenaar |
| 2026-12-04 | **SPEC 2.0 na onafhankelijke review** — onderstaande besluiten | Eenvoudiger, eerst valideren, eerder iets werkends zien |
| 2026-12-04 | Werken in mijlpalen (M0–M5) met kleine, complete gebruikersstromen i.p.v. strikte fases 0–7; `docs/fases/` vervangen door `docs/mijlpalen/` | Vroeg beoordelen zonder in te leveren op beveiliging |
| 2026-12-04 | Eisen krijgen een status: harde eis, vastgesteld, technische voorkeur, indicatief, aanname (SPEC §0.1); afwijken van voorkeuren mag met onderbouwing | Ruimte voor betere oplossingen zonder stille koerswijzigingen |
| 2026-12-04 | Gekoppeld zaakapparaat = "vertrouwd apparaat", **geen** tweede factor; extra limiet per apparaat tegen raden van pincodes | NIST SP 800-63B-4 / OWASP: cookie is geen authenticator |
| 2026-12-04 | Medewerker-accounts en pincode-login zijn een **aanname**; eerst alleen beheerders en managers (M0–M3). Os kiest later uit: persoonlijke pincode, vestigingstablet-modus of geen medewerker-accounts (M4) | Grootste bron van complexiteit; proces nog niet bevestigd |
| 2026-12-04 | Autorisatie: volledige rechtencontrole in code op één plek; RLS smal (vestigingsafscherming, handboek alleen beheerder, append-only). Eerst een autorisatieproef in M0 | Veilig én testbaar/onderhoudbaar |
| 2026-12-04 | Import van bestaand handboek (Word/Excel) toegevoegd, met expliciete `Bereik:`-markering, controlelijst en import als concept | Inhoud niet overtypen; nooit gokken naar vestiging |
| 2026-12-04 | Registraties: twee vaste formulieren in code met beperkte instellingen voor eigenaren; generieke formulierbouwer naar later | Proportioneel voor twee formulieren |
| 2026-12-04 | Kassatelling pas bouwen na bevestiging proces door Os (vragenlijst SPEC §10.2, prototype Vince) | Geen verzonnen rekenregels |
| 2026-12-04 | Gebruikerstests G1–G10 en selectie ISO/IEC 25010 + WCAG 2.2 AA toegevoegd (SPEC §12.2) | Werkt technisch én in de praktijk |
| 2026-12-04 | Technisch onderhoud, hersteldoelen en Git-repo onder Os vastleggen (repo vanaf dag 1, rest vóór livegang) | Overdraagbaarheid aantoonbaar |
| 2026-12-04 | Dashboard en AI-assistent alleen als doel + spelregels; geen model/SDK vastgelegd | Techniek kiezen bij start uitbreiding |
| 2026-12-04 | **M0 — afwijking:** lokaal PostgreSQL 17 native (Windows-service) + Mailpit i.p.v. Docker Desktop; `docker-compose.yml` blijft als alternatief; CI gebruikt een PostgreSQL-service | Docker vereiste het uitgeschakelde Windows-onderdeel "Virtual Machine Platform"; native is eenvoudiger en dezelfde database als productie |
| 2026-12-04 | **M0 — afwijking datamodel:** rollen als enum en rechten per rol in code (`src/kern/rechten`), géén tabellen `rol`/`recht`/`rol_recht` | Rechten zijn alleen via code + tests wijzigbaar (harde eis); tabellen voegen niets toe en kunnen uit de pas lopen |
| 2026-12-04 | **M0 — Better Auth-validatie:** gebruikersnaam-login (genormaliseerd, accenten weg), TOTP (geheim versleuteld), database-sessies van 30 min, direct intrekken, ingebouwde IP-limiet en TOTP-accountblokkade werken zonder omweg en zijn getest. Wachtwoordreset per e-mail en sessie-intrekking per gebruiker zijn ingebouwd (gebruik in M1). Samenwerking met RLS: auth-tabellen vallen buiten RLS; alle overige data via `withGebruiker` | Eis M0 |
| 2026-12-04 | M0 — Better Auth-schema met de hand geschreven (Nederlandse tabelnamen via `modelName`); de oude `@better-auth/cli` is verouderd | Geen werkende generator; schema volgt `@better-auth/core` |
| 2026-12-04 | M0 — **Bekende beperkingen Better Auth:** (1) geen blokkade per account na foute wachtwoorden, alleen 10 pogingen/15 min per IP; zonder juiste TOTP-code geeft een wachtwoord geen toegang, en na 5 foute codes is het account 15 min geblokkeerd. Accountblokkade voor wachtwoorden wordt in M1 heroverwogen. (2) Een TOTP-code is binnen het venster van 30 s opnieuw bruikbaar | Ingebouwd gedrag; geen eigen auth-logica in M0 |
| 2026-12-04 | M0 — QR-code en herstelcodes worden éénmalig getoond bij het instellen van tweestaps, alleen aan de accounthouder zelf; nergens gelogd of opgeslagen | Noodzakelijk om TOTP in te stellen; enige uitzondering op "geheimen nooit tonen" |
| 2026-12-04 | M0 — Bestaat niet en geen recht geven dezelfde 403 (bijlagen) | Ids zijn niet te raden of af te tasten |
| 2026-12-04 | M0 — `gebruiker_rol` heeft RLS `ENABLE` zonder `FORCE`; de SQL-hulpfuncties (`SECURITY DEFINER`, vaste `search_path`) lezen deze tabel als eigenaar. De app-rol valt wel onder de policies (getest) | Voorkomt recursie in policies |
| 2026-12-04 | M0 — Nieuwe dependencies: `pg` (PostgreSQL-driver), `qrcode` (QR bij instellen TOTP), `server-only` (servercode nooit in de browser), `tsx` (scripts), `prettier`, shadcn/ui-onderdelen (`@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react`, `tw-animate-css`, `shadcn`) | Standaard en klein; geen alternatief binnen de stack |
| 2026-12-04 | **M0 — autorisatieproef geslaagd** op UI-, API-, database- en bestandsniveau, voor beheerder, manager HHW en manager HEI. Bijgesteld: FORCE RLS geldt ook voor de eigenaarrol, dus seed/installatie zetten alleen de eerste beheerdersrol met de beheerrol en de rest via de app-rol met beheerderscontext. Het patroon is niet onnodig complex gebleken | Eis M0 |
| 2026-12-04 | M0 — **Open (vóór M1):** controle tegen veelgebruikte/gelekte wachtwoorden (SPEC §6.4). In M0 zet alleen de seed wachtwoorden; gebruikers kiezen pas in M1 zelf een wachtwoord | Keuze voorleggen aan eigenaar |
| 2026-12-04 | **Testfase (op verzoek eigenaar project):** knoppen op het inlogscherm om zonder wachtwoord en TOTP in te loggen als Test Beheerder / Test Manager HHW / Test Manager HEI. Alleen buiten een productieversie; sessies gemarkeerd met `sessie.test_inlog` | Sneller testen in de testfase. **Weghalen vóór livegang (M5)**: `src/kern/auth/testinlog*.ts`, `src/app/inloggen/testinlog.tsx`, kolom `test_inlog`, `tests/e2e/testinlog.spec.ts` |
| 2026-12-04 | Startscherm toont meteen alle tegels (Handboek, Registraties, Dashboard, Beheer, Nostradamus); onderdelen die nog niet gebouwd zijn staan er als "Binnenkort" (niet klikbaar). Dashboard en Beheer alleen voor beheerders. Nostradamus wordt klikbaar zodra de URL bekend is (§13.17). Proefscherm tijdelijk naar `/proef` | Keuze eigenaar project: eindbeeld nu al beoordelen |
| 2026-12-04 | **Open (geparkeerd tijdens testfase, op verzoek):** wachtwoordcontrole tegen gelekte wachtwoorden, blijvende blokkade 'na herhaling', maximale sessieduur (8–12 u), SameSite=Strict, uitnodigen/reset per e-mail (SMTP-dependency). Eerst werkend handboek en betere layout | Voortgang zichtbaar maken; beslissen vóór online test (M5) |
