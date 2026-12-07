/**
 * Standaardformulieren uit "Os_Steakhouse_03_Registraties" (besluit eigenaar 2026-12-07):
 * FOH-logboek (basis = Heiloo, ook voor Heerhugowaard) en de twee kastellingsformulieren,
 * inhoudelijk niet gelijkgetrokken. De bestuurders- en voertuigregistratie vervalt (zit in het
 * FOH-logboek). Voertuigen van Heerhugowaard zijn nog niet bekend: de lijst begint leeg.
 */
import type { Definitie } from "./definitie";

const ENVELOP =
  "Doe het kasformulier, contant geld, cadeaubonnen en winkelbonnen in een enveloppe met datum erop en leg deze in de kluis.";

export function fohLogboek(voertuigen: string[]): Definitie {
  return {
    secties: [
      {
        sleutel: "algemeen",
        titel: "Algemeen",
        breedte: "vol",
        velden: [{ sleutel: "naam", type: "tekst", label: "Naam", verplicht: true }],
      },
      {
        sleutel: "autoregistratie",
        titel: "Autoregistratie",
        breedte: "vol",
        velden: [
          {
            sleutel: "autos",
            type: "voertuigen",
            label: "Wie heeft welk voertuig gebruikt",
            voertuigen,
          },
        ],
      },
      {
        sleutel: "eters",
        titel: "Eters",
        breedte: "vol",
        velden: [{ sleutel: "eters", type: "namen", label: "Wie heeft meegegeten", verplicht: false }],
      },
      {
        sleutel: "verspilling",
        titel: "Verspilling (ook i.v.m. THT)",
        breedte: "vol",
        velden: [
          {
            sleutel: "verspilling",
            type: "aantallen",
            label: "Aantal per product",
            hint: "Aantal stuks",
            items: ["Maaltijdsalades", "Gemengde salades", "Carpaccio", "Broodjes", "Spareribs", "Kipsaté", "Halve kip"],
            anderToestaan: true,
          },
        ],
      },
      {
        sleutel: "klachten",
        titel: "Klachten en notities over de dag",
        breedte: "vol",
        velden: [{ sleutel: "notities", type: "notities", label: "Klachten en notities", soorten: ["Klacht", "Notitie"] }],
      },
    ],
  };
}

export const KASTELLING_HEILOO: Definitie = {
  secties: [
    {
      sleutel: "algemeen",
      titel: "Algemeen",
      breedte: "vol",
      velden: [{ sleutel: "naam", type: "tekst", label: "Naam", verplicht: true }],
    },
    {
      sleutel: "tellen",
      titel: "Kas tellen",
      breedte: "half",
      velden: [
        { sleutel: "telling", type: "kastelling", label: "Kassavak", coupures: [10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5] },
        { sleutel: "tellingTotaalVeld", type: "berekend", label: "Totaal", uitkomst: "tellingTotaal" },
      ],
    },
    {
      sleutel: "bonnen",
      titel: "Bonnen en uitgaven",
      breedte: "half",
      velden: [
        { sleutel: "uitgavenIngevoerd", type: "jaNee", label: "Contante uitgaven ingevoerd" },
        { sleutel: "cadeaubonnen", type: "bedrag", label: "Cadeaubonnen", verplicht: false },
        { sleutel: "winkelbonnen", type: "bedrag", label: "Winkelbonnen", verplicht: false },
      ],
    },
    {
      sleutel: "afsluiting",
      titel: "Afsluiting",
      breedte: "vol",
      velden: [
        { sleutel: "omzet", type: "bedrag", label: "Totale “contante omzet” kassa", verplicht: true },
        { sleutel: "paynl", type: "bedrag", label: "Mobiele pin van Pay.nl", verplicht: false },
        { sleutel: "pax", type: "bedrag", label: "PAX pin dagafsluiting", verplicht: false },
        { sleutel: "contantGeldVeld", type: "berekend", label: "Contant geld", hint: "Totaal van de telling", uitkomst: "contantGeld" },
        {
          sleutel: "totaalVeld",
          type: "berekend",
          label: "Totaal",
          hint: "Omzet − alles eronder (normaal een negatief bedrag)",
          uitkomst: "totaal",
        },
        { sleutel: "fooiVeld", type: "berekend", label: "Fooi", hint: "Bovenstaand totaal, maar zonder minteken", uitkomst: "fooi" },
        { sleutel: "envelop", type: "bedrag", label: "Contant bedrag in envelop", verplicht: false },
      ],
    },
    {
      sleutel: "afronden",
      titel: "Afronden",
      breedte: "vol",
      velden: [
        { sleutel: "envelopInstructie", type: "instructie", label: "", tekst: ENVELOP },
        { sleutel: "opmerkingen", type: "langeTekst", label: "Opmerkingen", verplicht: false },
      ],
    },
  ],
};

