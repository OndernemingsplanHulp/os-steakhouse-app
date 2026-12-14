import { apiGebruiker } from "@/kern/auth/sessie";
import { vereisOnderdeel } from "@/kern/tegels";
import { foutAntwoord } from "@/kern/api-fout";
import { uploadAfbeelding } from "@/modules/handboek/service";

/** Afbeelding uploaden vanuit de editor. De service controleert of je deze pagina mag bewerken. */
export async function POST(request: Request, { params }: RouteContext<"/api/handboek/paginas/[id]/afbeeldingen">) {
  const r = await apiGebruiker(request);
  if ("antwoord" in r) return r.antwoord;
  try {
    await vereisOnderdeel(r.gebruiker.id, "handboek"); // verborgen onderdeel (SPEC §13.29)
    const bestand = (await request.formData()).get("bestand");
    if (!(bestand instanceof File)) return Response.json({ fout: "Geen bestand" }, { status: 400 });
    const res = await uploadAfbeelding(r.gebruiker.id, (await params).id, {
      naam: bestand.name,
      type: bestand.type,
      data: new Uint8Array(await bestand.arrayBuffer()),
    });
    return Response.json(res, { status: 201 });
  } catch (fout) {
    return foutAntwoord(fout);
  }
}
