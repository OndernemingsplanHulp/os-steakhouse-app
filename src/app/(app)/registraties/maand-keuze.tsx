"use client";

/** Maand kiezen in de registratiegeschiedenis; de lijst past zich meteen aan. */
export function MaandKeuze({ waarde, maanden }: { waarde?: string; maanden: { waarde: string; naam: string }[] }) {
  return (
    <select
      name="maand"
      aria-label="Maand"
      defaultValue={waarde ?? ""}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="h-12 rounded-xl bg-card px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/60 max-sm:w-full"
    >
      <option value="">Laatste registraties</option>
      {maanden.map((m) => (
        <option key={m.waarde} value={m.waarde}>
          {m.naam}
        </option>
      ))}
    </select>
  );
}
