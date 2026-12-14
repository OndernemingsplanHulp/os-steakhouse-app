import { describe, expect, it } from "vitest";
import { GeenToegangFout, kan, toegestaneVestigingen, vereisRecht, type RolToewijzing } from "@/kern/rechten";

const HHW = "11111111-1111-4111-8111-111111111111";
const HEI = "22222222-2222-4222-8222-222222222222";
const beheerder: RolToewijzing[] = [{ rol: "org_beheerder", vestigingId: null }];
const managerHhw: RolToewijzing[] = [{ rol: "vestigingsmanager", vestigingId: HHW }];
const medewerkerHei: RolToewijzing[] = [{ rol: "medewerker", vestigingId: HEI }];

describe("rechtenlaag (code)", () => {
  it("beheerder mag bekijken en bewerken op elke vestiging", () => {
    for (const v of [HHW, HEI]) {
      expect(kan(beheerder, "vestiging.bekijken", v)).toBe(true);
      expect(kan(beheerder, "vestiging.bewerken", v)).toBe(true);
    }
    expect(toegestaneVestigingen(beheerder, "vestiging.bewerken")).toBe("alle");
  });

  it("manager mag eigen vestiging bekijken", () => {
    expect(kan(managerHhw, "vestiging.bekijken", HHW)).toBe(true);
    expect(toegestaneVestigingen(managerHhw, "vestiging.bekijken")).toEqual([HHW]);
  });

  it("manager mag andere vestiging niet bekijken", () => {
    expect(kan(managerHhw, "vestiging.bekijken", HEI)).toBe(false);
    expect(() => vereisRecht(managerHhw, "vestiging.bekijken", HEI)).toThrow(GeenToegangFout);
  });

  it("registraties: manager vult in en beheert formulieren van de eigen vestiging; medewerker nog niet", () => {
    const managerHei: RolToewijzing[] = [{ rol: "vestigingsmanager", vestigingId: HEI }];
    expect(kan(managerHei, "registraties.invoeren", HEI)).toBe(true);
    expect(kan(managerHei, "formulieren.beheren", HEI)).toBe(true);
    expect(kan(medewerkerHei, "registraties.invoeren", HEI)).toBe(false);
    expect(kan(medewerkerHei, "registraties.bekijken", HEI)).toBe(false);
    expect(kan(medewerkerHei, "formulieren.beheren", HEI)).toBe(false);
  });

  it("manager bewerkt alleen de eigen vestiging, nooit algemeen; medewerker niets", () => {
    expect(kan(managerHhw, "vestiging.bewerken", HHW)).toBe(true);
    expect(kan(managerHhw, "vestiging.bewerken", HEI)).toBe(false);
    expect(kan(managerHhw, "algemeen.bewerken", null)).toBe(false);
    expect(toegestaneVestigingen(managerHhw, "vestiging.bewerken")).toEqual([HHW]);
    expect(kan(medewerkerHei, "vestiging.bewerken", HEI)).toBe(false);
  });

  it("zonder rollen mag niets (deny by default)", () => {
    expect(kan([], "vestiging.bekijken", HHW)).toBe(false);
    expect(toegestaneVestigingen([], "vestiging.bekijken")).toEqual([]);
  });

  it("beheerdersrol mét vestiging geeft geen organisatiebreed recht", () => {
    const vreemd: RolToewijzing[] = [{ rol: "org_beheerder", vestigingId: HHW }];
    expect(toegestaneVestigingen(vreemd, "vestiging.bekijken")).toEqual([HHW]);
    expect(kan(vreemd, "vestiging.bekijken", HEI)).toBe(false);
  });
});

describe("isBeheerder", () => {
  it("alleen organisatiebrede beheerdersrol", async () => {
    const { isBeheerder } = await import("@/kern/rechten");
    expect(isBeheerder(beheerder)).toBe(true);
    expect(isBeheerder(managerHhw)).toBe(false);
    expect(isBeheerder([{ rol: "org_beheerder", vestigingId: HHW }])).toBe(false);
    expect(isBeheerder([])).toBe(false);
  });
});

describe("magIetsBeheren (tandwiel op het startscherm)", () => {
  it("beheerder en manager wel; medewerker en zonder rol niet", async () => {
    const { magIetsBeheren } = await import("@/kern/rechten");
    expect(magIetsBeheren(beheerder)).toBe(true);
    expect(magIetsBeheren(managerHhw)).toBe(true);
    expect(magIetsBeheren(medewerkerHei)).toBe(false);
    expect(magIetsBeheren([])).toBe(false);
  });
});
