/**
 * Rechtenlaag (SPEC §4, §9.8 laag 1). Rechten per rol staan hier in code en zijn alleen via
 * code + tests te wijzigen. Elke actie roept `vereisRecht` aan vóór er iets gebeurt.
 */
export const ROLLEN = ["org_beheerder", "vestigingsmanager", "medewerker"] as const;
export type Rol = (typeof ROLLEN)[number];

// SPEC §4.1 (deel dat gebouwd is). Handboek: algemene pagina's = algemeen.*, vestigingspagina's = vestiging.*.
export const RECHTEN = [
  "algemeen.bekijken",
  "algemeen.bewerken",
  "vestiging.bekijken",
  "vestiging.bewerken",
  // Registraties (SPEC §10.2). formulieren.beheren = formulieren van de eigen vestiging aanpassen
  // (besluit eigenaar 2026-12-07); algemene formulieren vragen algemeen.bewerken.
  "registraties.invoeren",
  "registraties.bekijken",
  "registraties.corrigeren",
  "formulieren.beheren",
  // Volgorde van de tegels op het startscherm, per vestiging (besluit eigenaar 2026-12-30).
  "startscherm.ordenen",
] as const;
export type Recht = (typeof RECHTEN)[number];

// SPEC §4.2. Medewerker: welke onderdelen precies is nog open (§13.2); M4.
const ROL_RECHTEN: Record<Rol, readonly Recht[]> = {
  org_beheerder: RECHTEN,
  vestigingsmanager: [
    "algemeen.bekijken",
    "vestiging.bekijken",
    // Handboek: vestigingspagina's van de eigen vestiging (besluit eigenaar 2026-12-07/14, SPEC §13.22).
    "vestiging.bewerken",
    "registraties.invoeren",
    "registraties.bekijken",
    "registraties.corrigeren",
    "formulieren.beheren",
    "startscherm.ordenen",
  ],
  // Registraties invullen: tot besluit over §13.18 alleen managers en beheerders (bevestigd door de eigenaar).
  medewerker: ["algemeen.bekijken", "vestiging.bekijken"],
};

export type RolToewijzing = { rol: Rol; vestigingId: string | null };

export class GeenToegangFout extends Error {
  constructor() {
    super("Geen toegang");
    this.name = "GeenToegangFout";
  }
}

/**
 * Mag de gebruiker (met deze rol-toewijzingen) dit recht uitoefenen?
 * `vestigingId` = de vestiging van het object; `null` = algemeen (organisatiebreed object):
 * dan volstaat het recht vanuit elke rol.
 */
export function kan(toewijzingen: readonly RolToewijzing[], recht: Recht, vestigingId: string | null): boolean {
  return toewijzingen.some(
    (t) =>
      ROL_RECHTEN[t.rol].includes(recht) &&
      (vestigingId === null || (t.rol === "org_beheerder" && t.vestigingId === null) || t.vestigingId === vestigingId),
  );
}

/** Vestigingen waarop de gebruiker dit recht heeft: "alle" (beheerder) of een lijst ids. */
export function toegestaneVestigingen(
  toewijzingen: readonly RolToewijzing[],
  recht: Recht,
): "alle" | string[] {
  const metRecht = toewijzingen.filter((t) => ROL_RECHTEN[t.rol].includes(recht));
  if (metRecht.some((t) => t.rol === "org_beheerder" && t.vestigingId === null)) return "alle";
  return [...new Set(metRecht.flatMap((t) => (t.vestigingId ? [t.vestigingId] : [])))];
}

/** Gooit `GeenToegangFout` als het recht ontbreekt (deny by default). */
export function vereisRecht(
  toewijzingen: readonly RolToewijzing[],
  recht: Recht,
  vestigingId: string | null,
): void {
  if (!kan(toewijzingen, recht, vestigingId)) throw new GeenToegangFout();
}

/** Organisatiebrede beheerder (rol zonder vestiging)? Voor onderdelen die niet per vestiging zijn. */
export function isBeheerder(toewijzingen: readonly RolToewijzing[]): boolean {
  return toewijzingen.some((t) => t.rol === "org_beheerder" && t.vestigingId === null);
}

/** Valt er iets te beheren (knop Beheer rechtsboven)? Wát verschilt per rol, zie de beheerpagina. */
export function magIetsBeheren(toewijzingen: readonly RolToewijzing[]): boolean {
  const formulieren = toegestaneVestigingen(toewijzingen, "formulieren.beheren");
  return isBeheerder(toewijzingen) || formulieren === "alle" || formulieren.length > 0;
}
