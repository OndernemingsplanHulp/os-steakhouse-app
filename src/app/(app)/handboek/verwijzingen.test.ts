/** Verwijzingen handboek → registraties, met de schrijfwijze uit het echte handboek. */
import { describe, expect, it } from "vitest";
import type { InhoudNode } from "@/modules/handboek/inhoud";
import { koppelVerwijzingen, type Verwijzing } from "./verwijzingen";

const lijst: Verwijzing[] = [
  { namen: ["FOH-logboek", "FOH-logboek – leeg registratieformulier"], vestigingNamen: ["Heiloo", "HEI"], url: "/registraties/hei/1" },
  { namen: ["Kastelling", "Kastellingsformulier"], vestigingNamen: ["Heiloo", "HEI"], url: "/registraties/hei/2" },
  { namen: ["Kastelling", "Kastellingsformulier"], vestigingNamen: ["Heerhugowaard", "HHW"], url: "/registraties/hhw/3" },
];

const doc = (...teksten: string[]): InhoudNode => ({
  type: "doc",
  content: teksten.map((t) => ({ type: "paragraph", content: [{ type: "text", text: t }] })),
});
const link = (n: InhoudNode) => n.content?.[0]?.content?.[1]?.marks?.[0]?.attrs?.href;

describe("koppelVerwijzingen", () => {
  it("koppelt FOH-logboek en kastelling aan de juiste vestiging", () => {
    expect(link(koppelVerwijzingen(doc("Verwijzing: Registraties → FOH-logboek – leeg registratieformulier (Heiloo)"), lijst))).toBe(
      "/registraties/hei/1",
    );
    expect(link(koppelVerwijzingen(doc("Verwijzing: Registraties → Kastellingsformulier (Heerhugowaard)"), lijst))).toBe(
      "/registraties/hhw/3",
    );
  });
  it("is ongevoelig voor hoofdletters en soorten streepjes", () => {
    expect(link(koppelVerwijzingen(doc("verwijzing: registraties -> foh-logboek - leeg registratieformulier (heiloo)"), lijst))).toBe(
      "/registraties/hei/1",
    );
  });
  it("laat onbekende of niet-toegankelijke verwijzingen en andere tekst ongemoeid", () => {
    const d = doc("Verwijzing: Registraties → FOH-logboek (Heerhugowaard)", "Verwijzing: Taken & checklists → Sluitlijst (Heiloo)", "Gewone tekst");
    expect(koppelVerwijzingen(d, lijst)).toEqual(d);
  });
  it("werkt ook binnen lijsten en tabellen", () => {
    const d: InhoudNode = {
      type: "doc",
      content: [{ type: "bulletList", content: [{ type: "listItem", content: doc("Verwijzing: Registraties → Kastellingsformulier (Heiloo)").content }] }],
    };
    const uit = koppelVerwijzingen(d, lijst);
    expect(uit.content![0]!.content![0]!.content![0]!.content![1]!.marks![0]!.attrs!.href).toBe("/registraties/hei/2");
  });
});
