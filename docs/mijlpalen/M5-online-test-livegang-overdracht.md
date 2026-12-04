# M5 — Online test, livegang en overdracht

**Doel:** de eerste oplevering veilig online zetten, testen met de eigenaren en managers, en zo opleveren dat Os eigenaar is van alles en een andere ontwikkelaar het kan overnemen.
**Lees eerst:** SPEC §7.4, §8, §9.4, §9.5, §9.9, §12.1, §12.2, §13.8, §13.16.
**Vereist:** M0–M3 geaccepteerd (M4 als Os daartoe besloten heeft).
**Let op:** deze mijlpaal bevat veel **beslissingen en handelingen van de eigenaar** (accounts, betalen, DNS). Claude Code bereidt voor, documenteert en test, maar **maakt geen accounts aan, gaat geen betaalde diensten aan en wijzigt geen DNS** zonder expliciete opdracht van de eigenaar.

---

## Stappen

1. **Hostingkeuze (beslismoment).** `docs/HOSTING-VERGELIJKING.md` met per optie: wat nodig is, indicatieve maandkosten (door eigenaar te verifiëren), EU-regio, verwerkersovereenkomst, back-ups en of de **hersteldoelen** gehaald worden, beheerlast:
   - **A.** Scaleway Amsterdam
   - **B.** Vercel Pro + Supabase Pro (EU; Supabase alleen als Postgres + opslag) + EU-e-maildienst
   - **C.** Bestaande websitepartij (Blub Media) — vragenlijst: Node.js/Next.js, PostgreSQL 16+, S3-compatibele opslag, publiceren vanuit Git, back-ups, EU-locatie, verwerkersovereenkomst.
   Eigenaar beslist; vastleggen in `BESLUITEN.md`.
2. **Accounts onder Os:** checklist in `docs/BEHEER.md` (Git, hosting, database, opslag, e-mail, domein/DNS), elk op naam van Os, minimaal twee beheerders, 2FA aan. Geen geheimen in documentatie, alleen *waar* ze staan.
3. **Testomgeving:** aparte database, opslag en geheimen; deploy vanuit Git; migraties via de deploystap; seed met nep-gegevens.
4. **Gebruikerstests** (SPEC §12.2, G1–G10) met Robert, Klaas en de managers op pc en iPad. `docs/TESTSCRIPT.md` + bevindingen in `docs/TESTBEVINDINGEN.md` (nr, taak, verwacht, gebeurd, prioriteit). Oplossen en opnieuw testen.
5. **Back-up en herstel (aantoonbaar):** dagelijkse back-ups (incl. bestanden). **Hersteltest** op de testomgeving: back-up terugzetten in een lege database + opslag, app starten, steekproef. Stappen, datum en duur in `BEHEER.md`; vergelijken met de hersteldoelen.
6. **Export:** beheerscherm "Gegevens exporteren" (handboek-ZIP, registraties CSV + JSON, gebruikers zonder geheimen); volledige database-dump + opslag-download gedocumenteerd en één keer getest.
7. **Beveiligingscontrole:** SPEC §8 volledig nalopen; script dat als manager directe API-verzoeken doet (handboek wijzigen, andere vestiging lezen, bestanden van andere vestiging downloaden) en alles geweigerd ziet; `pnpm audit` zonder openstaande hoge risico's (of gemotiveerd); HTTPS + headers actief.
8. **Onderhoudsafspraken:** in `BEHEER.md`: wie doet technisch onderhoud, hoe vaak updates worden gecontroleerd, wie bij een storing wordt gebeld, hersteldoelen (SPEC §9.9, §13.16). Eigenaar vult in; Claude Code bereidt het sjabloon voor.
9. **Productie en livegang:** productie gelijk aan test; deploy alleen geteste code; subdomein (DNS door eigenaar), gescheiden van de bestelwebsite; installatiecommando; alleen door Os goedgekeurde inhoud publiceren; formulieren pas live na bevestiging velden.
10. **Overdracht:** `README.md` (lokaal starten, testen, deployen), `BEHEER.md` compleet (incl. datalekprocedure 72 uur en AVG-checklist SPEC §7.4), korte `docs/HANDLEIDING-BEHEERDERS.md` (gebruikers, handboek, import, formulierinstellingen, export). **Koude-starttoets:** een schone machine komt met alleen de README tot een draaiende lokale omgeving met tests groen.

## Acceptatie

- [ ] **Opleveringscontrole SPEC §12.1 volledig groen.**
- [ ] Script-resultaat van de beveiligingscontrole bijgevoegd.
- [ ] Hersteltest en exporttest gedocumenteerd met datum.
- [ ] `docs/LOGBOEK.md` en `docs/BESLUITEN.md` actueel.
