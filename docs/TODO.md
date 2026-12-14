# To-do

Openstaande punten die nog moeten gebeuren. Afgevinkt = weghalen en een regel in `LOGBOEK.md`.

- [ ] **E2e-controle Beheer-verbeteringen (2026-12-14):** `pnpm test:e2e --project=desktop tests/e2e/startscherm.spec.ts` opnieuw draaien. De test "beheerder verbergt een tegel…" faalde op een dubbele selector (`getByLabel("Heerhugowaard")`, nu `exact: true`); daarna nog niet opnieuw gecontroleerd. Volledige e2e op alle apparaten aan het einde van de mijlpaal.
- [ ] **Knop "Alles publiceren"** in Beheer → Handboek: alle concepten (of een selectie) in één keer publiceren, met de gebruikelijke rechtencontrole. Let op: onder Beheer → Handboek → Importeren bestaat al "Publiceer de import" (alle niet-lege import-concepten, óók met placeholders); bekijken of die kan opgaan in de nieuwe knop, eventueel met de keuze "pagina's met <<…>> overslaan".
- [ ] **Beheer op de telefoon** nakijken (oogje, schakelaar en pijl op een smal scherm).
- [ ] **"Bekijk als manager"** in Beheer: alleen-lezen voorbeeld van wat een manager van een vestiging ziet (geen prioriteit).
- [ ] **Gebruikers en vestigingen beheren** in de app (volgende grote stap).
