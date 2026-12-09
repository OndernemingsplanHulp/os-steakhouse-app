# M3 — Registraties

**Doel:** de bestuurders-/voertuigregistratie en de kassatelling betrouwbaar vastleggen, terugvinden en herleidbaar corrigeren, met beperkte instellingen voor de eigenaren.
**Lees eerst:** SPEC §4, §9.8 (autorisatie), §10.2 (incl. procesvragen en kassatelling-vragenlijst), §7.3.
**Vereist:** M1 geaccepteerd. **Vóór de bouw:** Os heeft per formulier de velden, controles, bewaartermijn en "wie vult in" bevestigd (SPEC §13.15, §13.18). Kassatelling pas bouwen als de vragenlijst in §10.2 is beantwoord en het prototype van Vince is bekeken. Ontbreekt dit: stoppen en vragen.

---

## Gebruikersstromen

**A. Bestuurders-/voertuigregistratie (eerst)**
1. De invuller (tot besluit M4: manager of beheerder) kiest "Bestuurders- en voertuigregistratie", vult in en verstuurt.
2. Bevestiging "Registratie verstuurd".
3. Een manager zoekt op dag/voertuig/bestuurder en vindt de registratie.
4. Hij corrigeert een kilometerstand met reden; de oorspronkelijke waarde blijft zichtbaar.

**B. Kassatelling (na bevestiging proces)**
Volgens de antwoorden op de vragenlijst in SPEC §10.2. Berekeningen (bijv. totaal per munt/biljet, verschil) in code met unit-tests; bedragen in centen.

**D. Taken & checklists (SPEC §10.5, herzien 2026-12-09; ontwerp `docs/ontwerp/taken-checklists-voorstel.html`)**
1. De lijsten van Heiloo staan in de app (eenmalige import uit het herziene Word-document), als weeklijsten met normen per weekdag.
2. Een manager opent "Taken & checklists", komt op vandaag van de eigen vestiging, kiest Front of house of Keuken, vult een lijst in, slaat op als concept en rondt later af (ook met open punten, met optionele toelichting).
3. Uithalen (keuken) en bestellen tonen de normen van morgen; ontbrekende normen geven een waarschuwing voor manager/beheerder.
4. De manager wijzigt een norm in de weeklijst en publiceert; eerder ingevulde lijsten tonen nog de oude norm.
5. Hij vindt een afgeronde lijst terug, corrigeert hem met reden (origineel blijft zichtbaar) en print een lijst leeg en zoals ingevuld.

**C. Instellingen door de eigenaar**
1. De eigenaar past een label en een keuzelijst aan en zet een optioneel veld uit.
2. Hij ziet een voorbeeld en publiceert (nieuwe formulierversie).
3. Nieuwe registraties gebruiken de nieuwe versie; oude registraties blijven correct leesbaar.

## Functioneel (SPEC §10.2)

- Twee vaste formulieren met een definitie in code (Zod), formulierversies, onveranderbare registraties, correctie = nieuwe versie met reden.
- Afscherming per vestiging; `managers_mogen_raadplegen` per formulier.
- Voertuigenlijst per vestiging beheren (manager eigen vestiging, beheerder alles — of alleen beheerder als Os dat kiest).
- Terugvinden met filters; detail met correctiegeschiedenis; export per formulier als CSV + JSON.
- Bewaartermijn per formulier in de opschoontaak.
- **Niet bouwen:** generieke formulierbouwer, nieuwe veldtypes via beheer, goedkeuringsstap (tenzij Os die voor de kassatelling bevestigt), voorwaardelijke velden.

## Verplichte tests

- [ ] Registraties van HEI onzichtbaar voor manager HHW — via UI, API, SQL (RLS) en foto-download.
- [ ] `managers_mogen_raadplegen = false` → manager ziet niets van dat formulier (UI + API).
- [ ] `UPDATE`/`DELETE` op registraties faalt voor de app-rol; correctie zonder reden geweigerd.
- [ ] Registratie blijft gekoppeld aan haar formulierversie na een nieuwe publicatie.
- [ ] Waardevalidatie: verplichte velden, km eind ≥ km begin, bedragen als gehele centen, onbekende velden geweigerd.
- [ ] Berekeningen kassatelling (zodra gebouwd): unit-tests met randgevallen (0, grote aantallen, afronding).
- [ ] Instellingen wijzigen alleen door beheerder; berekeningen en verplichte velden in een berekening zijn niet uit te zetten.
- [ ] Checklists: manager HHW ziet/beheert geen checklists van HEI en kan algemene checklists niet wijzigen (UI, API, SQL); beheerder wel. Medewerker kan geen lijstdefinitie of norm wijzigen (UI, API, SQL). Afronden met open punten slaagt; normen tijdens uitvoeren niet te wijzigen; nieuwe uitvoering begint leeg.
- [ ] E2E (tablet + iPad): stroom A, C en D.

## Acceptatie

- [ ] Os heeft de velden per formulier bevestigd vóór publicatie (vastgelegd in `BESLUITEN.md`).
- [ ] Gebruikerstests G6, G7 (indien gebouwd), G8, G10, G11, G12 (SPEC §12.2).
- [ ] Alle tests groen; `docs/LOGBOEK.md` bijgewerkt.
