"use server";
import { foutMelding } from "@/kern/fouten";
import { kiesWachtwoord } from "@/kern/gebruikers/service";

/** Zonder inlog: de geheime link is het bewijs. Controle, verbruik en hashing in de kernfunctie. */
export async function kiesWachtwoordActie(token: string, wachtwoord: string): Promise<{ ok: true } | { ok: false; fout: string }> {
  try {
    await kiesWachtwoord(token, wachtwoord);
    return { ok: true };
  } catch (fout) {
    return { ok: false, fout: foutMelding(fout) };
  }
}
