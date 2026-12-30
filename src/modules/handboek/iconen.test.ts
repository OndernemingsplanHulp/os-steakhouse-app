import { expect, it } from "vitest";
import { icoonBijTitel } from "./iconen";

it("elk hoofdstuk krijgt een passend, eigen icoon; onbekend = boek", () => {
  const titels = ["Leeswijzer", "Jouw rol als vestigingsmanager", "Systemen en software", "Locatie en faciliteiten", "Verkoop en klantcontact", "Inkoop en voorraadbeheer", "Het keukenproces", "Personeel (HR)", "Finance en administratie", "Veiligheid en regelgeving"];
  expect(titels.map(icoonBijTitel)).toEqual(["info", "rol", "systemen", "locatie", "gast", "voorraad", "keuken", "personeel", "geld", "veiligheid"]);
  expect(icoonBijTitel("Overig")).toBe("boek");
});
