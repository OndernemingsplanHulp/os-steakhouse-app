import { apiGebruiker } from "@/kern/auth/sessie";
import { foutAntwoord } from "@/kern/api-fout";
import { lijstItems, maakItem } from "@/modules/proef/service";

export async function GET(request: Request) {
  const r = await apiGebruiker(request);
  if ("antwoord" in r) return r.antwoord;
  try {
    return Response.json(await lijstItems(r.gebruiker.id));
  } catch (fout) {
    return foutAntwoord(fout);
  }
}

export async function POST(request: Request) {
  const r = await apiGebruiker(request);
  if ("antwoord" in r) return r.antwoord;
  try {
    const form = await request.formData();
    const bestand = form.get("bestand");
    const item = await maakItem(r.gebruiker.id, {
      vestigingId: String(form.get("vestigingId") ?? ""),
      titel: String(form.get("titel") ?? ""),
      bestand:
        bestand instanceof File && bestand.size > 0
          ? { naam: bestand.name, type: bestand.type, data: new Uint8Array(await bestand.arrayBuffer()) }
          : undefined,
    });
    return Response.json(item, { status: 201 });
  } catch (fout) {
    return foutAntwoord(fout);
  }
}
