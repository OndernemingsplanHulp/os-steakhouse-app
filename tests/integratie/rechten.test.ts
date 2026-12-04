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
      expect(kan(beheerder, "proef.bekijken", v)).toBe(true);
      expect(kan(beheerder, "proef.bewerken", v)).toBe(true);
    }
    expect(toegestaneVestigingen(beheerder, "proef.bewerken")).toBe("alle");
  });

  it("manager mag eigen vestiging bekijken", () => {
    expect(kan(managerHhw, "proef.bekijken", HHW)).toBe(true);
    expect(toegestaneVestigingen(managerHhw, "proef.bekijken")).toEqual([HHW]);
  });

  it("manager mag andere vestiging niet bekijken", () => {
    expect(kan(managerHhw, "proef.bekijken", HEI)).toBe(false);
    expect(() => vereisRecht(managerHhw, "proef.bekijken", HEI)).toThrow(GeenToegangFout);
  });

  it("manager en medewerker mogen niet bewerken, ook niet op eigen vestiging", () => {
    expect(kan(managerHhw, "proef.bewerken", HHW)).toBe(false);
    expect(kan(medewerkerHei, "proef.bewerken", HEI)).toBe(false);
    expect(toegestaneVestigingen(managerHhw, "proef.bewerken")).toEqual([]);
  });

  it("zonder rollen mag niets (deny by default)", () => {
    expect(kan([], "proef.bekijken", HHW)).toBe(false);
    expect(toegestaneVestigingen([], "proef.bekijken")).toEqual([]);
  });

  it("beheerdersrol mét vestiging geeft geen organisatiebreed recht", () => {
    const vreemd: RolToewijzing[] = [{ rol: "org_beheerder", vestigingId: HHW }];
    expect(toegestaneVestigingen(vreemd, "proef.bekijken")).toEqual([HHW]);
    expect(kan(vreemd, "proef.bekijken", HEI)).toBe(false);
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
