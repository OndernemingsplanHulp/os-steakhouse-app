# Specificatie: Steakhouse-platform — rollen, inloggen, architectuur en modules

> **Doel van dit document:** functionele en technische specificatie van het steakhouse-platform: rechten- en inlogsysteem, architectuur, de modules Handboek / Registraties / Financieel dashboard en de AI-beheerassistent. Bedoeld als input voor ontwikkeling (o.a. met Claude Code).
> **Status:** ontwerp versie 2.2 — 9 december 2026
> **Wijzigingen 2.2 (9 december 2026):** Taken & checklists herzien (§10.5): waarden per regel (hoeveelheden, bestellen, inventarisatie), concept opslaan zoals Registraties, weeklijst met normen per weekdag, doeldag morgen, printen, medewerkers voeren uit; open punt §13.27.
> **Wijzigingen 2.1:** derde hoofdonderdeel **Taken & checklists** (§10.5), technisch een soort registratie; §13.20 besloten; nieuwe open punten §13.23–13.24.
> **Wijzigingen 2.0 (na onafhankelijke review):** status per eis (§0.1); werken in mijlpalen met kleine, complete gebruikersstromen in plaats van strikte fases (§12); technische autorisatieproef vóór verdere bouw; RLS beperkt tot vestigingsafscherming en handboek-schrijfrecht (§9.8); zaakapparaat is een "vertrouwd apparaat", **geen** tweede factor, en de medewerkerslogin is een aanname die Os eerst bevestigt (§6); import van bestaande Word/Excel-documenten (§10.1.1); registraties beperkt tot twee vaste formulieren met eenvoudige instellingen, generieke formulierbouwer naar later (§10.2); kassatelling als "te bevestigen" met vragenlijst; gebruikerstests (§12.2); AI- en dashboardfases teruggebracht tot doel en spelregels (§10.3, §11).
> **Wijzigingen 1.3:** eisen uit het eerdere interne projectvoorstel verwerkt: managers handboek alleen-lezen, handboek met tegels en vaste hoofdstukindeling, bestuurder bij voertuigregistratie, raadplegen per formulier instelbaar, Better Auth als bewezen auth-basis, eigenaarschap/overdracht (§9.9), startscherm met Nostradamus-tegel (§10.4), nieuwe fasering met online test en livegang na de registraties (§12), hosting als beslismoment.
> **Wijzigingen 1.2:** inlog medewerkers (naam + inklokcode), registratierechten medewerker, simpele kassatelling, startgegevens, omgevingen, huisstijl, vastgestelde stack (§9.8), fase 0.
> **Wijzigingen 1.1:** architectuur (§9), modules (§10), AI-beheerassistent (§11), fasering (§12), rechten uitgebreid (§4).
> **Taal van de applicatie:** Nederlands
> **Bouwer:** eigenaar zelf, met Claude Code.

---

## 0. Instructies voor Claude Code / ontwikkelaar

- Lees eerst **§0.1**: niet alles in dit document heeft dezelfde status.
- Bouw volgens de **mijlpalen in §12** (`docs/mijlpalen/`). De eerste oplevering (M0–M5) gaat live vóór dashboard en AI-assistent.
- Punten in **§13 (Open punten)** zijn nog **niet besloten**. Vul ze niet zelf in; bouw zo dat ze later toegevoegd kunnen worden en vraag na bij twijfel.
- Werkregels voor de bouw staan in `CLAUDE.md` in de projectroot.
- **Autorisatie wordt altijd server-side afgedwongen.** De UI verbergen is nooit voldoende.
- Elke query op vestigingsgebonden data **moet** filteren op `vestiging_id`. Een ontbrekend vestigingsfilter is de meest voorkomende oorzaak van datalekken in multi-vestiging systemen.

### 0.1 Status van eisen

| Status | Betekenis | Wat Claude Code ermee doet | Waar |
|---|---|---|---|
| **Harde eis** | Beveiliging, rechten, gegevensintegriteit, versiebeheer, eigenaarschap, overdraagbaarheid | Nooit afwijken. Altijd testen (mag wel én mag niet). | §3, §4, §7, §8, §9.9, `CLAUDE.md` → Beveiligingsregels |
| **Vastgesteld (functioneel)** | Afgesproken met Os: wat de app moet kunnen | Bouwen zoals beschreven; bij onduidelijkheid vragen | Gemarkeerd als *vastgesteld* of zonder label in §1–§10 |
| **Technische voorkeur** | Gekozen architectuur en stack (§9.8) | Volgen. Afwijken mag **alleen met onderbouwing**, eerst voorleggen, daarna vastleggen in `BESLUITEN.md` | §9 |
| **Indicatief** | Datamodellen, veldnamen, mappenstructuur, functienamen | Uitgangspunt; Claude Code mag een eenvoudiger of beter ontwerp kiezen dat dezelfde eisen haalt (vermelden in `BESLUITEN.md` als het afwijkt) | "Datamodel (concept)"-blokken, `CLAUDE.md` → Mappenstructuur |
| **Aanname** | Nog niet bevestigd door Os | **Niet bouwen** voordat Os het heeft bevestigd; ontwerp mag het later niet onmogelijk maken | Gemarkeerd als *aanname* en in §13 |

---

## 1. Context

Een steakhouse-organisatie met momenteel 2 vestigingen en geplande groei:

| Code | Vestiging | Status |
|---|---|---|
| `HHW` | Heerhugowaard | actief |
| `HEI` | Heiloo | actief |
| `X` | Vestiging X | toekomstig |

- Elke vestiging heeft **eigen, vestigingsspecifieke informatie**.
- Daarnaast is er **algemene informatie** die voor alle vestigingen relevant is.
- Een nieuwe vestiging toevoegen moet **zonder codewijziging** kunnen (alleen data).
- De twee **eigenaren** zijn de **beheerders** van het systeem; zij beheren handboekinhoud, eenvoudige formulierinstellingen en gebruikers.
- **De applicatie moet volledig bruikbaar en beheerbaar blijven zonder Claude Code of andere AI-abonnementen.** De AI-assistent (§11) is een optionele hulp, nooit een voorwaarde.
- **Eerste oplevering** = inloggen + rechten, handboek (incl. import van het bestaande handboek), registraties en beheeromgeving (M0–M5). Financieel dashboard en AI-assistent zijn **vervolguitbreidingen**.
- Een eerder lokaal ontwikkelde kastellingsapp (prototype van Vince) dient als **functionele referentie** voor de registratiemodule, niet als technische basis.
- Os heeft al veel inhoud in **Word en Excel** (het vestigingshandboek is grotendeels opgesteld). Die wordt geïmporteerd, niet overgetypt (§10.1.1).
- **Centrale ontwerpvraag** bij elke keuze: levert dit aantoonbaar een eenvoudigere, betrouwbaardere en beter onderhoudbare applicatie op die past bij de dagelijkse bedrijfsvoering? Zo niet: kies het eenvoudiger alternatief.

---

## 2. Begrippen

| Term | Betekenis |
|---|---|
| **Organisatie** | Het overkoepelende bedrijf boven alle vestigingen. |
| **Vestiging** | Eén restaurantlocatie (HHW, HEI, X, …). |
| **Algemene informatie** | Data zonder vestiging (`vestiging_id = NULL`), zichtbaar voor alle vestigingen. |
| **Vestigingsinformatie** | Data gekoppeld aan één vestiging (`vestiging_id` gevuld). |
| **Rol** | Bundel van rechten in het systeem (beheerder, vestigingsmanager, medewerker). |
| **Functie** | Wat iemand in het bedrijf doet (kok, bediening, bar). **Staat los van rol** en wordt in v1 niet gebruikt voor rechten. |
| **Recht / permissie** | Eén specifieke actie, genoteerd als `onderwerp.actie` (bijv. `algemeen.bewerken`). |
| **Rol-toewijzing** | Koppeling gebruiker + rol + bereik (vestiging of hele organisatie). |
| **Gekoppeld apparaat** (vertrouwd zaakapparaat) | Tablet/laptop van de zaak die door een beheerder/manager aan een vestiging is gekoppeld. Beperkt **waar** ingelogd kan worden; is **geen** volwaardige tweede factor (§6.1). |
| **2FA** | Tweestapsverificatie, hier via TOTP (authenticator-app). |
| **Deactiveren** | Account uitschakelen zonder historie te verwijderen. |
| **Audit log / logboek** | Vastlegging van wie wat wanneer deed. |
| **Checklist** | Vaste lijst (bijv. openings- of sluitlijst, dag-MEP, bestellijst) die wordt uitgevoerd en afgerond; een afgeronde lijst is een registratie (§10.5). |

---

## 3. Rollen

Drie vaste systeemrollen in v1. Het model moet uitbreidbaar zijn met extra rollen later (bijv. regiomanager), maar die worden nu **niet** gebouwd.

| Rol | Code | Bereik | Aantal |
|---|---|---|---|
| Beheerder | `org_beheerder` | Hele organisatie (`vestiging_id = NULL`) | Nu 2, uitbreidbaar naar meer |
| Vestigingsmanager | `vestigingsmanager` | Eén vestiging | Normaal 1 per vestiging (systeem mag meer toestaan) |
| Medewerker | `medewerker` | Eén vestiging | Onbeperkt — *aanname, zie hieronder* |

> **Status medewerker-accounts: aanname (§13.18).** In het oorspronkelijke projectvoorstel waren alleen eigenaren en managers gebruikers. Of medewerkers een persoonlijk account nodig hebben hangt af van wie de registraties invult en of medewerkers het handboek op de zaaktablet moeten lezen. Tot Os dit bevestigt worden **alleen beheerders en vestigingsmanagers** gebouwd (M0–M3). Het rechtenmodel houdt de rol `medewerker` wel open, zodat M4 geen herbouw vraagt.

Regels:
- Er moet **altijd minimaal 1 actieve beheerder** zijn. Het systeem weigert het deactiveren/degraderen van de laatste beheerder.
- Er wordt in v1 **geen onderscheid** gemaakt tussen medewerkers (keuken/bediening/bar).
- Eén persoon = **één account**, ook als die later in meerdere vestigingen werkt (geen dubbele profielen per vestiging).

---

## 4. Rechten

### 4.1 Rechtenlijst (v1)

| Recht | Omschrijving |
|---|---|
| `algemeen.bekijken` | Algemene informatie bekijken |
| `algemeen.bewerken` | Algemene informatie aanmaken/wijzigen/verwijderen |
| `vestiging.bekijken` | Vestigingsinformatie bekijken (binnen bereik) |
| `vestiging.bewerken` | Vestigingsinformatie aanmaken/wijzigen/verwijderen (binnen bereik) |
| `medewerkers.beheren` | Medewerkers uitnodigen/aanmaken, wijzigen, deactiveren, pincode resetten, blokkade opheffen |
| `managers.beheren` | Vestigingsmanagers aanmaken, wijzigen, deactiveren |
| `beheerders.beheren` | Beheerders aanmaken, wijzigen, deactiveren |
| `vestigingen.beheren` | Vestigingen toevoegen/wijzigen/archiveren |
| `apparaten.beheren` | Apparaten koppelen/ontkoppelen aan een vestiging |
| `logboek.bekijken` | Audit log inzien (binnen bereik) |
| `registraties.invoeren` | Registraties invullen voor de eigen vestiging |
| `registraties.bekijken` | Ingevulde registraties inzien (binnen bereik) |
| `registraties.corrigeren` | Correctie op een registratie vastleggen (nieuwe versie, met reden) |
| `registraties.goedkeuren` | Registraties goedkeuren/afkeuren (bijv. kasverschil) — *alleen als Os een goedkeuringsstap bevestigt (§10.2)* |
| `formulieren.beheren` | Instellingen van de vaste formulieren wijzigen en publiceren (labels, toelichting, keuzelijsten, volgorde; §10.2) |
| `dashboard.beheren` | Dashboardindeling (widgets) wijzigen en publiceren |
| `financieel.bekijken` | Financieel dashboard inzien |
| `ai_assistent.gebruiken` | De AI-beheerassistent gebruiken (§11) |

> **Handboek** gebruikt de rechten `algemeen.*` en `vestiging.*`: algemene handboekpagina's vallen onder `algemeen`, vestigingspagina's onder `vestiging`.
> **Taken & checklists** (§10.5) gebruikt **geen nieuwe rechten**: checklists beheren volgt `algemeen.bewerken` / `vestiging.bewerken` (zoals het handboek), uitvoeren = `registraties.invoeren` (medewerkers: open punt §13.27), terugvinden = `registraties.bekijken`, correctie = `registraties.corrigeren`.
> De lijst wordt later uitgebreid bij nieuwe modules. Welke onderdelen medewerkers precies zien is nog open (zie §13).

### 4.2 Rechtenmatrix

