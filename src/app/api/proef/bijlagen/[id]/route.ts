import { apiGebruiker } from "@/kern/auth/sessie";
import { foutAntwoord } from "@/kern/api-fout";
import { haalBijlage } from "@/modules/proef/service";

export async function GET(request: Request, { params }: RouteContext<"/api/proef/bijlagen/[id]">) {
  const r = await apiGebruiker(request);
  if ("antwoord" in r) return r.antwoord;
  try {
    const { id } = await params;
    const bijlage = await haalBijlage(r.gebruiker.id, id);
    return new Response(Buffer.from(bijlage.data), {
      headers: {
        "Content-Type": bijlage.mimeType,
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(bijlage.bestandsnaam)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (fout) {
    return foutAntwoord(fout);
  }
}
