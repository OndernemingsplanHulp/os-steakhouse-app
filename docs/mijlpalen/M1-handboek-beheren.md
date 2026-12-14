# M1 — Handboek beheren (eerste complete gebruikersstroom)

**Doel:** de eigenaren beheren het handboek zelfstandig; managers lezen alleen wat voor hen gepubliceerd is. Daaromheen de kern die deze stroom nodig heeft: managerlogin, gebruikers- en vestigingsbeheer, logboek en startscherm.
**Lees eerst:** SPEC §3, §4, §6 (beheerder/manager), §7.2, §9.8, §10.1, §10.4.
**Vereist:** M0 geaccepteerd.

---

## Gebruikersstroom (moet end-to-end werken op pc en iPad)

1. Een eigenaar logt in.
2. Hij opent een handboekpagina.
3. Hij wijzigt de inhoud (tekst, tabel, afbeelding).
4. De wijziging wordt opgeslagen als nieuwe versie (concept) en daarna gepubliceerd, met de bevestiging "Is deze tekst goedgekeurd door Os?".
5. Een vestigingsmanager ziet uitsluitend de gepubliceerde, voor hem toegestane informatie (algemeen + eigen vestiging), herkenbaar gelabeld.
6. De eigenaar herstelt een eerdere versie (= nieuwe versie met oude inhoud; geschiedenis blijft intact).

## Functioneel

**Handboek** (SPEC §10.1)
- Hoofdstukken als tegels (vaste, door de beheerder ingestelde volgorde), pagina's per hoofdstuk, kruimelpad, vorige/volgende.
- Pagina's met bereik Algemeen of een vestiging; label altijd zichtbaar.
- Editor met koppen, lijsten, vet/cursief, links, tabellen, afbeeldingen. Donkere, goed leesbare weergave op iPad.
- Concept/gepubliceerd, versiegeschiedenis, herstellen, archiveren (niet verwijderen).
- Hoofdstukken beheren (aanmaken, hernoemen, volgorde, icoon, archiveren als leeg).
- **Gebouwd 2026-12-14 (besloten 2026-12-07/14, SPEC §13.22):** vestigingsmanager maakt, wijzigt, publiceert, archiveert en herstelt vestigingspagina's van de eigen vestiging; hoofdstukken, paginavolgorde en import alleen beheerder. Oorspronkelijke to-do: vestigingsmanager mag vestigingspagina's van de **eigen** vestiging bewerken; nooit algemene pagina's of andere vestigingen. Aanpassen in rechten (`src/kern/rechten`), handboekservice, RLS-policy en tests (mag wel: eigen vestiging; mag niet: algemeen, andere vestiging, hoofdstukken — UI, API en SQL). Eerst SPEC §13.22 (publiceren, aanmaken, terugzetten) laten beantwoorden.
- **Alleen beheerders schrijven** — in code én RLS (SPEC §9.8). Versies append-only.

**Kern die deze stroom nodig heeft**
- Managers: uitnodiging per e-mail, wachtwoord, TOTP buiten de zaak (SPEC §6).
- Gebruikersbeheer: beheerder maakt managers/beheerders aan, wijst vestiging toe, deactiveert, reset 2FA; laatste beheerder is beschermd; delegatieplafond (SPEC §4.3).
- Vestigingenbeheer: toevoegen/wijzigen/archiveren zonder codewijziging.
- Logboek (SPEC §7.2): schrijven zonder geheimen, inzien met filters; niet wijzigbaar.
- Startscherm met tegels (Handboek, Registraties, Beheer) en snelkoppelingen; snelkoppeling **Nostradamus** met URL uit de installatie (alleen `https://`, nieuw tabblad, `rel="noopener noreferrer"`).
- Installatiecommando: organisatie, vestigingen HHW/HEI, 2 beheerders (uitnodiging), Nostradamus-URL. Seed voor lokaal/test met duidelijk nep-namen.
- Bewaartermijn-opschoontaak voor logs en sessies (termijnen in één configuratiebestand).
- AVG: export van alle gegevens van één gebruiker.

## Randvoorwaarden

- Medewerkers, pincodes en apparaatkoppeling worden **niet** gebouwd (M4, na besluit). Het rechtenmodel laat de rol `medewerker` wel toe.
- Datamodel volgens SPEC §5/§10.1 is indicatief; koppel aan de tabellen van Better Auth zonder dubbele gebruikers- of sessietabellen.

## Verplichte tests

- [ ] Manager kan **geen enkele** handboekactie uitvoeren (hoofdstuk, pagina, versie, bijlage, publiceren, herstellen) — via UI, directe server action/route, en via SQL met de wrapper (RLS).
- [ ] Manager HHW ziet algemene en HHW-pagina's, geen HEI en geen concepten; ook niet via zoeken of directe URL.
- [ ] Bewerken maakt een nieuwe versie; `UPDATE`/`DELETE` op versies faalt voor de app-rol; herstellen maakt een nieuwe versie.
- [ ] Delegatieplafond, laatste-beheerder-bescherming, logboek zonder geheimen en niet wijzigbaar.
- [ ] Snelkoppeling met `http://` of `javascript:` geweigerd.
- [ ] E2E (desktop, tablet, iPad): de gebruikersstroom hierboven, stap 1–6.

## Acceptatie

- [ ] Gebruikersstroom gedemonstreerd aan de eigenaar (pc + iPad); opmerkingen in `docs/TESTBEVINDINGEN.md`.
- [ ] Gebruikerstests G2, G3, G4, G9 (SPEC §12.2) informeel uitgevoerd.
- [ ] Alle tests groen; `docs/LOGBOEK.md` bijgewerkt.
