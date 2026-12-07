# M2 — Handboek importeren, zoeken, bijlagen en export

**Doel:** het bestaande handboek van Os (Word, deels Excel) betrouwbaar in de app krijgen, zodat het niet overgetypt hoeft te worden, en het handboek compleet maken (zoeken, bijlagen, export).
**Lees eerst:** SPEC §10.1 en §10.1.1 (import, incl. acceptatiecriteria), §9.9.
**Vereist:** M1 geaccepteerd; **echte brondocumenten** van Os aangeleverd (SPEC §13.21). Zonder documenten: eerst vragen, niet met verzonnen inhoud werken.

---

## Gebruikersstroom

1. Het handboek gebruikt Word-koppen: Kop 1 = hoofdstuk, Kop 2 = pagina; een vestigingsnaam in de kop bepaalt de vestiging (SPEC §10.1.1).
2. De eigenaar uploadt het document in `Handboek → Importeren`.
3. De app toont een voorbeeld per pagina en een **controlelijst** met signaleringen.
4. De eigenaar lost signaleringen op (vestiging kiezen, twijfel beslissen, overslaan) en bevestigt.
5. Pagina's staan als **concept** in het handboek; de eigenaar controleert en publiceert de import in één keer.
6. Later: een nieuwe Word-versie uploaden → het voorbeeld toont nieuw/gewijzigd/verplaatst/verdwenen → bevestigen werkt bestaande pagina's bij.
7. Een manager vindt de sluitlijst van zijn vestiging via tegels of zoeken.

## Aanpak

1. **Importproef eerst** (vóór het importscherm af te bouwen): zet één echt hoofdstuk om (Word → HTML → editorformaat) en laat het resultaat zien aan de eigenaar. Rapporteer wat goed gaat en wat niet (tabellen, samengevoegde cellen, afbeeldingen, tekstvakken). Pas daarna de volledige import bouwen.
2. Conversie met een bewezen bibliotheek (voorkeur SPEC §9.8); **nieuwe dependencies eerst melden met reden**.
3. Vestiging komt uit de kop (besluit 2026-12-07); twee vestigingen of onduidelijk = signalering.
4. Niets automatisch publiceren; opnieuw importeren maakt conceptversies, verwijdert of archiveert nooit, en een mislukte import verandert niets.

## Overig in deze mijlpaal

- **Zoeken** (titel + tekst, binnen eigen bereik, met tekstfragment; Nederlandse taalinstelling in PostgreSQL full-text search).
- **Bijlagen** (pdf, png, jpg, webp; max. 20 MB; bestandsnaam saneren; download alleen na rechtencontrole).
- **Export handboek**: ZIP met per pagina de gepubliceerde versie (HTML + Markdown), bijlagen en een structuurbestand.

## Verplichte tests

- [ ] Import met een testdocument (nep-inhoud, in de repo) met: twee hoofdstukken, algemene en vestigingspagina's (vestiging in Kop 2 en Kop 3), een tabel, een afbeelding, een kop met twee vestigingen, een redactienotitie → juiste pagina's + exact die signaleringen.
- [ ] Algemene inhoud wordt één keer opgeslagen; geen kopie per vestiging.
- [ ] Herimport: ongewijzigd = niets, gewijzigd = nieuwe conceptversie, verplaatst = zelfde pagina, verdwenen = alleen gemeld, in de app gewijzigd = conflict; geen dubbele pagina's.
- [ ] Een mislukte import laat het handboek ongewijzigd.
- [ ] Alleen beheerder kan importeren (UI, API).
- [ ] Zoeken geeft niets buiten bereik; bijlage zonder recht → 403; verboden type of > 20 MB geweigerd.
- [ ] Export bevat alleen gepubliceerde versies en alle bijlagen.

## Acceptatie

- [ ] **Acceptatiecriteria SPEC §10.1.1** gehaald met de echte documenten van Os.
- [ ] Gebruikerstests G1, G4, G5 (SPEC §12.2) met een manager.
- [ ] Alle tests groen; `docs/LOGBOEK.md` bijgewerkt.
