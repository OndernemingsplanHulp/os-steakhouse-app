/**
 * Registraties (SPEC §10.2). Een formulier (sjabloon) hoort bij één vestiging of is algemeen
 * (vestiging_id NULL). Elke publicatie is een nieuwe, onveranderbare formulierversie. Ingevulde
 * registraties zijn append-only: een correctie is een nieuwe rij die naar de vorige verwijst.
 * Een concept (nog niet afgerond) staat apart en mag wél worden bijgewerkt.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { gebruiker } from "./auth";
import { vestiging } from "./kern";

const tijd = () => timestamp({ withTimezone: true });

export const registratieFormulier = pgTable(
  "registratie_formulier",
  {
    id: uuid().primaryKey().defaultRandom(),
    // NULL = algemeen (alle vestigingen).
    vestigingId: uuid().references(() => vestiging.id),
    naam: text().notNull(),
    // "formulier" = registratie (§10.2); "taak" = lijst van Taken & checklists (§10.5).
    soort: text().notNull().default("formulier"),
    // Vaste rekenwijze in code (bijv. kastelling); alleen via code/installatie te zetten.
    rekenmodel: text(),
    // Eerdere of andere namen waaronder het handboek naar dit formulier verwijst.
    aliassen: text().array().notNull().default(sql`'{}'::text[]`),
    volgorde: integer().notNull().default(0),
    gearchiveerd: boolean().notNull().default(false),
    /** Verborgen voor managers (en later medewerkers); beheerder ziet het gedimd (SPEC §13.28). */
    verborgen: boolean().notNull().default(false),
    /** Alleen bij werklijsten (soort taak): afvinken en afronden aan; uit = werkdocument. */
    afvinken: boolean().notNull().default(false),
    aangemaaktDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    aangemaaktOp: tijd().notNull().defaultNow(),
  },
  (t) => [
    index("registratie_formulier_vestiging_idx").on(t.vestigingId),
    check("registratie_formulier_soort", sql`${t.soort} in ('formulier', 'taak')`),
  ],
);

export const registratieFormulierVersie = pgTable(
  "registratie_formulier_versie",
  {
    id: uuid().primaryKey().defaultRandom(),
    formulierId: uuid()
      .notNull()
      .references(() => registratieFormulier.id),
    versienummer: integer().notNull(),
    naam: text().notNull(),
    definitie: jsonb().notNull(),
    gepubliceerdDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    gepubliceerdOp: tijd().notNull().defaultNow(),
  },
  (t) => [
    unique("registratie_formulier_versie_nummer").on(t.formulierId, t.versienummer),
    unique("registratie_formulier_versie_formulier_id").on(t.formulierId, t.id),
  ],
);

/** Nog niet afgeronde registratie: één per formulier, vestiging en dag; mag worden bijgewerkt. */
export const registratieConcept = pgTable(
  "registratie_concept",
  {
    id: uuid().primaryKey().defaultRandom(),
    formulierId: uuid()
      .notNull()
      .references(() => registratieFormulier.id),
    formulierVersieId: uuid().notNull(),
    vestigingId: uuid()
      .notNull()
      .references(() => vestiging.id),
    datum: date().notNull(),
    waarden: jsonb().notNull(),
    bijgewerktDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    bijgewerktOp: tijd().notNull().defaultNow(),
  },
  (t) => [
    unique("registratie_concept_dag").on(t.formulierId, t.vestigingId, t.datum),
    foreignKey({
      name: "registratie_concept_versie_fk",
      columns: [t.formulierId, t.formulierVersieId],
      foreignColumns: [registratieFormulierVersie.formulierId, registratieFormulierVersie.id],
    }),
  ],
);

export const registratie = pgTable(
  "registratie",
  {
    id: uuid().primaryKey(),
    formulierId: uuid()
      .notNull()
      .references(() => registratieFormulier.id),
    formulierVersieId: uuid().notNull(),
    vestigingId: uuid()
      .notNull()
      .references(() => vestiging.id),
    datum: date().notNull(),
    waarden: jsonb().notNull(),
    // Uitkomsten van de berekening op het moment van opslaan (bijv. fooi), voor de historie.
    uitkomsten: jsonb().notNull().default(sql`'{}'::jsonb`),
    ingevuldDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    opgeslagenOp: tijd().notNull().defaultNow(),
    // Correctie: verwijst naar de vorige versie; origineel = de eerste versie van deze registratie.
    vorigeId: uuid().references((): AnyPgColumn => registratie.id),
    origineelId: uuid().notNull(),
    correctieReden: text(),
  },
  (t) => [
    index("registratie_vestiging_datum_idx").on(t.vestigingId, t.datum),
    index("registratie_origineel_idx").on(t.origineelId),
    // Eén afgeronde registratie per formulier, vestiging en dag.
    uniqueIndex("registratie_een_per_dag")
      .on(t.formulierId, t.vestigingId, t.datum)
      .where(sql`${t.vorigeId} is null`),
    // Een versie kan maar één keer gecorrigeerd worden (geen vertakkingen).
    uniqueIndex("registratie_vorige_uniek").on(t.vorigeId).where(sql`${t.vorigeId} is not null`),
    foreignKey({
      name: "registratie_versie_fk",
      columns: [t.formulierId, t.formulierVersieId],
      foreignColumns: [registratieFormulierVersie.formulierId, registratieFormulierVersie.id],
    }),
    check(
      "registratie_correctie",
      sql`(${t.vorigeId} is null and ${t.correctieReden} is null and ${t.origineelId} = ${t.id})
       or (${t.vorigeId} is not null and length(btrim(${t.correctieReden})) > 0 and ${t.origineelId} <> ${t.id})`,
    ),
  ],
);