| Recht | Beheerder | Vestigingsmanager | Medewerker |
|---|---|---|---|
| `algemeen.bekijken` | ✅ | ✅ | ✅ *(welke onderdelen: open)* |
| `algemeen.bewerken` | ✅ | ❌ | ❌ |
| `vestiging.bekijken` | ✅ alle vestigingen | ✅ eigen vestiging | ✅ eigen vestiging *(welke onderdelen: open)* |
| `vestiging.bewerken` | ✅ alle vestigingen | ✅ **alleen eigen vestiging** (handboek: vestigingspagina's aanmaken, wijzigen, publiceren en versies terugzetten; verwijderen en terugzetten alleen beheerder; besloten 2026-12-07/14, §13.22) | ❌ |
| `medewerkers.beheren` | ✅ alle vestigingen | ✅ alleen eigen vestiging | ❌ |
| `managers.beheren` | ✅ | ❌ | ❌ |
| `beheerders.beheren` | ✅ | ❌ | ❌ |
| `vestigingen.beheren` | ✅ | ❌ | ❌ |
| `apparaten.beheren` | ✅ alle vestigingen | ✅ eigen vestiging | ❌ |
| `logboek.bekijken` | ✅ alles | ✅ eigen vestiging | ❌ |
| `registraties.invoeren` | ✅ | ✅ eigen vestiging | ❌ *(tot besluit §13.18; daarna eigen vestiging)* |
| `registraties.bekijken` | ✅ alle vestigingen | ✅ eigen vestiging *(instelling `managers_mogen_raadplegen` per formulier nog niet gebouwd; managers zien nu alle registraties van de eigen vestiging)* | ❌ (alleen invullen en versturen, niet terugkijken) |
| `registraties.corrigeren` | ✅ | ✅ eigen vestiging | ❌ |
| `registraties.goedkeuren` | ✅ | ✅ eigen vestiging | ❌ |
| `formulieren.beheren` | ✅ | ✅ **alleen formulieren van de eigen vestiging** (besloten 2026-12-07) | ❌ |
| `dashboard.beheren` | ✅ | ❌ | ❌ |
| `financieel.bekijken` | ✅ | ❌ | ❌ |
| `ai_assistent.gebruiken` | ✅ | ❌ | ❌ |

### 4.3 Autorisatieregels

1. **Bereik:** een gebruiker met rol op vestiging V heeft alleen toegang tot data met `vestiging_id = V` of `vestiging_id IS NULL` (algemeen, alleen-lezen tenzij beheerder).
2. **Beheerder** heeft toegang tot alle vestigingen en alle algemene data.
3. **Delegatieplafond:** niemand kan een rol of recht toekennen die hij/zij zelf niet heeft. Een vestigingsmanager kan **uitsluitend** de rol `medewerker` toekennen, en **uitsluitend** voor de eigen vestiging.
4. Een vestigingsmanager kan geen andere vestigingsmanager of beheerder wijzigen/deactiveren.
5. Gebruikers kunnen hun **eigen** rol niet wijzigen.
6. Standaard = **geen toegang** (deny by default). Toegang ontstaat alleen via een rol-toewijzing.

---

## 5. Datamodel (conceptueel)

Stack-onafhankelijk; namen zijn een voorstel.

```
organisatie
  id, naam

vestiging
  id, organisatie_id, code (HHW/HEI/X), naam, actief, aangemaakt_op

gebruiker
  id, organisatie_id,
  gebruikersnaam (uniek binnen organisatie; medewerker = "Voornaam Achternaam"),
  gebruikersnaam_genormaliseerd (kleine letters, zonder accenten/dubbele spaties; UNIQUE),
  weergavenaam,
  email (NULL toegestaan voor medewerkers),
  wachtwoord_hash,                -- bewezen hash (via Better Auth: scrypt of Argon2id); bij medewerker = hash van pincode
  type_wachtwoord ('wachtwoord' | 'pincode'),
  totp_secret_versleuteld (NULL indien niet ingesteld),
  totp_herstelcodes_hash[],
  status ('wacht_op_activatie' | 'actief' | 'geblokkeerd' | 'gedeactiveerd'),
  mislukte_pogingen, geblokkeerd_tot,
  gedeactiveerd_op, aangemaakt_op, laatst_ingelogd_op

rol
  id, code ('org_beheerder' | 'vestigingsmanager' | 'medewerker'), naam

recht
  id, code ('algemeen.bekijken', ...), omschrijving

rol_recht
  rol_id, recht_id

gebruiker_rol            -- bron van waarheid voor toegang
  id, gebruiker_id, rol_id,
  vestiging_id (NULL = hele organisatie; alleen toegestaan voor org_beheerder),
  toegekend_door, toegekend_op
  UNIQUE (gebruiker_id, rol_id, vestiging_id)

apparaat                 -- gekoppelde zaakapparaten
  id, vestiging_id, naam,
  apparaat_token_hash,           -- lang willekeurig geheim, opgeslagen op het apparaat
  gekoppeld_door, gekoppeld_op, laatst_gezien_op,
  ingetrokken_op (NULL = actief)

sessie
  id, gebruiker_id, apparaat_id (NULL = buiten de zaak),
  aangemaakt_op, laatst_actief_op, verloopt_op, ingetrokken_op

audit_log
  id, tijdstip, gebruiker_id (NULL bij mislukte login onbekend), apparaat_id,
  vestiging_id, actie, object_type, object_id, details (JSON, zonder geheimen),
  ip_adres
```

Regels voor alle inhoudelijke tabellen (later toe te voegen):
- Elke tabel met informatie heeft een kolom `vestiging_id` (NULL = algemeen).
- Indexeer op `vestiging_id` en op `gebruiker_rol (gebruiker_id, vestiging_id)`.
- Afscherming bij voorkeur ook op database-niveau (Row Level Security).

> **Let op:** medewerkers in meerdere vestigingen (open punt §13.1) wordt al ondersteund doordat `gebruiker_rol` meerdere rijen per gebruiker toestaat. In v1 mag de UI uitgaan van één vestiging per medewerker.

---

## 6. Inloggen en authenticatie (gekozen: **variant B**)

### 6.1 Uitgangspunt

**Iedereen logt in via hetzelfde scherm met gebruikersnaam + wachtwoord.**
- Voor **vestigingsmanagers en beheerders** is het een volwaardig wachtwoord, buiten de zaak aangevuld met een TOTP-code (echte tweede factor). *Vastgesteld; gebouwd in M0–M1.*
- Voor **medewerkers** is het wachtwoord een **pincode**, alleen bruikbaar op een gekoppeld zaakapparaat. *Aanname: alleen bouwen als Os medewerker-accounts bevestigt (§3, §13.18); gebouwd in M4.*
- Een **gekoppeld zaakapparaat** is een **vertrouwd apparaat**: het beperkt *waar* ingelogd kan worden. Het is **geen** volwaardige tweede factor (zie §6.1.1).

### 6.1.1 Risicoafweging pincode + zaakapparaat (geaccepteerd restrisico, te bevestigen door Os)

- Volgens NIST SP 800-63B-4 is een apparaatcookie geen authenticator (het is een kopieerbaar geheim). OWASP beveelt zo'n "device cookie" aan om raadpogingen te beperken, niet als factor. De combinatie pincode + zaakapparaat haalt dus **niet** het niveau van tweefactorauthenticatie. Noem het in de app en documentatie ook nooit "2FA".
- Een pincode van 4–6 cijfers is te raden: 4 cijfers = 10.000 mogelijkheden. Blokkering per account helpt niet tegen het proberen van één veelgebruikte code bij veel namen. Daarom ook een **limiet per apparaat** (§6.4 Blokkering).
- Hergebruik van de **inklokcode** (Nostradamus) betekent: wie die code afkijkt bij het inklokken, kan ook in de app. De app kan dit niet controleren en de codes lopen uit elkaar als er één wijzigt. Of medewerkers dezelfde code mogen kiezen is een **beslissing van Os** (§13.19).
- **Waarom dit toch proportioneel kan zijn:** een medewerker kan alleen lezen (handboek) en registraties versturen, niet terugkijken; inloggen kan alleen op een gekoppeld zaakapparaat in de vestiging; managers en beheerders gebruiken nooit een pincode. Dat restrisico wordt vastgelegd in `BESLUITEN.md` zodra Os M4 bevestigt.
- **Alternatieven die Os kan kiezen (M4):** (a) persoonlijke pincode zoals hierboven; (b) **vestigingstablet-modus**: de gekoppelde tablet toont zonder persoonlijke login het gepubliceerde handboek van die vestiging (alleen lezen), en voor registraties logt een manager in of kiest de invuller zijn naam + pincode; (c) geen medewerker-accounts: registraties alleen door managers.
- **Zo min mogelijk eigen authenticatielogica.** Alles wat Better Auth levert (hashing, sessies, TOTP, rate limiting, gebruikersnaam) wordt gebruikt zoals bedoeld. Eigen code alleen voor apparaatkoppeling en de pincoderegels, klein gehouden en volledig getest.

### 6.2 Inlogmatrix

| Situatie | Medewerker | Vestigingsmanager | Beheerder |
|---|---|---|---|
| Wachtwoord | Inklok-pincode | Min. 8 tekens | Min. 8 tekens |
| Op gekoppeld zaakapparaat van **eigen** vestiging | ✅ gebruikersnaam + pincode | ✅ gebruikersnaam + wachtwoord | ✅ gebruikersnaam + wachtwoord |
| Op gekoppeld zaakapparaat van **andere** vestiging | ❌ | ❌ *(tenzij rol op die vestiging)* | ✅ |
| Buiten de zaak / eigen apparaat | ❌ **niet mogelijk** | ✅ + TOTP-code verplicht | ✅ + TOTP-code verplicht |

### 6.3 Inlogflow

```
1. Gebruiker vult gebruikersnaam + wachtwoord/pincode in.
2. Server controleert account-status (actief / geblokkeerd / gedeactiveerd).
3. Server controleert wachtwoord-hash.
4. Server bepaalt of het verzoek van een geldig gekoppeld apparaat komt
   (geldig apparaat_token, niet ingetrokken, vestiging actief).
5a. Geldig gekoppeld apparaat EN gebruiker heeft rol op die vestiging (of is beheerder)
    → sessie aanmaken, gekoppeld aan apparaat.
5b. Geen gekoppeld apparaat:
    - medewerker → weigeren
    - manager/beheerder → TOTP-code vragen → bij juiste code sessie aanmaken.
6. Alles vastleggen in audit_log (succes en mislukking).
```

Foutmeldingen zijn **generiek** ("Gebruikersnaam of wachtwoord onjuist") en verraden niet of een gebruikersnaam bestaat of welke stap faalde.

### 6.4 Eisen per onderdeel

**Wachtwoorden (managers/beheerders)**
- Minimaal 8 tekens (besloten 2026-12-23, was 12), geen verplichte complexiteitsregels of periodieke wijziging (conform NCSC-richtlijn).
- Controleren tegen een lijst van veelgebruikte/gelekte wachtwoorden.
- Opslag: bewezen wachtwoordhash via Better Auth (scrypt of Argon2id). Nooit omkeerbaar.

**Gebruikersnaam medewerkers**
- Gebruikersnaam = **voornaam + achternaam** zoals de medewerker die gewoon typt (bijv. `Jan de Vries`).
- Inloggen: naam **intypen** in een tekstveld, daarna de pincode.
- Vergelijking is **hoofdletterongevoelig** en negeert dubbele/voor-/naspaties en accenten (`jan  de vries` = `Jan de Vries`, `Zoë` = `Zoe`).
- Uniek binnen de organisatie. Bij een dubbele naam stelt het systeem bij aanmaken een variant voor (bijv. `Jan de Vries 2` of met tussenletter `Jan P de Vries`); de manager kiest.
- Medewerkers loggen alleen in op apparaten van hun eigen vestiging; de naam wordt alleen gezocht binnen die vestiging.

**Pincodes (medewerkers) — alleen als M4 wordt bevestigd**
- Of de app-pincode **dezelfde code als de inklokcode** mag zijn, beslist Os na de risicoafweging in §6.1.1 (§13.19). Tot die tijd: de medewerker kiest zelf een code; de uitlegtekst op het scherm volgt het besluit.
- Er is **geen technische koppeling** met het inkloksysteem: de app kan de inklokcode niet uitlezen. De medewerker stelt de code in de app **zelf** in.
- Veelvoorkomende codes (bijv. `0000`, `1234`, geboortejaren-patronen zoals `19xx`) worden geweigerd.
- **Eerste keer inloggen (activeren):**
  1. Manager maakt de medewerker aan (naam, vestiging). Het account krijgt status `wacht_op_activatie`.
  2. Op het gekoppelde zaakapparaat typt de medewerker zijn naam → app herkent "nog niet geactiveerd" → manager bevestigt met zijn eigen wachtwoord op hetzelfde apparaat (of genereert in zijn scherm een eenmalige 6-cijferige startcode, 24 uur geldig).
  3. Medewerker voert **zijn inklokcode** twee keer in als pincode. Klaar.
  - De manager ziet of kent de pincode nooit.
- **Wijzigt de inklokcode?** De medewerker past ook in de app zijn pincode aan (na inloggen: "pincode wijzigen"), of de manager reset → medewerker stelt opnieuw in via dezelfde activatiestap.
- Lengte: gelijk aan het inkloksysteem (in te stellen, standaard 4–6 cijfers).
- Opslag: gehasht (zelfde bewezen hash als wachtwoorden), nooit leesbaar, ook niet voor beheerders.
- Alleen bruikbaar op gekoppelde zaakapparaten; blokkering na 5 foute pogingen (§6.4 Blokkering).
- Managers/beheerders kunnen **resetten**, nooit **inzien**.
- Geen koppeling met Nostradamus (besloten, §13.4).

**2FA (TOTP)**
- Verplicht voor managers en beheerders bij inloggen **buiten** een gekoppeld apparaat.
- Instellen bij eerste login buiten de zaak, of verplicht bij accountactivatie.
- Eenmalige herstelcodes (gehasht opgeslagen).
- Een beheerder kan 2FA van een andere gebruiker resetten (wordt gelogd).

**Blokkering**
- Na **5 mislukte pogingen** wordt het account tijdelijk geblokkeerd (bijv. 15 minuten); na herhaling blijvend geblokkeerd tot opheffing.
- Medewerker: blokkade op te heffen door vestigingsmanager of beheerder.
- Manager: op te heffen door beheerder.
- Aanvullend rate-limiting **per apparaat en per IP**, ongeacht welke naam wordt geprobeerd (bijv. max. 20 mislukte pogingen per apparaat per 15 minuten; daarna tijdelijk geen pincode-inlog op dat apparaat). Dit beschermt tegen het proberen van één code bij veel namen.

**Sessies**
- Op gedeelde zaakapparaten: **automatisch uitloggen na 5 minuten** inactiviteit (instelbaar), plus duidelijke "uitloggen"-knop.
- Buiten de zaak: sessie max. 8–12 uur, inactiviteit-timeout 30 minuten.
- Sessies direct ongeldig bij deactiveren van gebruiker, ontkoppelen van apparaat of wijziging van wachtwoord/pincode.
- Sessiecookies: `HttpOnly`, `Secure`, `SameSite=Strict`.

**Apparaatkoppeling**
- Alleen `apparaten.beheren` (beheerder, of manager voor eigen vestiging) kan koppelen.
- Koppelen: ingelogde manager/beheerder kiest op het apparaat "Koppel dit apparaat aan vestiging V" → server genereert een lang willekeurig apparaat-token, slaat de hash op, apparaat bewaart het token veilig.
- Ontkoppelen (bij verlies/diefstal/vervanging) maakt token en alle sessies op dat apparaat direct ongeldig.
- Overzicht van gekoppelde apparaten per vestiging met "laatst gezien".

**Account-levenscyclus**
- Aanmaken: medewerker door manager (eigen vestiging) of beheerder; managers en beheerders alleen door beheerder.
- Geen zelfregistratie.
- Deactiveren bij vertrek **op de dag zelf**; deactiveren verwijdert geen historie.
- Na de bewaartermijn: persoonsgegevens anonimiseren/verwijderen (zie §7.3).

---

## 7. Privacy en wet- en regelgeving (AVG)

> Dit ontwerp is afgestemd op wat de Autoriteit Persoonsgegevens (AP) verwacht. **Het is geen juridisch advies.** Laat het eindontwerp, de privacyverklaring en de bewaartermijnen toetsen door een privacyjurist of via KHN.

### 7.1 Kernprincipes die het systeem moet ondersteunen

| Principe | Uitwerking in het systeem |
|---|---|
| **Grondslag** | Verwerking op basis van uitvoering arbeidsovereenkomst / gerechtvaardigd belang. **Niet** op basis van toestemming van de medewerker. |
| **Dataminimalisatie** | Per medewerker alleen: gebruikersnaam, weergavenaam, vestiging, rol, gehashte pincode, status. Geen privégegevens tenzij aantoonbaar nodig. E-mail optioneel voor medewerkers. |
| **Doelbinding** | Logboek alleen voor beveiliging en controle van wijzigingen. **Niet** voor prestatiebeoordeling of heimelijke monitoring. |
| **Passende beveiliging (art. 32)** | Hashing, 2FA buiten de zaak, apparaatkoppeling, blokkering, HTTPS, autorisatie per vestiging, logging + controle daarvan. Restrisico's (bijv. pincode op zaakapparaat, §6.1.1) bewust vastleggen. |
| **Registraties met persoonsgegevens** | Bestuurdersregistratie legt vast wie wanneer reed: doel (toewijzen boetes/schade) vastleggen, medewerkers informeren, bewaartermijn per formulier. |
| **Geen biometrie** | Geen vingerafdruk of gezichtsherkenning (AP-boete €725.000 in 2020 voor vingerafdruk-tijdregistratie). |
| **Opslag in de EU** | Hosting en back-ups binnen de EU/EER. |
| **Rechten van betrokkenen** | Een beheerder moet alle gegevens van één medewerker kunnen exporteren (inzageverzoek) en kunnen verwijderen/anonimiseren. |

### 7.2 Logboek (audit log)

Vastleggen:
- Inloggen (geslaagd/mislukt), uitloggen, blokkering, opheffen blokkade
- 2FA instellen/resetten
- Aanmaken/wijzigen/deactiveren van gebruikers en rol-toewijzingen
- Koppelen/ontkoppelen van apparaten
- Wijzigingen in algemene en vestigingsinformatie

Eisen:
- **Nooit** wachtwoorden, pincodes, tokens of TOTP-codes loggen.
- Logboek is niet te wijzigen of te verwijderen via de applicatie (alleen automatisch opschonen na bewaartermijn).
- Beheerders kunnen het logboek periodiek inzien (AP verwijt organisaties het **niet controleren** van logs).

### 7.3 Bewaartermijnen (voorstel, instelbaar, juridisch te toetsen)

| Gegeven | Voorstel |
|---|---|
| Inlog-/beveiligingslogs | 12 maanden, daarna automatisch verwijderen |
| Wijzigingslog inhoud | 24 maanden |
| Gegevens gedeactiveerde gebruiker | Tot 2 jaar na uitdiensttreding, daarna anonimiseren |
| Arbeidstijdenregistratie (indien later in platform) | Conform wettelijke bewaarplicht — nog te bevestigen |

Termijnen moeten **configureerbaar** zijn en automatisch worden afgedwongen (geplande opschoontaak).

### 7.4 Organisatorische zaken (buiten de code, wel nodig)

- [ ] Verwerkingsregister bijwerken (welke personeelsgegevens, doel, bewaartermijn)
- [ ] Verwerkersovereenkomst met hostingpartij en eventuele andere leveranciers
- [ ] Privacyverklaring voor medewerkers (incl. dat inloggen gelogd wordt en waarom)
- [ ] Procedure bij datalek (meldplicht AP binnen 72 uur)
- [ ] Bij ≥ 50 medewerkers: instemming ondernemingsraad; bij 10–50 nagaan of er een PVT is/komt
- [ ] Juridische toets door privacyjurist of KHN

---

## 8. Technische beveiligingseisen (samenvatting / checklist)

- [ ] Alle verkeer via HTTPS (TLS 1.2+), HSTS aan
- [ ] Wachtwoorden en pincodes gehasht met een bewezen algoritme (scrypt/Argon2id via Better Auth)
- [ ] TOTP-secrets versleuteld opgeslagen
- [ ] Apparaat-tokens alleen als hash opgeslagen
- [ ] Autorisatie server-side bij **elk** verzoek; deny by default
- [ ] Vestigingsfilter op elke query; bij voorkeur Row Level Security
- [ ] Generieke foutmeldingen bij inloggen
- [ ] Blokkering na 5 mislukte pogingen + rate-limiting
- [ ] Automatisch uitloggen op gedeelde apparaten
- [ ] Sessies ongeldig bij deactiveren/ontkoppelen/wachtwoordwijziging
- [ ] Beveiligde cookies (HttpOnly, Secure, SameSite)
- [ ] CSRF-bescherming
- [ ] Audit log zonder geheimen, niet wijzigbaar
- [ ] Hosting en back-ups in de EU
- [ ] Laatste beheerder kan niet worden verwijderd
- [ ] Automatische tests voor: vestigingsisolatie, delegatieplafond, blokkering, 2FA-verplichting buiten de zaak, medewerker-login buiten de zaak geweigerd (M4)
- [ ] Vestigingsisolatie en schrijfrechten getest op **vier niveaus**: via de UI, via **directe API-verzoeken** (server actions/route handlers), via **databasequeries** met de app-rol, en via **bestandsdownloads**

---

## 9. Architectuur

### 9.1 Keuze: modulaire monoliet

**Eén applicatie, één PostgreSQL-database (EU), opgedeeld in duidelijk gescheiden modules.** Geen microservices, geen losse apps per module.

Waarom:
- Kleine bouwer (eigenaar + Claude Code), interne gebruikers, 2–3 vestigingen. Microservices geven alleen extra beheerlast.
- Eén inlog, één rechtensysteem, één logboek, één plek voor AVG-verzoeken en bewaartermijnen.
- Nieuwe modules (bijv. roosters, HACCP) worden extra modules in dezelfde applicatie.
- Afsplitsen blijft later mogelijk dankzij strikte modulegrenzen (§9.3).

### 9.2 Overzicht

```
┌──────────────── PWA (tablet/laptop zaak + browser beheerders/managers) ────────────────┐
│   Handboek          Registraties              Financieel dashboard     Beheer + AI     │
│   (alle rollen)     (medewerkers/managers)    (alleen beheerders)      (beheerders)    │
└────────────────────────────────────────┬────────────────────────────────────────────────┘
                                         │ HTTPS
┌──────────────────────────────── Backend (één applicatie) ───────────────────────────────┐
│  KERN: inloggen · apparaatkoppeling · 2FA · rollen/rechten · logboek · bewaartermijnen   │
│  Module Handboek │ Module Registraties │ Module Financieel │ Module AI-beheerassistent   │
│  Achtergrondtaken (cron): opschonen na bewaartermijn · (later) financiële import          │
└────────────────────────────────────────┬────────────────────────────────────────────────┘
            PostgreSQL (EU) met Row Level Security  +  bestandsopslag (EU)
                                         ▲                         │
              (later) kassasysteem/boekhouding via API            AI-API (alleen definities,
                                                                   geen persoonsgegevens)
```

### 9.3 Modulegrenzen

- Elke module heeft **eigen tabellen** (bij voorkeur eigen schema of tabel-prefix: `handboek_*`, `registratie_*`, `financieel_*`, `ai_*`).
- Modules gebruiken elkaar **niet direct**; ze gebruiken alleen de **kern** (gebruikers, vestigingen, rechten, logboek, bestanden).
- Uitzondering: Financieel mag **lezen** uit Registraties via een expliciet gedefinieerde view/functie (bijv. kasverschillen), niet via willekeurige query's.
- Alle vestigingsgebonden tabellen hebben `vestiging_id` (NULL = algemeen) en vallen onder Row Level Security.

### 9.4 Technische uitgangspunten

| Onderdeel | Keuze |
|---|---|
| Database | PostgreSQL, gehost in een EU-regio, met Row Level Security |
| Hosting | Beheerde dienst met EU-regio. Geen zelf beheerde servers. **Hosting-onafhankelijk bouwen**: alleen standaard PostgreSQL, S3-compatibele opslag en SMTP; app moet zowel als Docker-container als op Vercel kunnen draaien. Keuze: beslismoment vóór online test (§13.8). |
| Domein | Bereikbaar via een subdomein, bijv. `app.osbestellen.nl` (DNS-beheer nodig). **Technisch gescheiden** van de bestelwebsite. |
| Frontend | Eén webapplicatie, geïnstalleerd als **PWA**. Werkt op **pc en iPad** (Safari) en Android-tablets. Tablets in de zaak optioneel vergrendeld in kiosk-modus (MDM). Geen native app. |
| Inloggen | Op basis van **bewezen authenticatiebibliotheek** (Better Auth, §9.8) voor sessies, wachtwoorden, gebruikersnaam en MFA; onze specifieke regels (pincode, apparaatkoppeling, activatie) als uitbreiding daarop. Niet zelf cryptografie bouwen. |
| Bestanden | In de database (`handboek_bestand`), toegang via dezelfde vestigingsrechten (besloten 2026-12-23; was object-opslag). |
| Achtergrondtaken | Geplande taken (cron) voor opschonen en (later) imports. |
| Offline | **Niet** in v1 (open punt §13). Ontwerp zo dat het later kan. |
| Framework | Zie §9.8 (stack). |
| E-mail | EU-e-maildienst voor uitnodigingen en "wachtwoord vergeten" (alleen managers/beheerders). |

### 9.5 Omgevingen, code en back-ups

- **Drie omgevingen:** lokaal (ontwikkeling), **test** (staging) en **live** (productie). Elk met eigen database en eigen geheimen.
- Code in **Git**; geheimen (API-sleutels, wachtwoorden) nooit in de code of in Git, alleen in omgevingsvariabelen.
- **Database-migraties** via versiebeheerde migratiebestanden; nooit handmatig het live-schema aanpassen.
- **Automatische dagelijkse back-ups** van de live-database (EU), met minimaal 7 dagen terug; herstel minimaal één keer testen.
- Nieuwe versies eerst op test, daarna pas live.

### 9.6 Startgegevens (seed)

- Organisatie: **OS Steakhouse**.
- Vestigingen: `HHW` Heerhugowaard en `HEI` Heiloo (actief). Vestiging X wordt later door een beheerder toegevoegd.
- **2 beheerders.** Namen en e-mailadressen worden **niet** in de code of seedbestanden gezet, maar bij installatie via een eenmalig installatie-commando/-scherm ingevoerd. Zij ontvangen een uitnodiging om wachtwoord en 2FA in te stellen.
- Geen voorbeeldmedewerkers in de live-omgeving (alleen in lokaal/test, met duidelijk nep-namen).
- Registratieformulieren bij start: **Bestuurders- en voertuigregistratie** en **Kassatelling** (§10.2), elk pas gepubliceerd nadat Os de velden heeft bevestigd.
- Handboek: gevuld via de import van het bestaande handboek (§10.1.1), daarna beheer in de app.

### 9.7 Vormgeving en huisstijl

- **Merk:** OS Steakhouse. Logo: `assets/os-steakhouse-logo.png` (wit logo — stierenschedel boven de tekst "OS STEAKHOUSE" tussen twee lijnen — op donkere achtergrond).
- **Stijl:** donker, minimalistisch en rustig. Veel ruimte, weinig kleur, geen drukke elementen.
- **Kleuren (voorstel):**
  | Rol | Kleur |
  |---|---|
  | Achtergrond | `#131313` (exact het zwart van het logo; gewijzigd 2026-12-07) |
  | Vlakken/kaarten | `#1C1C1C` (hover/actief `#232323`) |
  | Randen/lijnen | `#2A2A2A` |
  | Tekst primair | `#F5F5F5` |
  | Tekst secundair | `#A3A3A3` |
  | Accent (knoppen, focus) | gebroken wit `#F5F5F5` met donkere tekst; één ingetogen warme accentkleur mag (bijv. `#B08D57` messing) — spaarzaam |
  | Fout / waarschuwing / succes | gedempt rood `#D9534F`, amber `#E0A43A`, groen `#4CAF7A` |
- **Contrast:** minimaal WCAG AA (4,5:1 voor tekst) — let hierop bij grijze tekst op donkere achtergrond.
- **Typografie:** strak schreefloos lettertype (bijv. Inter of systeemlettertype); koppen mogen in hoofdletters met wat letterafstand, passend bij het logo.
- **Tablet-first:** grote knoppen en invoervelden (minimaal 48 px hoog), groot numeriek toetsenblok voor de pincode, weinig stappen.
- **Inlogscherm:** logo gecentreerd boven, daaronder alleen naamveld + pincode/wachtwoord + knop "Inloggen".
- **Taal:** alles in het Nederlands, informeel-zakelijk ("je").
- Alleen donker thema in v1 (geen lichte modus).
- Logo: bij voorkeur ook een **SVG-versie** of hoge resolutie PNG aanleveren (huidige PNG is klein); favicon en PWA-iconen worden hiervan afgeleid.

### 9.8 Stack (technische voorkeur, §0.1)

| Laag | Keuze | Reden |
|---|---|---|
| Taal | **TypeScript** (strict) overal | Eén taal voor front- en backend; types vangen fouten van Claude Code vroeg af |
| Framework | **Next.js** (App Router, server components, server actions / route handlers) | Breedst ondersteund door AI-codeertools; front- en backend in één project |
| Database | **PostgreSQL 16+** | Relaties, Row Level Security |
| ORM / migraties | **Drizzle ORM** + drizzle-kit migraties | Typesafe, SQL-dicht, ondersteunt RLS-policies (`pgPolicy`) in het schema |
| Validatie | **Zod** | Eén schema voor formulieren, API-invoer, formulierdefinities én AI-tools |
| Inloggen | **Better Auth** (open source, draait in onze eigen app en database) met o.a. de plugins *username* en *two-factor* (TOTP), database-sessies en de Drizzle-adapter. Eigen regels (apparaatkoppeling, 2FA alleen buiten de zaak, en in M4 eventueel pincode/activatie) als **kleine eigen hooks** bovenop Better Auth. | Eis: **bewezen authenticatie** en MFA. Gebruik zoveel mogelijk wat Better Auth levert; eigen authenticatielogica minimaliseren. **M0 valideert** of Better Auth de eisen voor beheerders/managers ondersteunt; kan iets niet, dan eerst melden en samen beslissen. Geen eigen cryptografie. |
| UI | **Tailwind CSS** + **shadcn/ui** (donker thema) | Snel, consistent, goed bekend bij Claude Code |
| Rich text (handboek) | **Tiptap** (opslag als JSON) | Robuuste editor, gestructureerde opslag |
| Grafieken | Pas kiezen bij het financieel dashboard (§10.3) | — |
| Import handboek | Word → HTML → editorformaat met een bewezen conversiebibliotheek (bijv. *mammoth* voor .docx); Excel-tabellen via een bewezen spreadsheetbibliotheek | **Technische voorkeur**; nieuwe dependency eerst melden met reden (§10.1.1) |
| AI | **Niet vastgelegd.** Technologie en model worden gekozen bij de start van die uitbreiding (§11) | Voorkomt verouderde keuzes |
| Tests | **Vitest** (unit + integratie tegen echte Postgres) + **Playwright** (end-to-end: Chromium desktop, **WebKit iPad**, tablet-viewport) | RLS en rechten moeten tegen een echte database getest worden; app moet op pc en iPad werken |
| Lokale ontwikkeling | **Docker Compose** (Postgres + e-mail-testserver, bijv. Mailpit) | Iedereen dezelfde omgeving |
| Package manager | **pnpm**, Node.js LTS | |
| Hosting | **Voorkeur: Scalingo, Frankrijk** (2026-12-23, op naam van Os; definitief zodra Os het account opent). Eerder: (beslismoment vóór online test, §13.8). Opties: **A.** Scaleway Amsterdam (volledig Europese partij); **B.** Vercel Pro + Supabase Pro met EU-regio (Supabase alleen als Postgres + opslag, **niet** Supabase Auth); **C.** bestaande hostingpartij van de website (Blub Media), mits Node.js/Next.js, PostgreSQL en zelfstandig publiceren mogelijk zijn. | Code is hosting-onafhankelijk; tot de keuze alles lokaal (Docker). |
| Broncode | **Private Git-repository** onder beheer (account) van Os | Eigenaarschap en overdraagbaarheid (§9.9) |
| CI | GitHub Actions (lint, typecheck, tests bij elke push) | |

**Autorisatie-aanpak (twee lagen, bewust smal gehouden):**
- **Laag 1 — applicatiecode (volledig):** alle rechten (§4) worden server-side gecontroleerd op **één centrale plek** (bijv. `vereisRecht(...)`) vóór elke actie, in elke server action en route handler, ook bij bestandsdownloads.
- **Laag 2 — database (RLS, vangnet, smal):** RLS dwingt alleen af wat nooit mag lekken:
  1. **vestigingsafscherming** — rijen van een vestiging zijn alleen zichtbaar voor gebruikers met een rol op die vestiging of beheerders;
  2. **handboek schrijven alleen door beheerders**;
  3. registraties en versies zijn **append-only** (geen `UPDATE`/`DELETE` voor de app-rol).
  Overige regels (wie mag welke registratie inzien, delegatieplafond, enz.) staan **alleen** in laag 1. Dat houdt de policies klein en testbaar.
- De app verbindt met een database-rol **zonder** `SUPERUSER` en **zonder** `BYPASSRLS`. Migraties draaien met een aparte beheerrol. De **inlogtabellen van Better Auth** vallen buiten RLS en zijn alleen bereikbaar via de auth-laag.
- Elk verzoek draait databasewerk in een transactie die eerst `set_config('app.gebruiker_id', <id>, true)` zet (transactie-lokaal, veilig met connection pooling). Policies falen **dicht** als die waarde leeg is.
- **Eerst bewijzen, dan uitbouwen:** M0 bevat een autorisatieproef (één vestigingstabel, één actie, één bestandsdownload) met tests op UI-, API-, database- en bestandsniveau. Pas als die groen is, wordt het patroon in de rest van de app gebruikt. Blijkt het te complex of onbetrouwbaar, dan eerst melden en samen beslissen.

### 9.9 Eigenaarschap, continuïteit en overdracht

- **Eigenaarschap:** broncode, domein, hosting-, database-, e-mail- en AI-accounts staan op naam/onder controle van Os. Geen persoonlijke accounts van de bouwer als enige toegang.
- **Exporteerbaar:** beheerders kunnen alle gegevens exporteren (handboek incl. bijlagen, formulieren, registraties als CSV/JSON, gebruikers zonder geheimen). Plus een volledige database-dump via documentatie.
- **Zelfstandig beheer, met grenzen:** eigenaren beheren handboekteksten en eenvoudige formuliervelden, labels en keuzelijsten **zonder code**. **Rekensystematiek, workflow (bijv. goedkeuringsstappen) en rechten wijzigen alleen via een technisch geteste aanpassing** (code + tests), niet via de beheeromgeving of de AI-assistent.
- **Continuïteit:** gescheiden test en productie, automatische back-ups, **aantoonbare hersteltest** vóór livegang, en documentatie voor een opvolgende ontwikkelaar.
- **Vanaf dag 1:** de Git-repository staat vanaf de eerste commit in een account/organisatie van Os (niet pas bij livegang).
- **Technisch onderhoud (harde eis vóór livegang):** "zelfstandig beheren" betekent dat Os **inhoud en instellingen** zonder ontwikkelaar beheert. Beveiligingsupdates, bijgewerkte afhankelijkheden, storingen en hostingbeheer vragen wél technische kennis. Vóór livegang ligt vast **wie** dat doet, hoe vaak (bijv. maandelijkse updatecontrole) en wie bij een storing wordt gebeld (§13.16).
- **Hersteldoelen (harde eis vóór livegang):** Os bepaalt hoeveel gegevens maximaal verloren mogen gaan (RPO, bijv. 24 uur) en hoe snel de app weer moet werken (RTO, bijv. 1 werkdag); de back-up- en hostingkeuze moet dat aantoonbaar halen.
- **Projectdocumentatie (licht houden):** `CLAUDE.md`, `docs/SPEC.md`, `docs/BESLUITEN.md` (besluitenregister: datum, besluit, reden), `docs/mijlpalen/*` (doel, gebruikersstroom, acceptatie), `docs/BEHEER.md` (back-up/herstel, deploy, accounts, contactpersonen) en een compact ontwikkellogboek in `docs/LOGBOEK.md` (één regel per afgeronde taak). Geen uitgebreide rapportage per kleine wijziging.

---

## 10. Modules

### 10.1 Handboek

Doel: algemene en vestigingsspecifieke informatie (werkinstructies, huisregels, procedures).

- **Pagina's** met `vestiging_id` (NULL = algemeen), ingedeeld in **hoofdstukken**.
- *(Herzien 2026-12-30: linkerkolom met secties, opent op de Leeswijzer, een startpagina per sectie; wijzigen en concepten alleen in Beheer.)* **Navigatie met tegels:** de handboek-startpagina toont de hoofdstukken als grote tegels; binnen een hoofdstuk een lijst pagina's; op elke pagina een kruimelpad en vorige/volgende-navigatie.
- **Vaste hoofdstukindeling:** de door Os vastgestelde hoofdstukstructuur is leidend. Beheerders leggen die eenmalig vast (volgorde, namen, optioneel icoon per tegel); de structuur wordt later aangeleverd (§13.13).
- **Rechten (gewijzigd 2026-12-07):** **beheerders** wijzigen alle handboekinhoud: algemeen en elke vestiging. Een **vestigingsmanager** wijzigt alleen de **vestigingspagina's van de eigen vestiging**; algemene pagina's en andere vestigingen blijven alleen-lezen, ook via API niet te omzeilen. Medewerkers lezen alleen. Uitwerking (besloten 2026-12-14, §13.22): de manager maakt eigen vestigingspagina's aan, wijzigt, publiceert en zet versies terug zonder goedkeuring van een beheerder; pagina's verwijderen en terugzetten doet alleen de beheerder (besloten 2026-12-14); hoofdstukken (aanmaken, hernoemen, volgorde, icoon, archiveren), de volgorde van pagina's en de import blijven alleen voor beheerders. Bekijken volgens §4.
- **Alleen door Os goedgekeurde instructies worden gepubliceerd**; onbevestigde teksten blijven concept.
- **Rich-text-editor** met koppen, lijsten, afbeeldingen, links, tabellen.
- **Bijlagen** (pdf, afbeeldingen) in EU-opslag.
- **Versiebeheer:** elke opslag = nieuwe versie (wie, wanneer). Oude versie inzien en terugzetten mogelijk. Je kunt aantonen wat er op een datum stond.
- **Status:** concept / gepubliceerd. Alleen gepubliceerde pagina's zijn zichtbaar voor managers en medewerkers.
- **Herkenbaarheid:** in lijsten en op elke pagina is direct zichtbaar of iets **Algemeen** of **vestigingsspecifiek** is (label met vestigingsnaam).
- **Zoeken** binnen het handboek (binnen het eigen bereik).
- **Afvinkbare lijsten** (openings-, sluitlijsten e.d.) horen bij **Taken & checklists** (§10.5); het handboek beschrijft *hoe* iets moet. Welke inhoud in welk onderdeel komt, bepaalt Os bij het aanleveren van de Word-documenten (§13.24).
- **Geen extern CMS** (geen apart inlog/rechtensysteem).
- **Start:** geen voorbeeldinhoud. De inhoud komt uit de import van het bestaande handboek (§10.1.1). Zolang er niets gepubliceerd is: nette lege staat ("Het handboek wordt nog gevuld").

Datamodel (concept):
```
handboek_hoofdstuk  id, naam, omschrijving, icoon, volgorde, gearchiveerd   -- organisatiebreed, vaste indeling
handboek_pagina      id, hoofdstuk_id, vestiging_id (NULL=algemeen), titel, volgorde, status,
                     huidige_versie_id, aangemaakt_door, aangemaakt_op
handboek_versie      id, pagina_id, versienummer, inhoud (rich text/JSON), gewijzigd_door,
                     gewijzigd_op, bron ('handmatig' | 'import' | 'ai')
handboek_bijlage     id, pagina_id, bestand_pad, bestandsnaam, mime_type, geupload_door, geupload_op
```

#### 10.1.1 Import van bestaande Word- en Excel-documenten

**Doel:** het bestaande handboek (Word, deels Excel) betrouwbaar overzetten, met behoud van hoofdstukstructuur, tabellen en afbeeldingen. Daarna gebeurt beheer **in de app**; een nieuwe Word-versie opnieuw importeren kan (zie punt 6).

**Herkenning in het brondocument (gewijzigd 2026-12-07, zie BESLUITEN):**
- **Kop 1** = hoofdstuk, **Kop 2** = pagina, **Kop 3** en lager = tussenkop binnen de pagina (Word-stijlen, niet alleen vette tekst).
- **Vestiging uit de kop:** staat de naam van één vestiging (zoals in de app, bijv. "Heiloo") in een kop, dan geldt dat onderdeel alleen voor die vestiging; geen vestigingsnaam = algemeen. Twee vestigingen in één kop of een onduidelijke aanduiding = signalering. Een vestigingsnaam in de lopende tekst telt niet.
- Een Kop 3 met een vestigingsnaam onder een algemene Kop 2 wordt een eigen vestigingspagina, direct na die pagina. Tekst direct onder een Kop 1 wordt een eerste pagina met de naam van het hoofdstuk. Lege secties worden als lege pagina geïmporteerd.
- Gebruikers voeren nooit codes of ID's in; de app onthoudt zelf welke sectie bij welke pagina hoort.

**Werking:**
1. Beheerder uploadt een Word-document → de app toont een **importvoorbeeld**: per pagina hoofdstuk, titel, vestiging en wat er gebeurt (nieuw, gewijzigd, verplaatst, ongewijzigd, conflict, twijfel, verdwenen).
2. **Signaleringen** in een controlelijst, nooit stil opgelost: onduidelijke vestiging, pagina zonder hoofdstuk, dubbele titel binnen hetzelfde hoofdstuk en bereik, redactienotities (`<<…>>`), opmaakresten, niet-ondersteunde elementen (bijv. afbeeldingsformaten).
3. Twijfelgevallen en onduidelijke vestigingen vragen een keuze van de beheerder; of hij past het document aan en uploadt opnieuw.
4. Bevestigen → nieuwe pagina's en gewijzigde inhoud worden **conceptversies** (bron `import`, met bestandsnaam en tijdstip), in één transactie: mislukt er iets, dan verandert er niets. Afbeeldingen gaan naar de bestandsopslag.
5. Algemene inhoud wordt **één keer** opgeslagen; de import maakt geen kopieën per vestiging.
6. **Opnieuw importeren werkt bestaande pagina's bij** in plaats van ze dubbel toe te voegen: een nieuwe conceptversie, de gepubliceerde tekst blijft tot publicatie staan. Pagina's die sinds de vorige import in de app zijn gewijzigd zijn een conflict (standaard overslaan). Verdwenen secties worden alleen gemeld; er wordt niets gearchiveerd of verwijderd.
7. Na de import kan de beheerder **de hele import in één keer publiceren** (lege en intussen gewijzigde pagina's worden overgeslagen).
8. Elke bevestigde import wordt vastgelegd (bestand, wie, wanneer, aantallen).

Excel-import valt buiten deze stap (eerst alleen het Word-handboek).

**Acceptatiecriteria (importproef met het echte handboek, M2):**
- [ ] Alle hoofdstukken en pagina's uit het document staan in de app, in dezelfde volgorde.
- [ ] Tabellen, opsommingen, koppen en afbeeldingen zijn behouden en leesbaar op iPad; afwijkingen staan in de controlelijst.
- [ ] Elke pagina heeft het juiste bereik (vestiging uit de kop), of stond in de controlelijst en is door de beheerder toegewezen.
- [ ] Opnieuw importeren van hetzelfde document maakt geen dubbele pagina's; een gewijzigde sectie wordt een nieuwe conceptversie.
- [ ] Algemene inhoud staat er één keer in; een manager van HHW ziet algemene + HHW-pagina's, geen HEI.
- [ ] Openingslijsten, sluitlijsten en dagkaarten zijn terug te vinden binnen 3 klikken of via zoeken.
- [ ] Robert of Klaas kan daarna een geïmporteerde pagina wijzigen en publiceren zonder Word.

### 10.2 Registraties

> **Gebouwd in M3 (2026-12-07) — gaat voor waar het hieronder afwijkt.** Bron: het registratiedocument van Os en de antwoorden van de eigenaar (zie `BESLUITEN.md`).
> - Twee registraties per vestiging: **FOH-logboek** (basis = Heiloo-versie; bevat ook de bestuurders- en voertuigregistratie, die apart vervalt) en **Kastelling** (eigen formulier en rekenwijze voor Heiloo en Heerhugowaard, letterlijk overgenomen).
> - Navigatie (herzien 2026-12-30): linkerkolom met de formulieren; wie meer vestigingen heeft wisselt bovenaan die kolom. Server-side afgedwongen.
> - **Eén registratie per formulier, vestiging en dag.** De invoer wordt **automatisch bewaard** als concept (wijzigbaar, herzien 2026-12-30); daarna "Afronden" via een paneel onderin (onveranderbaar). Werken twee mensen tegelijk, dan voegt de app hun velden samen; bij hetzelfde veld kiest de invuller. Er wordt nooit stil iets overschreven. Correctie = nieuwe versie met verplichte reden.
> - Invullen: managers en beheerders (§13.18). Bewaren: voorlopig onbeperkt (§13.11).
> - **Formulieren aanpassen** in de app: beheerder alles, vestigingsmanager de formulieren van de eigen vestiging (velden en secties toevoegen, wijzigen, verplaatsen, lijsten zoals voertuigen bijhouden, nieuw formulier zonder berekening). Velden die in een berekening zitten zijn vergrendeld. Publiceren = nieuwe formulierversie; eerdere registraties houden hun versie. Wordt een formulier gepubliceerd terwijl iemand invult, dan blijft bewaren mogelijk, maar afronden pas na opnieuw laden.
> - Berekeningen per rekenmodel in code met tests (`src/modules/registraties/rekenen.ts`).
> - Verwijzingen in het handboek naar een registratie (op naam, ook oude namen) worden bij het tonen gekoppeld aan het formulier van de vestiging van de lezer (ook naar Taken & checklists). **Op algemene pagina's staat geen vestiging in de regel** ("Verwijzing: Taken & checklists → Dagkaarten keuken"): de app opent de lijst van de eigen vestiging, bij meer vestigingen één regel per vestiging. Heeft de lezer die lijst niet (of is hij verborgen), dan verschijnt de regel niet; wie de pagina mag wijzigen ziet hem als gewone tekst. Eén naam mag voor meer lijsten staan (alias); dan staan de echte lijstnamen er.
> - Nog niet gebouwd: Word-import van formulieren (fase 2), `managers_mogen_raadplegen`, foto, datum/tijd-velden, medewerkers als keuzelijst (§13.25).

Doel: de twee concrete registraties van Os betrouwbaar vastleggen, terugvinden en herleidbaar corrigeren. Uitbreiden naar meer soorten (bijv. HACCP, schoonmaak) moet later kunnen **zonder herbouw**, maar wordt nu niet gebouwd.

**Proces — vast te stellen door Os vóór bouw (§13.15, §13.18):**

| Vraag | Bestuurders-/voertuigregistratie | Kassatelling |
|---|---|---|
| Wie vult in? | *aanname: bezorger of manager* | *aanname: manager of dienstleider* |
| Op welk apparaat? | *aanname: zaaktablet* | *aanname: zaaktablet of pc* |
| Wie controleert/corrigeert? | Manager eigen vestiging, beheerder (vastgesteld) | Manager eigen vestiging, beheerder (vastgesteld) |
| Goedkeuring nodig? | Nee (vastgesteld) | *open* |
| Managers mogen raadplegen? | Ja (instelbaar) | Ja (instelbaar) |

Zolang "wie vult in" niet bevestigd is, vullen **managers en beheerders** in (M3). Medewerkers alleen na bevestiging van M4.

**Gedeelde basis (vast, in code):**
- Elk formulier heeft een **definitie** (velden, types, validatie) die in code wordt vastgelegd en gevalideerd met Zod; elke gepubliceerde wijziging = nieuwe **formulierversie**. Een registratie verwijst altijd naar de versie waarmee ze is ingevuld.
- **Registraties zijn onveranderbaar.** Nooit overschrijven of verwijderen via de app. Correctie = **nieuwe versie** die verwijst naar de vorige, met verplichte reden, wie en wanneer. Oude versies blijven leesbaar.
- Automatisch vastgelegd: invuller, vestiging, apparaat (indien gekoppeld), tijdstip, formulierversie.
- Afscherming per vestiging (RLS) en `managers_mogen_raadplegen` per formulier.
- **Terugvinden:** managers/beheerders zoeken en filteren per vestiging, dag/periode, formulier, bestuurder en voertuig. Detail toont correctiegeschiedenis.
- Bedragen in **centen** (gehele getallen), nooit als zwevendekommagetal.
- Berekeningen (bijv. totaal van een telling) staan **in code met tests**, niet in de beheeromgeving.
- Veldtypes alleen wat de twee formulieren nodig hebben: tekst, lange tekst, getal, bedrag, datum, tijd, keuzelijst, foto, voertuig (uit lijst), medewerker/persoon (uit lijst). Nieuwe types = ontwikkelstap.

**Wat Robert en Klaas zelf kunnen aanpassen (beheeromgeving, zonder code):**
- Labels en toelichtingen van velden, volgorde van velden.
- Keuzelijsten (bijv. diensten, schadesoorten) en de **voertuigenlijst** per vestiging.
- Optionele velden tonen/verbergen; verplicht ja/nee voor velden die niet in een berekening zitten.
- Per formulier: geldig voor welke vestigingen, `managers_mogen_raadplegen`, bewaartermijn.
- Wijzigingen gaan als concept → voorbeeld → publiceren (nieuwe versie).

**Niet in de beheeromgeving (alleen via code + tests):** nieuwe formulieren, nieuwe veldtypes, berekeningen, goedkeuringsstappen, rechten. Een generieke formulierbouwer is een latere uitbreiding (§12).

**Bestuurders- en voertuigregistratie (voorstel, te bevestigen door Os)**
- Velden: **bestuurder** (persoon uit lijst; dit is iets anders dan de invuller), voertuig (uit lijst), datum, begintijd, eindtijd, kilometerstand begin/eind, opmerkingen/schade, foto (optioneel).
- Doel: per vestiging per dag terugvinden wie met welk voertuig reed (toewijzen boetes/schade).
- Controle: km eind ≥ km begin; eindtijd na begintijd (tenzij over middernacht — Os bevestigt).
- AVG: persoonsgegevens; doel vastleggen, medewerkers informeren, bewaartermijn (voorstel 24 maanden, juridisch te toetsen).
- *Open:* staan bestuurders als account in de app, of is het een eenvoudige namenlijst die de manager bijhoudt? Volgt uit §13.18.

**Kassatelling — te bevestigen door Os (§13.15)**
Uitgangspunt: een eerste versie die het **werkelijke** proces ondersteunt; geen financieel systeem. Niets verzinnen; dit wordt vóór M3 uitgevraagd met het prototype van Vince en de huidige praktijk:
1. Wordt er per **munt- en biljetsoort** geteld? (Zo ja: aantallen per soort → automatisch totaal; dit is eenvoudig en wordt dan in v1 gebouwd.)
2. Is er een **verwacht bedrag** (kassastaat, wisselgeld/kasvoorraad)? Waar komt het vandaan — handmatig overnemen of later uit het kassasysteem?
3. Wordt het **verschil** berekend en vanaf welk bedrag moet een reden worden ingevuld?
4. Is er **controle of goedkeuring** door een tweede persoon? Wie?
5. Per **dienst** of per **dag**, per kassa/lade of per vestiging?
6. Wat gebeurt er na de telling (afstorting, kluis, envelopnummer)?
7. Welke velden uit het prototype van Vince moeten blijven, welke niet?

Tot bevestiging: de kassatelling wordt **niet gebouwd**; M3 begint met de bestuurders-/voertuigregistratie.

Datamodel (concept, indicatief):
```
registratie_formulier        id, code (vast, bijv. 'autogebruik'), naam, status, geldig_voor,
                             managers_mogen_raadplegen, huidige_versie_id, bewaartermijn_maanden
registratie_formulier_versie id, formulier_id, versienummer, instellingen (JSON: labels, volgorde,
                             keuzelijsten, zichtbaarheid), gepubliceerd_door, gepubliceerd_op
registratie                  id, formulier_versie_id, vestiging_id, ingevuld_door, apparaat_id,
                             ingevuld_op, waarden (JSON, gevalideerd), vorige_versie_id, correctie_reden
voertuig                     id, vestiging_id, kenteken, omschrijving, actief
```

### 10.3 Financieel dashboard (vervolguitbreiding)

Doel: financieel overzicht voor beheerders, per vestiging en totaal. **Niet in de eerste oplevering.**

Vaststaande uitgangspunten:
- Alleen `financieel.bekijken` (beheerders); apart afgeschermd.
- Cijfers komen uit **vast gedefinieerde, geteste kengetallen**; geen vrije SQL door gebruikers of AI.
- Bron: eigen registratiedata en later kassa-/boekhouddata via een import (kassasysteem nog niet gekozen, §13.7).

Technische uitwerking (grafiekbibliotheek, widgetmodel, importwijze) wordt bepaald bij de start van deze uitbreiding.

### 10.4 Startscherm en snelkoppelingen

- Na inloggen: startscherm op één middenas (besluit 2026-12-07, variant 3 in `docs/ontwerp/startpagina-voorstel-2.html`): het **logo**, een **persoonlijke begroeting** op het tijdstip in Nederland (Goedemorgen 5–12, Goedemiddag 12–18, anders Goedenavond, met de voornaam), de knop **Inklokken** (zwart met gouden rand, opent Nostradamus in een nieuw tabblad), de kop "Wat wil je doen?" en de hoofdonderdelen in een **2×2-raster** met gecentreerde inhoud: Handboek, Taken & checklists, Registraties en voor beheerders het Financieel dashboard (een manager heeft drie onderdelen; Registraties loopt dan over de volle breedte).
- **Beheer** is geen kaart maar een **tekstknop rechtsboven** naast het account, voor iedereen die iets mag beheren (besloten 2026-12-23: geen tandwiel). Dezelfde knop staat op de overzichten van Handboek, Taken & checklists en Registraties en opent daar het beheer van dat onderdeel; de beheerpagina toont per rol alleen wat die rol mag.
- **Snelkoppelingen naar externe systemen:** voorlopig alleen Nostradamus, als de knop Inklokken. Komen er meer, dan eerst een plek ontwerpen. Nostradamus heeft **geen integratie**.
- **Geen integratie met Nostradamus**: geen gegevensuitwisseling, geen gedeelde login. Alleen een link.
- Alleen `https://`-links toegestaan.

### 10.5 Taken & checklists (besloten 2026-12-07, herzien 2026-12-09)

Doel: terugkerende werkzaamheden (openings- en sluitlijsten, dag-MEP, productie, uithalen, bestellen, inventarisatie) uitvoeren, afvinken en afronden, en later terugvinden. Voor de gebruiker een **eigen onderdeel** met eigen tegel; technisch een **soort registratie** binnen de module Registraties (zelfde basis: formulier → versie → onveranderbare registratie, §10.2). Geen apart taakbeheersysteem. Ontwerp: `docs/ontwerp/taken-checklists-voorstel.html` (v3 na UX-toets, goedgekeurd 2026-12-09).

**Inhoud.** Bron per vestiging: het Word-importdocument van Os (Heiloo: `Os_Steakhouse_Taken_checklists_Heiloo_import_herzien.docx`, formaat OS-WORD-1; Heerhugowaard volgt met dezelfde structuur en eigen inhoud). Inhoud **letterlijk** overnemen, ook vermoedelijke fouten en teksten als "X", "? dozen", "voldoende", "checken"; corrigeren doet de manager of beheerder later in de app. Oude statusmarkeringen van papier ("JA", "nog niet", vooraf ingevulde bestelaantallen) worden **niet** overgenomen. De telefonische aannamelijst valt buiten dit onderdeel.

**Lijsttypes** (vast in code; geen vrije formulierbouwer):
| Type | Per regel vast (alleen in beheer te wijzigen) | Per uitvoering in te vullen |
|---|---|---|
| Checklist | taaktekst | vinkje |
| Hoeveelhedenlijst | product + hoeveelheid/norm (tekst, bijv. "½ doorzichtige bak") | vinkje |
| Bestellijst | product + "Nodig" (norm, tekst) | "Bestel" (korte tekst; gemengde eenheden, niets berekend) |
| Dagkaart | groepen, elk een checklist, hoeveelhedenlijst of bestellijst | zoals het type van de groep |
| Inventarisatielijst | product + "Totaal nodig" | Voorraad (getal), Te pompen, Gedaan (vinkje) |

Bij elke lijst: optionele **instructie** (vaste tekst) en onder elke uitvoering een optioneel veld **Toelichting** (lange tekst). Voorwaardelijke taken ("indien nodig") hebben één vinkje, geen status "niet nodig".

**Weeklijst.** Een lijst wordt **één keer per vestiging** beheerd, niet per weekdag: per regel staan de normen per weekdag (ma–zo) en op welke dagen de regel geldt (bijv. "Oven delen (ZA+ZO)" alleen za en zo). Alle verschillen per weekdag uit de bron blijven bewaard. Een lege norm betekent "norm ontbreekt", **nooit** nul en niet automatisch "niets nodig"; de app toont dan bij die regel en op het overzicht een waarschuwing die **alleen managers en beheerders** zien. Lijsten waarin normen ontbreken (bijv. FOH-MEP Heiloo) blijven gewoon zichtbaar en worden niet als volledig gemarkeerd.

**Groepen en dagkaart** (besloten 2026-12-23). Een lijst mag groepen hebben, elk met een eigen kop, optioneel nummers en een vaste tekst eronder, en een plek: blad 1–4, links of rechts. Zo staat hij op tablet, computer en print als het papieren blad; op de telefoon onder elkaar. Het lijsttype **Dagkaart** combineert groepen van een eigen soort (checklist, hoeveelheden of bestel), elk met eigen normkop en "voor morgen". Elk papieren blad is een eigen kaart, met de indeling van "Dagkaarten keuken" uit het brondocument: Heiloo **Dagkaart MEP en taken** (Dag MEP, Productiewerkzaamheden, Uithalen, Taken van vandaag) en **Dagkaart bestellen** (per leverancier); Heerhugowaard alleen **Dagkaart MEP en taken** (Dag MEP, Sluitlijst van elke dag, Avond MEP, Uithaal lijst, Schoonmaak taken). "Te bestellen" heeft een kopieerknop per leverancier. Een groep zonder normen op een dag geeft een eigen melding, met "Leeg is juist" per groep. Groepen zijn te wijzigen in de weeklijst-editor.

**Dagkaart en doeldag.** Een lijst wordt uitgevoerd op de dag van zijn **dagkaart**: de dagkaart van woensdag vul je op woensdag in. Keuken-uithalen en bestellen zijn wel bedoeld **voor morgen** (levering de volgende dag); de app vermeldt dan "voor morgen (dag)", maar gebruikt de normen van de dagkaart van **vandaag** — er wordt niets verschoven. De kolommen in de weeklijst zijn de dagkaarten (ma–zo). Het importdeel van het Heiloo-document schuift bestellen en uithalen ten onrechte één dag op; de bronbijlage is leidend. **Lege dagkaart:** heeft een lijst op een dag helemaal geen normen (Heiloo: bestellen op maandag, woensdag en zaterdag), dan blijft de lijst beschikbaar met lege normen en zien managers en beheerders de melding "Dagkaart leeg". In de weeklijst vullen zij de normen aan of bevestigen zij "Leeg is juist"; daarna verdwijnt de melding.

**Berekening.** Alleen de sauzen-inventarisatie: Te pompen = max(0, Totaal nodig − Voorraad), in dezelfde eenheid, en alleen als de norm een eenduidig getal met eenheid is ("12 kratten"); anders (bijv. "1 krat ruim vol") vult de gebruiker Te pompen zelf in. In code met tests, zoals de andere rekenmodellen. Bestellijsten rekenen niets uit en versturen niets.

**Navigatie.** Beheerder: eerst vestiging kiezen; manager en medewerker direct naar de eigen vestiging. Het overzicht opent op **vandaag** (met ‹ › naar andere dagen; die zijn **alleen te bekijken**), met tabbladen **Front of house / Keuken** (met het aantal open lijsten), en de lijsten in de volgorde van de dienst gegroepeerd per moment (opening, overdag, sluiting). Per lijst één voortgangsindicator (bijv. 4/11) en wie hem het laatst bijwerkte; meerdere bestellijsten staan samen in één groep; afgeronde lijsten zakken compact naar onderen.

**Uitvoeren.** Elke uitvoering begint **leeg** (alle vinkjes uit, invoervelden leeg); alleen vaste teksten, instructies en normen staan er. Normen zijn tijdens het uitvoeren **niet** te wijzigen. Alleen de lijsten van **vandaag** zijn in te vullen. Elke wijziging (vinkje, invoer) wordt **direct automatisch bewaard** in het concept, per regel, zodat collega's op andere apparaten elkaar niet overschrijven; bij een afgevinkte regel staat wie en hoe laat. Afronden is een bewuste stap: een paneel noemt de open regels en vraagt om een optionele toelichting; afronden met open punten mag. Verder **zoals bij Registraties** (§10.2): één registratie per lijst, vestiging en werkdatum; afgerond = onveranderbaar; correctie (manager/beheerder) = nieuwe versie met verplichte reden. Hulpmiddelen: voortgang bovenaan, "Alleen open tonen", bij bestellijsten een samenvatting "Te bestellen" met kopieerknop; geen "alles afvinken".

**Vastgelegd.** Lijstversie (met de normen van die versie), vestiging, werkdatum, uitvoerder, tijdstip, ingevulde waarden en toelichting. Een wijziging aan een lijst verandert eerder ingevulde lijsten niet.

**Beheren** (beheeromgeving, weeklijst-editor): beheerder alle vestigingen (en algemeen); **vestigingsmanager alleen lijsten van de eigen vestiging** — aanmaken, wijzigen, publiceren, archiveren zonder goedkeuring (§13.23) — nooit algemene of andere vestigingen, ook niet via API of SQL. Wijzigen = concept → publiceren = nieuwe versie.

**Uitvoerders.** Managers en beheerders; **medewerkers ook** (besloten 2026-12-09). Medewerkers kunnen pas inloggen na M4 (medewerkeraccounts); zij zien alleen de lijsten van vandaag en mogen afronden; de precieze rechtenindeling volgt later (§13.27). Medewerkers wijzigen nooit lijstdefinities, teksten of normen.

**Printen.** Bij elke lijst een knop **Printen**: een A4-printweergave (browserprint, ook "Opslaan als PDF"; geen extra dependency) in de vorm van de oorspronkelijke papieren lijst — zelfde titel, volgorde, nummering en instructies — met de **actuele** teksten en normen voor de gekozen dag. Keuze **leeg** (om met de hand in te vullen) of **zoals ingevuld** (concept of afgeronde registratie, met uitvoerder en tijdstip). Wat op papier wordt ingevuld komt niet automatisch in de app. Geen exacte nabootsing van de Word-opmaak (kleuren, samengevoegde dagkaarten).

**Word-import (later).** Een herbruikbare import van het formaat OS-WORD-1 wordt later gebouwd. Nu al: elke regel bewaart zijn **bron-ID's** (Lijst-ID per weekdag + Regel-ID, bijv. `HEI-WO-KEU-BEST-NTM/R001`), zodat een herimport dezelfde regels herkent, verschillen eerst toont en niets stil verwijdert. De eerste import van Heiloo gebeurt eenmalig vanuit dit document.

**Terugvinden:** filteren op vestiging, datum/periode en lijst; manager alleen eigen vestiging. **Bewaren:** voorlopig onbeperkt (§13.11).

**Niet bouwen:** planning, herinneringen of "te laat"-signalering, toewijzen aan personen, automatisch bestellen of mailen, berekeningen buiten de sauzen-inventarisatie, de telefonische aannamelijst.

Datamodel (gebouwd): `registratie_formulier.soort` (`formulier` | `taak`) en `volgorde`; lijsttype, afdeling, moment, "voor morgen", instructie, normkolom, dagen van de lijst, "Leeg is juist" per dag en de regels (normen per dagkaart, dagen per regel, bron-ID's) staan in `registratie_formulier_versie.definitie` (Zod: `src/modules/registraties/taken.ts`); `registratie.waarden` bevat per regel de invoer met wie/wanneer en de toelichting; `registratie.uitkomsten` de voortgang en (sauzen) het berekende Te pompen. Rechten: voorlopig die van Registraties (managers en beheerders).

---

## 11. AI-beheerassistent (vervolguitbreiding)

**Niet in de eerste oplevering.** Dit hoofdstuk legt alleen het **doel en de spelregels** vast. Technologie, model, aanbieder en de precieze acties worden gekozen bij de start van deze uitbreiding.

### 11.1 Doel
Beheerders kunnen via een chat (typen, dicteren of document uploaden) wijzigingen laten **voorbereiden** in handboekpagina's, formulierinstellingen en (later) dashboardindeling. De AI stelt verduidelijkende vragen en doet voorstellen.

### 11.2 Spelregels (harde eisen voor elke toekomstige uitwerking)
1. **De AI maakt alleen concepten.** Publiceren doet altijd een beheerder, na een voorbeeld en een overzicht van wat er verandert.
2. De AI wijzigt nooit zelf code of de database; alleen via een **vaste, beperkte set acties** die de backend opnieuw valideert (schema, rechten, bedrijfsregels).
3. De AI kan nooit meer dan de ingelogde beheerder mag, en **nooit** rekensystematiek, workflow of rechten wijzigen (§9.9).
4. **Privacy:** naar een AI-dienst gaan nooit registraties, personeelsgegevens of inloggegevens. Waarschuw bij document-upload dat de inhoud naar de AI-aanbieder gaat. Aanbieder met EU-verwerkersovereenkomst.
5. Gesprekken, voorgestelde acties en publicaties worden gelogd en zijn herleidbaar.
6. **De app werkt volledig zonder AI**; handmatige editors blijven altijd beschikbaar. Geen AI-sleutel = assistent uit.
7. **Onafhankelijk van één AI-leverancier:** de koppeling zit achter één interne interface, zodat de aanbieder vervangbaar is.
8. **EU AI Act art. 4 (AI-geletterdheid):** beheerders krijgen een korte instructie vóór gebruik; vastleggen dat dit gebeurd is.

---

## 12. Mijlpalen

We bouwen in **kleine, complete gebruikersstromen** die Os vroeg kan zien en beoordelen. Infrastructuur groeit mee met de stroom die hem nodig heeft. Beveiligingseisen en "mag wel / mag niet"-tests gelden **in elke mijlpaal**. Elke mijlpaal heeft een bestand in `docs/mijlpalen/` met doel, gebruikersstroom, randvoorwaarden en acceptatie — geen voorgeschreven takenlijst.

**Eerste oplevering:**

| Mijlpaal | Inhoud | Klaar wanneer |
|---|---|---|
| **M0. Basis + autorisatieproef** | Project, lokale database, test-infrastructuur, CI, huisstijl; Better Auth voor beheerder (wachtwoord + TOTP); één vestigingstabel met RLS, één actie, één bestandsdownload | Autorisatie aantoonbaar sluitend op UI-, API-, database- en bestandsniveau; Git-repo onder Os |
| **M1. Handboek beheren** | Stroom: eigenaar logt in → opent pagina → wijzigt → slaat op → manager ziet alleen gepubliceerde, toegestane inhoud → eigenaar herstelt oude versie. Plus managerlogin, gebruikers- en vestigingsbeheer, logboek, startscherm met snelkoppelingen | Stroom werkt end-to-end op pc en iPad; manager kan niets wijzigen, ook niet via API |
| **M2. Handboek importeren** | Importproef met het echte handboek (§10.1.1), zoeken, bijlagen, export | Acceptatiecriteria §10.1.1 gehaald met echte documenten |
| **M3. Registraties** | Registratiebasis met checklists (§10.5) als eerste soort; bestuurders-/voertuigregistratie; kassatelling zodra Os het proces heeft bevestigd; terugvinden, correcties, beperkte formulierinstellingen | Registraties onveranderbaar, herleidbaar gecorrigeerd en per vestiging afgeschermd |
| **M4. Medewerkers / vestigingstablet** | **Alleen na besluit van Os** (§13.18–13.19): apparaatkoppeling en de gekozen variant uit §6.1.1 | Gekozen variant werkt snel op de zaaktablet; restrisico vastgelegd |
| **M5. Online test, livegang, overdracht** | Hostingkeuze, test- en productieomgeving, gebruikerstests (§12.2), back-up/hersteltest, export, onderhoudsafspraken, documentatie | Opleveringscontrole (§12.1) volledig groen |

**Vervolguitbreidingen (na livegang, opnieuw uit te werken bij start):** financieel dashboard (§10.3), AI-beheerassistent (§11), generieke formulierbouwer, uitgebreide kassatelling, kassa-/boekhoudkoppeling, offline.

Volgorde: M0 → M1 eerst. M2 en M3 mogen daarna in de volgorde die het beste past bij wat Os heeft aangeleverd. M4 alleen na besluit. M5 als laatste.

### 12.1 Opleveringscontrole eerste oplevering

- [ ] Managers (en eventueel medewerkers) kunnen **geen handboekinhoud wijzigen**, ook niet via directe API-verzoeken of databasequeries.
- [ ] Gebruikers zien nooit gegevens of bestanden van een vestiging waarvoor ze niet bevoegd zijn (getest op UI, API, database, downloads).
- [ ] Eigenaren kunnen teksten aanpassen, publiceren en **eerdere versies herstellen**.
- [ ] Het bestaande handboek is geïmporteerd volgens §10.1.1.
- [ ] Registraties worden correct opgeslagen, teruggevonden en **per vestiging afgeschermd**; correcties zijn herleidbaar.
- [ ] Berekeningen (voor zover aanwezig) zijn getest.
- [ ] **Back-up is daadwerkelijk teruggezet** (hersteltest gedocumenteerd); hersteldoelen vastgelegd en gehaald.
- [ ] **Volledige export** van gegevens en documenten getest.
- [ ] De app werkt op **pc en iPad**; gebruikerstests (§12.2) geslaagd.
- [ ] MFA voor eigenaren werkt.
- [ ] Accounts (Git, hosting, database, domein, e-mail) staan onder beheer van Os.
- [ ] Technisch onderhoud en aanspreekpunt zijn vastgelegd (§9.9).
- [ ] `docs/BEHEER.md` is compleet genoeg voor een opvolgende ontwikkelaar (getoetst door iemand die het project niet kent, of door een "koude start" vanaf de README).

### 12.2 Gebruikerstests

Taakgerichte tests met Robert, Klaas en de vestigingsmanagers, op het apparaat waarop ze het echt gebruiken. Per taak: geslaagd = **zonder hulp** uitgevoerd; noteer tijd, aarzelingen en fouten in `docs/TESTBEVINDINGEN.md`.

| # | Taak | Wie | Criterium |
|---|---|---|---|
| G1 | Zoek de sluitlijst van je vestiging en open hem | Manager | Zonder hulp, binnen 1 minuut |
| G2 | Wijzig een tekst in een algemene handboekpagina en publiceer | Eigenaar | Zonder hulp; manager ziet daarna de nieuwe tekst |
| G3 | Zet een pagina terug naar de vorige versie | Eigenaar | Zonder hulp |
| G4 | Geef aan of een pagina algemeen of voor HHW/HEI is | Manager | 5 van 5 pagina's goed |
| G5 | Vind de dagkaart / openingslijst via zoeken | Manager | Zonder hulp |
| G6 | Vul een bestuurders-/voertuigregistratie in | Invuller (volgens §13.18) | Zonder vragen over velden, < 2 minuten |
| G7 | Vul een kassatelling in (zodra gebouwd) | Invuller | Geen onduidelijkheden over velden of bedragen |
| G8 | Corrigeer een foutieve registratie met reden en laat zien wat er oorspronkelijk stond | Manager | Zonder hulp; oude waarde zichtbaar |
| G9 | Voeg een nieuwe vestiging toe en wijs een manager toe | Eigenaar | Zonder codewijziging, zonder hulp |
| G10 | Pas een keuzelijst in een formulier aan | Eigenaar | Zonder hulp; nieuwe registraties gebruiken de nieuwe lijst |
| G11 | Voer een checklist van je vestiging uit en rond hem af | Manager | Zonder hulp |
| G12 | Vind een afgeronde checklist terug (datum, vestiging, uitvoerder) | Manager / eigenaar | Zonder hulp |

**Kwaliteitseisen** (selectie uit ISO/IEC 25010, toetsbaar):
- **Bruikbaarheid:** taken G1–G12 slagen; Nederlandse, begrijpelijke foutmeldingen.
- **Toegankelijkheid (WCAG 2.2 AA, relevante criteria):** tekstcontrast ≥ 4,5:1, zichtbare focus, aanraakdoelen ruim boven het minimum (wij: ≥ 48 px), labels bij alle velden, geen informatie alleen via kleur.
- **Betrouwbaarheid:** geen gegevensverlies bij een mislukte opslag (duidelijke melding, invoer blijft staan); hersteltest geslaagd.
- **Beveiliging:** §8 en §12.1.
- **Onderhoudbaarheid en overdraagbaarheid:** lint/typecheck/tests groen in CI; README + `BEHEER.md` maken een koude start mogelijk.

---

## 13. Open punten (nog niet besloten — niet zelf invullen)

1. **Medewerkers in meerdere vestigingen** (bijv. invallers). Datamodel ondersteunt het; UI/flow nog niet bepaald. Alleen relevant als §13.18 medewerker-accounts oplevert.
2. **Wat medewerkers precies mogen zien in het handboek** (registraties: besloten — alleen invullen en versturen).
3. *(Besloten: alleen de manager corrigeert registraties.)*
4. *(Besloten: inkloksysteem is **Nostradamus**; **geen integratie**. App beheert de pincode zelf, medewerker kiest dezelfde code als inklokken. Alleen een snelkoppeling-tegel naar Nostradamus, §10.4.)*
5. *(Besloten: naam intypen + pincode, zie §6.4.)*
6. **Offline werken** bij registraties (bijv. wifi-uitval). Niet in v1.
7. **Kassasysteem en boekhoudpakket** voor het financieel dashboard. Komt later.
8. **Hostingkeuze** (beslismoment in M5, vóór online test): eerst bij de huidige websitepartij (Blub Media) navragen of Next.js/Node.js, PostgreSQL en zelfstandig publiceren mogelijk zijn; vergelijken met Scaleway Amsterdam en Vercel Pro + Supabase Pro (EU). Kosten, voorwaarden, verwerkersafspraken en regio controleren. Subdomein (bijv. `app.osbestellen.nl`) en DNS-beheer regelen.
9. **Spraak-naar-tekstdienst** voor dicteren (browser of externe EU-dienst).
10. **Tussenlaag** zoals regiomanager: nu niet van toepassing, model moet het later toelaten.
11. **Definitieve bewaartermijnen** (logs, personeelsgegevens, registraties per formulier, **afgeronde checklists**) na juridische toets. Afgeronde checklists: ook **waar** ze bewaard worden is nog te besluiten; tot dan onbeperkt bewaard (besluit 2026-12-07).
12. **Kassatelling:** zie vragenlijst §10.2. Uitbreidingen daarna (bijv. koppeling met kassasysteem) later apart uitwerken.
13. **Handboekstructuur:** de door Os vastgestelde hoofdstukindeling aanleveren; eerste handboekpagina's laten goedkeuren vóór publicatie.
14. **Logo als SVG / hoge resolutie** aanleveren.
15. **Per registratietype** de invoervelden, controles en bewaarafspraken laten bevestigen door Os (kassatelling en bestuurders-/voertuigregistratie) vóór livegang.
16. **Technisch onderhoud en aanspreekpunt** na livegang (wie, hoe vaak, bij storing) en **hersteldoelen** (RPO/RTO, §9.9). Moet vóór livegang vastliggen.
17. **Nostradamus-URL** voor de snelkoppeling-tegel.
18. **Wie vult welke registratie in, op welk apparaat, en hebben medewerkers een persoonlijk account nodig?** Bepaalt of M4 nodig is en welke variant (§6.1.1). Tot besluit: alleen beheerders en managers.
19. **Mag de app-pincode gelijk zijn aan de Nostradamus-inklokcode?** Na de risicoafweging in §6.1.1.
20. *(Besloten 2026-12-07: afvinkbare lijsten worden checklists in het onderdeel Taken & checklists, §10.5.)*
21. **Aanlevering bronnen:** het bestaande handboek (Word/Excel) voor de importproef en het prototype van Vince voor de kassatelling.
22. *(Besloten 2026-12-14: de vestigingsmanager maakt vestigingspagina's van de eigen vestiging aan, wijzigt, publiceert, archiveert en zet versies terug, zonder goedkeuring door een beheerder. Hoofdstukken blijven alleen voor beheerders.)*
23. *(Besloten 2026-12-07: de vestigingsmanager maakt checklists van de eigen vestiging aan, wijzigt, publiceert en archiveert ze zelf, zonder goedkeuring door een beheerder; algemene checklists en andere vestigingen nooit.)*
24. **Drie Word-documenten** (handboek, taken & checklists, registraties): selectie, indeling en vestigingstoewijzing doet Os. Markering voor de import per document vaststellen bij aanlevering. Het registratiedocument is vermoedelijk invoer voor de formulierdefinities in code, geen gegevensimport — bevestigen.
25. **Medewerkers in het systeem** (wens eigenaar 2026-12-07, to-do): medewerkers vastleggen zodat ze in formulieren gekozen kunnen worden (bijv. bestuurder bij een auto in het FOH-logboek). Hangt samen met §13.18; nu typt de invuller namen zelf in.
26. **Kastelling — nog door Os te bevestigen:** (a) tellen cadeau- en winkelbonnen in Heiloo mee in de berekening? Nu alleen ter informatie, zoals op het papieren formulier. (b) In Heiloo is "contant geld" het totaal van de telling, **zonder** de startkas eraf te halen (zoals op papier); in Heerhugowaard gaat het startsaldo er wel af. (c) Bij welk veld hoort de aanwijzing "Invoeren in kassa"? Nu bij het startsaldo. (d) Voertuigen Heerhugowaard: nog onbekend; de manager vult ze zelf aan.
27. **Medewerkers — indeling toegang** (besloten 2026-12-09: medewerkers krijgen later toegang tot registraties, taken & checklists en delen van het handboek; bij taken & checklists zien zij **alleen de lijsten van vandaag** en mogen zij **afronden**). Nog open: de precieze indeling per onderdeel en de rechten die daarbij horen; wordt later door de eigenaar bepaald. Vereist medewerkeraccounts (M4).
28. **Afvinken en zichtbaarheid in Beheer** (besloten 2026-12-14, gesprek eigenaar met Robert): (a) per werklijst is **afvinken aan/uit** te zetten door de beheerder (alle lijsten) of de manager (lijsten van de eigen vestiging); bij **uit** is de lijst een raadpleegbaar werkdocument zonder vinkjes, voortgang, afronden of status; printen en bewerken blijven; invulvelden (Bestel, Voorraad, Te pompen) blijven invulbaar en worden per dag bewaard. Startstand: alle lijsten **uit**; de afvinkfunctie blijft in code voor later. (b) **Verbergen** (oogje) van werklijsten, handboekhoofdstukken en -pagina's en registratieformulieren, zonder te verwijderen; nu één stand "verborgen voor managers (en later medewerkers)", keuze per rol volgt in M4; beheerder alles, manager alleen onderdelen van de eigen vestiging; algemene onderdelen per vestiging verbergen: niet. Verbergen beperkt alleen; rechten blijven leidend. (c) Beheer wordt opnieuw ingericht (overzicht per onderdeel met status, oogje en schakelaar); eerst klikbaar ontwerp. (d) Gluten- en lactoseprotocollen: aangeleverd 2026-12-23 en ingevoegd op de conceptpagina "Allergenen"; publicatie na bevestiging door Os. **Gebouwd 2026-12-14** (a–c; migratie 0014).
29. **Startscherm in Beheer** (besloten 2026-12-14, eigenaar): de beheerder kiest per tegel (Inklokken, Handboek, Taken & checklists, Registraties) voor welke rollen (managers, medewerkers) hij verborgen is; verbergen = uitzetten, en het onderdeel is voor die rol dan ook dicht (pagina's, acties, downloads). De beheerder ziet altijd alles. De knop Inklokken gaat naar de **Nostradamus-link van de eigen vestiging** (per vestiging in Beheer in te vullen, alleen `https://`; leeg = "binnenkort"; meerdere vestigingen = een knop per vestiging). Alleen de beheerder stelt dit in. **Gebouwd 2026-12-14** (migratie 0015). **Volgorde (2026-12-30, migratie 0020):** een manager bepaalt de volgorde van de tegels voor de eigen vestiging, een beheerder voor elke vestiging en voor beheerders.
30. **Tweestapsverificatie** (vraag aan Robert, 2026-12-23): code uit een authenticator-app bij het inloggen, ja of nee? Advies: alleen voor de beheerders, één keer per apparaat. Tot het besluit staat hij **uit** voor iedereen (wijkt af van §6.1–6.4); techniek en tests blijven, aanzetten met `TWEESTAPS_VERPLICHT=ja`.
31. **Personeel zonder account op het gedeelde scherm** (vraag aan Robert, 2026-12-23): elke vestiging heeft één gedeeld scherm waarop alleen managers inloggen. Vult ander personeel daar ook iets in, en hoe? Hangt samen met §13.18.

---

## 14. Gebruikte bronnen (onderzoek)

**Multi-vestiging rechten (horeca)**
- Toast – Multi-Location Management Permissions Guide: https://support.toasttab.com/en/article/MLM-Permissions-Guide
- Toast – Permissions Reference: https://support.toasttab.com/en/article/Access-Permissions-Reference
- Toast – Assign Employees to Multiple Locations: https://support.toasttab.com/en/article/Assigning-Employees-to-Multiple-Locations
- Shiftbase – Permissions: https://help.shiftbase.com/permissions
- Oracle Simphony – Employee roles: https://docs.oracle.com/en/industries/food-beverage/simphony-essentials/sslcg/t_emc_create_employee_roles.htm
- TouchBistro – Staff permissions: https://www.touchbistro.com/blog/how-to-decide-on-staff-permissions-settings-in-your-pos/

**Autorisatiemodellen**
- WorkOS – Multi-tenant RBAC: https://workos.com/blog/how-to-design-multi-tenant-rbac-saas
- Clerk – RBAC for B2B SaaS: https://clerk.com/articles/role-based-access-control-rbac-for-b2b-saas
- OpenFGA – RBAC vs ReBAC: https://openfga.dev/docs/learn/rbac-vs-rebac
- Supabase – Row Level Security: https://supabase.com/docs/guides/database/row-level-security

**Inloggen en beveiliging**
- NIST SP 800-63B-4 – Authentication and Authenticator Management: https://pages.nist.gov/800-63-4/sp800-63b.html
- OWASP – Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP – Slow Down Online Guessing Attacks with Device Cookies: https://owasp.org/www-community/Slow_Down_Online_Guessing_Attacks_with_Device_Cookies
- OWASP – Authorization Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- NCSC (UK) – Password guidance: https://ncsc.gov.uk/collection/passwords/updating-your-approach
- Petpooja – Gedeelde logins: https://blog.petpooja.com/?p=46005
- Cyolo – Seizoenskrachten: https://cyolo.io/blog/4-tips-for-securing-seasonal-workers

**Kwaliteit en toegankelijkheid**
- W3C – WCAG 2.2: https://www.w3.org/TR/WCAG22/
- ISO/IEC 25010 – Product quality model: https://iso25000.com/index.php/en/iso-25000-standards/iso-25010

**Privacy / AVG / AP**
- AP-boete vingerafdruk tijdregistratie: https://www.accountant.nl/nieuws/2020/4/bedrijf-krijgt-boete-voor-gebruik-vingerafdrukken-personeel/
- KVK – Biometrie: https://www.kvk.nl/veilig-zakendoen/waarom-beveiligen-met-biometrie-bijna-nooit-mag/
- AP-boete Transavia (2FA): https://www.fieldfisher.com/en-nl/insights/dutch-dpa-fines-airline-company-due-to-insufficien
- AP-boete OLVG (authenticatie/logging): https://www.hunton.com/privacy-and-cybersecurity-law-blog/dutch-dpa-announces-fine-on-hospital-for-lack-of-appropriate-security-measures
- AWVN – Bewaartermijnen personeelsgegevens: https://www.awvn.nl/privacy/hr-van-a-tot-z/privacy-bewaartermijn-personeelsgegevens/
- Ondernemersplein – OR of PVT: https://ondernemersplein.overheid.nl/ondernemingsraad-or-of-personeelsvertegenwoordiging-pvt/

**Architectuur**
- DEVX – Microservices vs monolith 2026: https://www.devx.com/development/microservices-vs-monolith-how-to-choose-2026/
- DEV – Monolith vs microservices na 15 jaar: https://dev.to/tyson_cung/microservices-vs-monolith-after-15-years-heres-what-actually-matters-4ao1
- DEV – Terug naar modulaire monoliet: https://dev.to/ail_akram_dcc5063c428734b/why-we-moved-back-to-a-modular-monolith-the-costly-reality-of-microservices-in-2026-3kbo
- UpCloud – Supabase vs Firebase 2026: https://upcloud.com/blog/supabase-vs-firebase-which-backend-makes-the-most-sense-in-2026/
- Bytebase – Supabase vs Firebase: https://www.bytebase.com/blog/supabase-vs-firebase.md
- Scalefusion – PWA in kiosk-modus: https://blog.scalefusion.com/nl/run-progressive-web-applications-pwa-in-kiosk-mode/
- Shopify – PWA vs native app: https://www.shopify.com/blog/progressive-web-app-vs-native-app

**Registraties / kassatelling**
- SafetyCulture – Cash audit: https://safetyculture.com/library/hospitality/cash-audit
- Taqtics – Cash handling audit: https://taqtics.co/audit-management-software/restaurant/restaurant-cash-handling-audit-software/
- Xenia – Cash handling procedures: https://www.xenia.team/daily-ops/cash-handling-procedures-retail
- Pilla – Daily cash count: https://yourpilla.com/blog/daily-cash-count

**Financieel dashboard / kassakoppeling**
- Chift – Lightspeed POS API: https://www.chift.eu/blog/how-to-integrate-with-the-lightspeed-pos-api
- Metabase × Lightspeed: https://www.metabase.com/integrations/lightspeed
- Omni – Why text-to-SQL fails: https://omni.co/blog/why-text-to-sql-fails
- Atlan – Semantic layer for text-to-SQL: https://atlan.com/know/ai-agent/semantic-layer/semantic-layer-for-text-to-sql/
- GROUND (arXiv) – Governed semantic definitions: https://arxiv.org/pdf/2608.26157

**AI-beheerassistent**
- FastForms – AI generation: https://www.mintlify.com/divyang-chhantbar/fastforms/features/ai-generation
- FieldCraft: https://dev.to/nadinev/fieldcraft-1e65
- MetaConfigurator (arXiv): https://arxiv.org/pdf/2508.05192v2
- GuardianAgentBench (arXiv): https://arxiv.org/pdf/2607.20982
- Bounded Autonomy (arXiv): https://arxiv.org/pdf/2604.14723
- DZone – Prevent AI agent production outages: https://dzone.com/articles/prevent-ai-agent-production-outages
- AWS Builder – Guardrails and human approval gates: https://builder.aws.com/content/3JFVF2VqkKqTA9DZkzC9OzvbVQT/agents-for-humans-guardrails-and-human-approval-gates
- AI Act artikel 4 (NL): https://artificialintelligenceact.eu/nl/article/4/
- Europese Commissie – AI literacy FAQ: https://digital-strategy.ec.europa.eu/en/faqs/ai-literacy-questions-answers
