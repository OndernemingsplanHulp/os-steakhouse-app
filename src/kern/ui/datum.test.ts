import { describe, expect, it } from "vitest";
import { begroeting } from "./datum";

// Winter: Nederland = UTC+1; zomer: UTC+2.
const winter = (uurNl: number, min = 0) => new Date(Date.UTC(2026, 0, 15, uurNl - 1, min));
const zomer = (uurNl: number) => new Date(Date.UTC(2026, 6, 15, uurNl - 2));

describe("begroeting", () => {
  it("volgt het tijdstip in Nederland, met grenzen op 5, 12 en 18 uur", () => {
    expect(begroeting("Test Manager HHW", winter(4, 59))).toBe("Goedenavond, Test");
    expect(begroeting("Test Manager HHW", winter(5))).toBe("Goedemorgen, Test");
    expect(begroeting("Test Manager HHW", winter(11, 59))).toBe("Goedemorgen, Test");
    expect(begroeting("Test Manager HHW", winter(12))).toBe("Goedemiddag, Test");
    expect(begroeting("Test Manager HHW", winter(18))).toBe("Goedenavond, Test");
    expect(begroeting("Test Manager HHW", winter(1))).toBe("Goedenavond, Test");
  });

  it("houdt rekening met zomertijd", () => {
    expect(begroeting("Test", zomer(11))).toBe("Goedemorgen, Test");
    expect(begroeting("Test", zomer(12))).toBe("Goedemiddag, Test");
  });

  it("zonder naam alleen de groet", () => {
    expect(begroeting("  ", winter(9))).toBe("Goedemorgen");
  });
});
