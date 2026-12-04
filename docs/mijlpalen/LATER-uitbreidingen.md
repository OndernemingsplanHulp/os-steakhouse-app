# Later — vervolguitbreidingen (na livegang)

Deze uitbreidingen vallen **buiten de eerste oplevering**. Hier staat alleen het doel en wat vaststaat. Bij de start van elke uitbreiding wordt opnieuw bekeken welke techniek dan het beste past; daarna wordt een eigen mijlpaalbestand geschreven en voorgelegd aan de eigenaar.

## Financieel dashboard (SPEC §10.3)

- **Doel:** beheerders zien cijfers per vestiging en totaal.
- **Vast:** alleen beheerders (`financieel.bekijken`); cijfers uit vast gedefinieerde, geteste kengetallen; geen vrije SQL; Financieel leest registratiedata alleen via één expliciete, publieke functie van de module Registraties (SPEC §9.3).
- **Open:** kassasysteem en boekhoudpakket (SPEC §13.7), welke kengetallen, grafiekweergave.

## AI-beheerassistent (SPEC §11)

- **Doel:** beheerders laten wijzigingen in handboek, formulierinstellingen en later dashboards voorbereiden via chat, dictaat of document.
- **Vast:** de spelregels in SPEC §11.2 (alleen concepten, mens publiceert, geen persoonsgegevens naar de AI, app werkt zonder AI, leverancier vervangbaar, AI-geletterdheid).
- **Open:** aanbieder, model, spraak-naar-tekstdienst (SPEC §13.9), precieze acties.

## Overige kandidaten

Generieke formulierbouwer (nieuwe formulieren zonder code), uitgebreide kassatelling of kassakoppeling, afvinkbare openings-/sluitlijsten (SPEC §13.20), offline werken (SPEC §13.6), medewerkers in meerdere vestigingen (SPEC §13.1).
