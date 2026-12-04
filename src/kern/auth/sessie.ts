import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type IngelogdeGebruiker = { id: string; naam: string; tweeStapsAan: boolean };

async function huidigeSessie(h: Headers): Promise<IngelogdeGebruiker | null> {
  const sessie = await auth.api.getSession({ headers: h });
  if (!sessie) return null;
  return {
    id: sessie.user.id,
    naam: sessie.user.name,
    tweeStapsAan:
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
