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
  /** Inklokken: link naar Nostradamus van deze vestiging (alleen https; SPEC §13.17). */
  nostradamusUrl: text(),
  aangemaaktOp: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Tegels van het startscherm (SPEC §13.29): voor welke rollen een tegel verborgen is. Verborgen
 * = ook het onderdeel zelf dicht voor die rol. De beheerder ziet altijd alles. Geen rij = zichtbaar.
 */
export const startschermTegel = pgTable("startscherm_tegel", {
  sleutel: text().primaryKey(),
  verborgenVoor: rolEnum().array().notNull().default(sql`'{}'`),
  gewijzigdOp: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Volgorde van de tegels op het startscherm, per vestiging (besluit eigenaar 2026-12-30). NULL = voor
 * wie bij meer vestigingen hoort (beheerders). Geen rij = standaardvolgorde.
 */
export const startschermVolgorde = pgTable(
  "startscherm_volgorde",
  {
    id: uuid().primaryKey().defaultRandom(),
    vestigingId: uuid().references(() => vestiging.id),
    volgorde: text().array().notNull(),
    gewijzigdOp: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("startscherm_volgorde_vestiging_uniek").on(t.vestigingId).nullsNotDistinct()],
);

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

/** Logboek van accountwijzigingen (SPEC §7.2). Alleen toevoegen; lezen alleen beheerder (RLS). Nooit geheimen. */
export const logboek = pgTable(
  "logboek",
  {
    id: uuid().primaryKey().defaultRandom(),
    op: timestamp({ withTimezone: true }).notNull().defaultNow(),
    door: text()
      .notNull()
      .references(() => gebruiker.id),
    actie: text().notNull(),
    over: text().references(() => gebruiker.id),
    details: text(),
  },
  (t) => [index("logboek_op_idx").on(t.op)],
);
