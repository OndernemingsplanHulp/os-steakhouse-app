# M2 — Handboek importeren, zoeken, bijlagen en export

**Doel:** het bestaande handboek van Os (Word, deels Excel) betrouwbaar in de app krijgen, zodat het niet overgetypt hoeft te worden, en het handboek compleet maken (zoeken, bijlagen, export).
**Lees eerst:** SPEC §10.1 en §10.1.1 (import, incl. acceptatiecriteria), §9.9.
**Vereist:** M1 geaccepteerd; **echte brondocumenten** van Os aangeleverd (SPEC §13.21). Zonder documenten: eerst vragen, niet met verzonnen inhoud werken.

---

## Gebruikersstroom

1. De eigenaar (of de bouwer, samen met Os) markeert een kopie van het handboek: Kop 1 = hoofdstuk, Kop 2 = pagina, regel `Bereik: …` onder elke pagina (SPEC §10.1.1).
2. De eigenaar uploadt het document in `Beheer → Handboek → Importeren`.
3. De app toont een voorbeeld per pagina en een **controlelijst** met signaleringen.
4. De eigenaar lost signaleringen op (bereik kiezen, overslaan) en bevestigt.
5. Pagina's staan als **concept** in het handboek; de eigenaar controleert en publiceert.
6. Een manager vindt de sluitlijst van zijn vestiging via tegels of zoeken.

## Aanpak

1. **Importproef eerst** (vóór het importscherm af te bouwen): zet één echt hoofdstuk om (Word → HTML → editorformaat) en laat het resultaat zien aan de eigenaar. Rapporteer wat goed gaat en wat niet (tabellen, samengevoegde cellen, afbeeldingen, tekstvakken). Pas daarna de volledige import bouwen.
2. Conversie met een bewezen bibliotheek (voorkeur SPEC §9.8); **nieuwe dependencies eerst melden met reden**.
3. Bereik komt **alleen** uit de expliciete `Bereik:`-markering; nooit afleiden uit een kop of vestigingsnaam.
4. Niets automatisch publiceren; opnieuw importeren overschrijft nooit.

## Overig in deze mijlpaal

- **Zoeken** (titel + tekst, binnen eigen bereik, met tekstfragment; Nederlandse taalinstelling in PostgreSQL full-text search).
- **Bijlagen** (pdf, png, jpg, webp; max. 20 MB; bestandsnaam saneren; download alleen na rechtencontrole).
- **Export handboek**: ZIP met per pagina de gepubliceerde versie (HTML + Markdown), bijlagen en een structuurbestand.

## Verplichte tests

- [ ] Import met een testdocument (nep-inhoud, in de repo) met: twee hoofdstukken, algemene en vestigingspagina's, een tabel, een afbeelding, een pagina **zonder** `Bereik`, een onbekende vestigingscode → juiste pagina's + exact die signaleringen.
- [ ] Algemene inhoud wordt één keer opgeslagen; geen kopie per vestiging.
- [ ] Opnieuw importeren overschrijft niets.
- [ ] Alleen beheerder kan importeren (UI, API).
- [ ] Zoeken geeft niets buiten bereik; bijlage zonder recht → 403; verboden type of > 20 MB geweigerd.
- [ ] Export bevat alleen gepubliceerde versies en alle bijlagen.

## Acceptatie

- [ ] **Acceptatiecriteria SPEC §10.1.1** gehaald met de echte documenten van Os.
- [ ] Gebruikerstests G1, G4, G5 (SPEC §12.2) met een manager.
- [ ] Alle tests groen; `docs/LOGBOEK.md` bijgewerkt.
