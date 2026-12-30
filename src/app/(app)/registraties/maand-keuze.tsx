"use client";
import { Keuzelijst } from "@/kern/ui/input";

/** Maand kiezen in de registratiegeschiedenis; de lijst past zich meteen aan. */
export function MaandKeuze({ waarde, maanden }: { waarde?: string; maanden: { waarde: string; naam: string }[] }) {
  return (
    <Keuzelijst
      name="maand"
      aria-label="Maand"
      defaultValue={waarde ?? ""}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="sm:w-auto"
    >
      <option value="">Laatste registraties</option>
      {maanden.map((m) => (
        <option key={m.waarde} value={m.waarde}>
          {m.naam}
        </option>
      ))}
    </Keuzelijst>
  );
}
