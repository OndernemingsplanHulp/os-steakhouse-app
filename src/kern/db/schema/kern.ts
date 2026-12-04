/**
 * Kern: vestigingen en rol-toewijzingen (SPEC §3–§5). Rechten per rol staan in code
 * (src/kern/rechten), niet in tabellen — wijzigen kan alleen via code + tests.
 */
import { sql } from "drizzle-orm";
import { check, index, pgEnum, pgTable, text, timestamp, unique, uuid, boolean } from "drizzle-orm/pg-core";
import { gebruiker } from "./auth";

export const rolEnum = pgEnum("rol", ["org_beheerder", "vestigingsmanager", "medewerker"]);

export const vestiging = pgTable("vestiging", {
  id: uuid().primaryKey().defaultRandom(),
  code: text().notNull().unique(),
  naam: text().notNull(),
  actief: boolean().notNull().default(true),
  aangemaaktOp: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const gebruikerRol = pgTable(
  "gebruiker_rol",
  {
    id: uuid().primaryKey().defaultRandom(),
    gebruikerId: text()
      .notNull()
      .references(() => gebruiker.id, { onDelete: "cascade" }),
    rol: rolEnum().notNull(),
    // NULL = hele organisatie; alleen toegestaan voor org_beheerder.
    vestigingId: uuid().references(() => vestiging.id),
    toegekendDoor: text().references(() => gebruiker.id),
    toegekendOp: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("gebruiker_rol_uniek").on(t.gebruikerId, t.rol, t.vestigingId).nullsNotDistinct(),
    index("gebruiker_rol_gebruiker_vestiging_idx").on(t.gebruikerId, t.vestigingId),
    check(
      "gebruiker_rol_bereik",
      sql`(${t.rol} = 'org_beheerder' and ${t.vestigingId} is null) or (${t.rol} <> 'org_beheerder' and ${t.vestigingId} is not null)`,
    ),
  ],
);