export const KASTELLING_HEERHUGOWAARD: Definitie = {
  secties: [
    {
      sleutel: "algemeen",
      titel: "Algemeen",
      breedte: "vol",
      velden: [{ sleutel: "naam", type: "tekst", label: "Naam", verplicht: true }],
    },
    {
      sleutel: "tellen",
      titel: "Kas tellen",
      breedte: "half",
      velden: [
        { sleutel: "telling", type: "kastelling", label: "Kassavak", coupures: [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5] },
        { sleutel: "tellingTotaalVeld", type: "berekend", label: "Totaal geteld", uitkomst: "tellingTotaal" },
        { sleutel: "startsaldo", type: "bedrag", label: "Startsaldo", hint: "Invoeren in kassa", verplicht: true, standaard: 15000 },
        { sleutel: "contantGeldVeld", type: "berekend", label: "Contant geld", hint: "Totaal geteld − startsaldo", uitkomst: "contantGeld" },
      ],
    },
    {
      sleutel: "benodigd",
      titel: "Benodigd",
      breedte: "half",
      velden: [
        { sleutel: "omzet", type: "bedrag", label: "Omzet op de kassa", verplicht: true },
        { sleutel: "verkochteCadeaubonnen", type: "bedrag", label: "Verkochte cadeaubonnen", verplicht: false },
        { sleutel: "benodigdVeld", type: "berekend", label: "Totaal benodigd", hint: "Optellen", uitkomst: "benodigd" },
      ],
    },
    {
      sleutel: "betalingen",
      titel: "Betalingen en resultaat",
      breedte: "vol",
      velden: [
        { sleutel: "ideal", type: "bedrag", label: "iDEAL", verplicht: false },
        { sleutel: "winkelbonnen", type: "bedrag", label: "Winkelbonnen", hint: "Invoeren in kassa", verplicht: false },
        { sleutel: "verzilverdeCadeaubonnen", type: "bedrag", label: "Verzilverde cadeaubonnen", verplicht: false },
        { sleutel: "pax", type: "bedrag", label: "PAX dagafsluiting", verplicht: false },
        { sleutel: "paynl", type: "bedrag", label: "Pay.nl", verplicht: false },
        { sleutel: "contantGeldBetaling", type: "berekend", label: "Contant geld", hint: "Uit de telling", uitkomst: "contantGeld" },
        {
          sleutel: "resultaatVeld",
          type: "berekend",
          label: "Resultaat",
          hint: "Benodigd − alles eronder (negatief = fooi)",
          uitkomst: "resultaat",
        },
        { sleutel: "fooiVeld", type: "berekend", label: "Fooi", hint: "Resultaat zonder minteken", uitkomst: "fooi" },
        {
          sleutel: "inTeVullenVeld",
          type: "berekend",
          label: "In te vullen",
          hint: "PAX + Pay.nl + contant geld + startsaldo",
          uitkomst: "inTeVullen",
        },
      ],
    },
    {
      sleutel: "afronden",
      titel: "Afronden",
      breedte: "vol",
      velden: [
        { sleutel: "envelopInstructie", type: "instructie", label: "", tekst: ENVELOP },
        { sleutel: "opmerkingen", type: "langeTekst", label: "Opmerkingen", verplicht: false },
      ],
    },
  ],
};

/** Welke formulieren elke vestiging krijgt, op vestigingscode. Aliassen = namen in het handboek. */
export function standaardFormulieren(code: string) {
  const foh = {
    naam: "FOH-logboek",
    rekenmodel: null,
    aliassen: ["FOH-logboek – leeg registratieformulier", "Logboek", "Autoregistratie", "Bestuurders- en voertuigregistratie"],
    volgorde: 1,
  };
  const kas = { naam: "Kastelling", aliassen: ["Kastellingsformulier", "Kasformulier"], volgorde: 2 };
  if (code === "HEI") {
    return [
      { ...foh, definitie: fohLogboek(["Auto 1", "Auto 2", "Auto 3", "Auto 4", "Peugeot"]) },
      { ...kas, rekenmodel: "kastelling_heiloo", definitie: KASTELLING_HEILOO },
    ];
  }
  if (code === "HHW") {
    return [
      { ...foh, definitie: fohLogboek([]) },
      { ...kas, rekenmodel: "kastelling_heerhugowaard", definitie: KASTELLING_HEERHUGOWAARD },
    ];
  }
  return [];
}
