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
