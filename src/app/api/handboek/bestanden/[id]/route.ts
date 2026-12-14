import { apiGebruiker } from "@/kern/auth/sessie";
import { vereisOnderdeel } from "@/kern/tegels";
import { foutAntwoord } from "@/kern/api-fout";
import { haalBestand } from "@/modules/handboek/service";

/** Bestand uit het handboek, alleen ná rechtencontrole. Afbeeldingen inline, de rest als download. */
export async function GET(request: Request, { params }: RouteContext<"/api/handboek/bestanden/[id]">) {
  const r = await apiGebruiker(request);
  if ("antwoord" in r) return r.antwoord;
  try {
    await vereisOnderdeel(r.gebruiker.id, "handboek"); // verborgen onderdeel (SPEC §13.29)
    const bestand = await haalBestand(r.gebruiker.id, (await params).id);
    const inline = bestand.mimeType.startsWith("image/");
    return new Response(Buffer.from(bestand.data), {
      headers: {
        "Content-Type": bestand.mimeType,
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(bestand.bestandsnaam)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (fout) {
    return foutAntwoord(fout);
  }
}
