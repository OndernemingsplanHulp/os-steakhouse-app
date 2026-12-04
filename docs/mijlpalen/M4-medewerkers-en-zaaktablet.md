# M4 — Medewerkers en zaaktablet (alleen na besluit van Os)

**Doel:** medewerkers kunnen op de zaaktablet het handboek lezen en/of registraties invullen, op de manier die Os kiest.
**Lees eerst:** SPEC §3 (status medewerker), §6 volledig (vooral §6.1.1 risicoafweging), §8, §13.18–13.19.
**Vereist:** M1 geaccepteerd **en** een besluit van Os, vastgelegd in `BESLUITEN.md`:
1. Welke variant uit SPEC §6.1.1: (a) persoonlijke pincode, (b) vestigingstablet-modus, (c) geen medewerker-accounts.
2. Bij (a): mag de pincode gelijk zijn aan de Nostradamus-inklokcode?
3. Het geaccepteerde restrisico (tekst voor `BESLUITEN.md`).

**Zonder dit besluit: deze mijlpaal niet starten.** Bij variant (c) vervalt M4 grotendeels; alleen de apparaatkoppeling is dan eventueel nog nuttig.

---

## Gedeeld voor variant (a) en (b): apparaatkoppeling

- Manager (eigen vestiging) of beheerder koppelt een apparaat: lang willekeurig token in een `HttpOnly`, `Secure`, `SameSite=Strict`-cookie; in de database alleen de hash.
- Overzicht per vestiging (naam, gekoppeld op, laatst gezien), ontkoppelen trekt token en sessies direct in.
- Op een gekoppeld apparaat: inactiviteit-timeout 5 minuten, altijd zichtbare uitlogknop.
- Het apparaat heet in de app en documentatie **"vertrouwd zaakapparaat"**, niet "tweede factor".

## Variant (a): persoonlijke pincode

- Gebruikersnaam "Voornaam Achternaam" (genormaliseerd: hoofdletters, spaties en accenten maken niet uit; uniek; bij dubbele naam stelt het systeem een variant voor).
- Pincode alleen bruikbaar op een gekoppeld apparaat van de eigen vestiging; hashing via Better Auth; veelvoorkomende codes geweigerd.
- Activatie: manager bevestigt op het apparaat of geeft een eenmalige 6-cijferige startcode (24 uur geldig, alleen hash opgeslagen); medewerker kiest de pincode twee keer. Uitlegtekst volgens het besluit over de inklokcode.
- Blokkering per account (5 fout → 15 min; 10 → blijvend tot opheffing door manager) **én** limiet per apparaat/IP (SPEC §6.4).
- Medewerker kan registraties invullen en versturen, niet terugkijken.
- Zo weinig mogelijk eigen code rond Better Auth; elke eigen hook heeft tests.

## Variant (b): vestigingstablet-modus

- Een gekoppelde tablet toont zonder persoonlijke login het **gepubliceerde** handboek van die vestiging (algemeen + eigen vestiging), alleen lezen.
- Geen toegang tot beheer, registraties-overzicht of andere vestigingen.
- Registraties invullen vraagt een persoonlijke login (manager, of medewerker volgens het besluit).
- RLS en rechtencontrole kennen een aparte "apparaat"-context met alleen leesrecht op het eigen handboekbereik.

## Verplichte tests (afhankelijk van variant)

- [ ] Zonder gekoppeld apparaat: geen pincode-login en geen tablet-modus.
- [ ] Apparaat van HHW toont/accepteert niets van HEI — UI, API, RLS, bestanden.
- [ ] Ontkoppeld apparaat → sessies en tablet-modus direct ongeldig.
- [ ] (a) Blokkering per account en limiet per apparaat (één code bij veel namen); activatie zonder bevestiging onmogelijk; startcode eenmalig en 24 uur geldig; pincode nergens gelogd of zichtbaar.
- [ ] (b) Tablet-modus kan niets schrijven en ziet geen concepten.
- [ ] E2E tablet + iPad: koppelen → inloggen/tablet-modus → automatisch uitloggen na inactiviteit (versneld).

## Acceptatie

- [ ] Inloggen of openen op de zaaktablet voelt snel (≤ 3 handelingen na naam typen bij (a)).
- [ ] Restrisico vastgelegd in `BESLUITEN.md`; SPEC §6 en §13 bijgewerkt naar het besluit.
- [ ] Alle tests groen; `docs/LOGBOEK.md` bijgewerkt.
