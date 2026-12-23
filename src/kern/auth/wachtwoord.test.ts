import { describe, expect, it } from "vitest";
import { teMakkelijk } from "./wachtwoord";

describe("te makkelijk te raden wachtwoord", () => {
  it.each(["Welkom01", "welkom2026!", "Steakhouse1", "W3lk0m123", "P@ssw0rd", "Zomer2026", "12345678", "aaaaaaaa", "qwertyuiop", "Heiloo2026", "OS-Steakhouse1"])("%s geweigerd", (w) => {
    expect(teMakkelijk(w, "Test Persoon")).toMatch(/makkelijk/);
  });
  it("eigen naam geweigerd, ook anders geschreven", () => {
    expect(teMakkelijk("TestPersoon99", "Test Persoon")).toMatch(/eigen naam/);
  });
  it.each(["blauwe fiets", "kroket-mosterd", "tk7Rw2pq", "zomerjas op zolder"])("%s mag", (w) => {
    expect(teMakkelijk(w, "Test Persoon")).toBeNull();
  });
});
