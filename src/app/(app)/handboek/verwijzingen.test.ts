/** Verwijzingen handboek → registraties, met de schrijfwijze uit het echte handboek. */
import { describe, expect, it } from "vitest";
import type { InhoudNode } from "@/modules/handboek/inhoud";
import { koppelVerwijzingen, type Verwijzing } from "./verwijzingen";

const lijst: Verwijzing[] = [
  { onderdeel: "registraties", namen: ["FOH-logboek", "FOH-logboek – leeg registratieformulier"], vestigingNamen: ["Heiloo", "HEI"], url: "/registraties/hei/1" },
  { onderdeel: "registraties", namen: ["Kastelling", "Kastellingsformulier"], vestigingNamen: ["Heiloo", "HEI"], url: "/registraties/hei/2" },
  { onderdeel: "registraties", namen: ["Kastelling", "Kastellingsformulier"], vestigingNamen: ["Heerhugowaard", "HHW"], url: "/registraties/hhw/3" },
  { onderdeel: "taken", namen: ["Sluitlijst front of house"], vestigingNamen: ["Heiloo", "HEI"], url: "/taken/hei/4" },
  { onderdeel: "taken", namen: [], vestigingNamen: ["Heiloo", "HEI"], url: "/taken/hei" },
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
    const d = doc("Verwijzing: Registraties → FOH-logboek (Heerhugowaard)", "Verwijzing: Taken & checklists → Sluitlijst (Heerhugowaard)", "Gewone tekst");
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
  it("koppelt Taken & checklists aan de lijst, of anders aan het takenoverzicht van de vestiging", () => {
    expect(link(koppelVerwijzingen(doc("Verwijzing: Taken & checklists → Sluitlijst front of house (Heiloo)"), lijst))).toBe("/taken/hei/4");
    expect(link(koppelVerwijzingen(doc("Verwijzing: Taken en checklists -> Dagkaarten keuken (Heiloo)"), lijst))).toBe("/taken/hei");
    // Een registratienaam wordt geen werklijst en andersom.
    expect(link(koppelVerwijzingen(doc("Verwijzing: Registraties → Sluitlijst front of house (Heiloo)"), lijst))).toBeUndefined();
  });

  describe("zonder vestiging in de regel", () => {
    const hhw: Verwijzing[] = [
      { onderdeel: "taken", namen: ["Openlijst voorkant", "Openlijst front of house"], vestigingNamen: ["Heerhugowaard", "HHW"], url: "/taken/hhw/5" },
      { onderdeel: "taken", namen: ["Openlijst koude kant", "Openlijst front of house"], vestigingNamen: ["Heerhugowaard", "HHW"], url: "/taken/hhw/6" },
      { onderdeel: "taken", namen: [], vestigingNamen: ["Heerhugowaard", "HHW"], url: "/taken/hhw" },
      lijst[2]!,
    ];
    const hei = lijst.filter((v) => v.vestigingNamen.includes("HEI"));
    const regels = (n: InhoudNode) => (n.content ?? []).map((p) => [p.content?.map((t) => t.text).join(""), p.content?.[1]?.marks?.[0]?.attrs?.href]);
    const kas = doc("Verwijzing: Registraties → Kastellingsformulier");

    it("opent de lijst van de eigen vestiging", () => {
      expect(regels(koppelVerwijzingen(kas, hei))).toEqual([["Verwijzing: Registraties → Kastellingsformulier", "/registraties/hei/2"]]);
      expect(regels(koppelVerwijzingen(kas, hhw))).toEqual([["Verwijzing: Registraties → Kastellingsformulier", "/registraties/hhw/3"]]);
    });
    it("toont bij meer vestigingen één regel per vestiging", () => {
      expect(regels(koppelVerwijzingen(kas, [...hei, ...hhw]))).toEqual([
        ["Verwijzing: Registraties → Kastellingsformulier (Heerhugowaard)", "/registraties/hhw/3"],
        ["Verwijzing: Registraties → Kastellingsformulier (Heiloo)", "/registraties/hei/2"],
      ]);
    });
    it("noemt de echte namen als één naam voor meer lijsten staat", () => {
      expect(regels(koppelVerwijzingen(doc("Verwijzing: Taken & checklists → Openlijst front of house"), hhw))).toEqual([
        ["Verwijzing: Taken & checklists → Openlijst voorkant", "/taken/hhw/5"],
        ["Verwijzing: Taken & checklists → Openlijst koude kant", "/taken/hhw/6"],
      ]);
    });
    it("laat de regel weg als de lezer die lijst niet heeft; wie beheert blijft hem zien", () => {
      const d = doc("Uitleg", "Verwijzing: Taken & checklists → Sluitlijst front of house");
      expect(koppelVerwijzingen(d, hhw)).toEqual(doc("Uitleg"));
      expect(koppelVerwijzingen(d, [])).toEqual(doc("Uitleg"));
      expect(koppelVerwijzingen(d, hhw, true)).toEqual(d);
      const opsomming: InhoudNode = { type: "doc", content: [{ type: "bulletList", content: [{ type: "listItem", content: [d.content![1]!] }] }] };
      expect(koppelVerwijzingen(opsomming, hhw)).toEqual({ type: "doc", content: [] });
    });
  });
});
