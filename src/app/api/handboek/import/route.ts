import { z } from "zod";
import { apiGebruiker } from "@/kern/auth/sessie";
import { foutAntwoord } from "@/kern/api-fout";
import { bevestigImport, importVoorbeeld } from "@/modules/handboek/import/service";

const invoer = z.object({
  stap: z.enum(["voorbeeld", "bevestigen"]),
  keuzes: z
    .string()
    .max(100_000)
    .transform((s, ctx) => {
      try {
        return JSON.parse(s) as unknown;
      } catch {
        ctx.addIssue({ code: "custom", message: "Ongeldige keuzes." });
        return z.NEVER;
      }
    }),
  controlesom: z.string().max(64).optional(),
});

/**
 * Handboekimport: `voorbeeld` laat zien wat er verandert (verandert zelf niets), `bevestigen`
 * voert het uit. Het bestand gaat beide keren mee; de server bewaart tussendoor niets.
 * De service controleert dat de gebruiker beheerder is en valideert alle invoer.
 */
export async function POST(request: Request) {
  const r = await apiGebruiker(request);
  if ("antwoord" in r) return r.antwoord;
  try {
    const form = await request.formData();
    const bestand = form.get("bestand");
    if (!(bestand instanceof File))
      return Response.json({ fout: "Kies een Word-bestand." }, { status: 400 });
    const { stap, keuzes, controlesom } = invoer.parse({
      stap: form.get("stap"),
      keuzes: form.get("keuzes") ?? "{}",
      controlesom: form.get("controlesom") ?? undefined,
    });
    const b = { naam: bestand.name, data: new Uint8Array(await bestand.arrayBuffer()) };
    const k = keuzes as Parameters<typeof importVoorbeeld>[2];
    if (stap === "voorbeeld") return Response.json(await importVoorbeeld(r.gebruiker.id, b, k));
    return Response.json(await bevestigImport(r.gebruiker.id, b, k, controlesom ?? ""));
  } catch (fout) {
    return foutAntwoord(fout);
  }
}
