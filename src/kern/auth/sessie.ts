import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/kern/db/client";
import { sessie as sessieTabel } from "@/kern/db/schema";
import { auth } from "./auth";
import { INACTIEF_MS, tweeStapsVerplicht } from "./regels";

/** `tweeStapsAan`: aan de eis voor tweestapsverificatie is voldaan (of hij is niet verplicht). */
export type IngelogdeGebruiker = { id: string; naam: string; tweeStapsAan: boolean };

async function huidigeSessie(h: Headers): Promise<IngelogdeGebruiker | null> {
  const sessie = await auth.api.getSession({ headers: h });
  if (!sessie || sessie.user.uitgezetOp) return null;
  // Gedeeld scherm: na 30 minuten niets doen is de sessie voorbij. Hooguit één keer per minuut bijwerken.
  const stil = Date.now() - (sessie.session.laatstActief ?? sessie.session.createdAt).getTime();
  const dezeSessie = eq(sessieTabel.id, sessie.session.id);
  if (!sessie.session.eigenApparaat && stil > INACTIEF_MS) {
    await db.delete(sessieTabel).where(dezeSessie);
    return null;
  }
  if (stil > 60_000) await db.update(sessieTabel).set({ laatstActief: new Date() }).where(dezeSessie);
  return {
    id: sessie.user.id,
    naam: sessie.user.name,
    tweeStapsAan:
      !tweeStapsVerplicht() ||
      sessie.user.twoFactorEnabled === true ||
      // TIJDELIJK (testfase): sessie via de testinlogknop slaat tweestaps over; nooit in productie.
      (process.env.NODE_ENV !== "production" && sessie.session.testInlog === true),
  };
}

/** Voor pagina's: niet ingelogd → inlogscherm; geen tweestapsverificatie → instellen. */
export async function vereisGebruiker(): Promise<IngelogdeGebruiker> {
  const gebruiker = await huidigeSessie(await headers());
  if (!gebruiker) redirect("/inloggen");
  if (!gebruiker.tweeStapsAan) redirect("/tweestaps-instellen");
  return gebruiker;
}

/** Voor de instelpagina: wel ingelogd, tweestapsverificatie nog niet aan. */
export async function vereisGebruikerZonderTweeStaps(): Promise<IngelogdeGebruiker> {
  const gebruiker = await huidigeSessie(await headers());
  if (!gebruiker) redirect("/inloggen");
  if (gebruiker.tweeStapsAan) redirect("/");
  return gebruiker;
}

/** Voor API-routes: geeft de gebruiker of een foutantwoord (401/403). */
export async function apiGebruiker(
  request: Request,
): Promise<{ gebruiker: IngelogdeGebruiker } | { antwoord: Response }> {
  const gebruiker = await huidigeSessie(request.headers);
  if (!gebruiker) return { antwoord: Response.json({ fout: "Niet ingelogd" }, { status: 401 }) };
  if (!gebruiker.tweeStapsAan) {
    return { antwoord: Response.json({ fout: "Tweestapsverificatie nog niet ingesteld" }, { status: 403 }) };
  }
  return { gebruiker };
}

/** Voor server actions: de gebruiker, of null als niet (volledig) ingelogd. */
export async function actieGebruiker(): Promise<IngelogdeGebruiker | null> {
  const gebruiker = await huidigeSessie(await headers());
  return gebruiker?.tweeStapsAan ? gebruiker : null;
}
