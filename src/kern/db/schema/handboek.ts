/**
 * Handboek (SPEC §10.1). Hoofdstukken zijn organisatiebreed; pagina's hebben een bereik
 * (vestiging_id NULL = algemeen). Elke opslag is een nieuwe versie (append-only); welke versie
 * zichtbaar is voor lezers staat in `gepubliceerde_versie_id`, met een append-only
 * publicatiegeschiedenis zodat te achterhalen is wat er op een datum stond.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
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

export const handboekHoofdstuk = pgTable("handboek_hoofdstuk", {
  id: uuid().primaryKey().defaultRandom(),
  naam: text().notNull(),
  omschrijving: text(),
  icoon: text().notNull().default("boek"),
  volgorde: integer().notNull().default(0),
  gearchiveerd: boolean().notNull().default(false),
  verborgen: boolean().notNull().default(false),
  // Sectienummer ("3"), bijgewerkt bij elke structuurwijziging door een beheerder (nummering.ts).
  nummer: text(),
  aangemaaktOp: tijd().notNull().defaultNow(),
});

export const handboekPagina = pgTable(
  "handboek_pagina",
  {
    id: uuid().primaryKey().defaultRandom(),
    hoofdstukId: uuid()
      .notNull()
      .references(() => handboekHoofdstuk.id),
    // NULL = algemeen (alle vestigingen).
    vestigingId: uuid().references(() => vestiging.id),
    titel: text().notNull(),
    volgorde: integer().notNull().default(0),
    gepubliceerdeVersieId: uuid().references((): AnyPgColumn => handboekVersie.id),
    gearchiveerd: boolean().notNull().default(false),
    verborgen: boolean().notNull().default(false),
    // Sectienummer ("3.1.2"), bijgewerkt bij elke structuurwijziging door een beheerder (nummering.ts).
    nummer: text(),
    aangemaaktDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    aangemaaktOp: tijd().notNull().defaultNow(),
    // Welke Word-sectie bij deze pagina hoort (hoofdstuk + titel + vestiging, genormaliseerd).
    // Alleen voor de herkenning bij een volgende import; nooit zichtbaar of in te voeren.
    importSleutel: text(),
  },
  (t) => [
    index("handboek_pagina_hoofdstuk_idx").on(t.hoofdstukId),
    index("handboek_pagina_vestiging_idx").on(t.vestigingId),
    uniqueIndex("handboek_pagina_import_sleutel").on(t.importSleutel).where(sql`${t.importSleutel} is not null`),
  ],
);

/** Eén bevestigde import van een Word-handboek (SPEC §10.1.1): wie, wanneer, welk bestand. */
export const handboekImport = pgTable("handboek_import", {
  id: uuid().primaryKey().defaultRandom(),
  bestandsnaam: text().notNull(),
  samenvatting: jsonb().notNull(),
  door: text()
    .notNull()
    .references(() => gebruiker.id),
  op: tijd().notNull().defaultNow(),
});

export const handboekBronEnum = pgEnum("handboek_bron", ["handmatig", "import", "ai", "herstel"]);

export const handboekVersie = pgTable(
  "handboek_versie",
  {
    id: uuid().primaryKey().defaultRandom(),
    paginaId: uuid()
      .notNull()
      .references(() => handboekPagina.id),
    versienummer: integer().notNull(),
    titel: text().notNull(),
    inhoud: jsonb().notNull(),
    bron: handboekBronEnum().notNull().default("handmatig"),
    // Bij herstel: de versie waarvan de inhoud is overgenomen.
    hersteldVanId: uuid(),
    // Bij import: welke import, en een vingerafdruk van de Word-inhoud om wijzigingen te herkennen.
    importId: uuid().references(() => handboekImport.id),
    importVingerafdruk: text(),
    gewijzigdDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    gewijzigdOp: tijd().notNull().defaultNow(),
  },
  (t) => [
    unique("handboek_versie_nummer").on(t.paginaId, t.versienummer),
    unique("handboek_versie_pagina_id").on(t.paginaId, t.id),
  ],
);

export const handboekPublicatieActieEnum = pgEnum("handboek_publicatie_actie", ["gepubliceerd", "ingetrokken"]);

export const handboekPublicatie = pgTable(
  "handboek_publicatie",
  {
    id: uuid().primaryKey().defaultRandom(),
    paginaId: uuid()
      .notNull()
      .references(() => handboekPagina.id),
    versieId: uuid(),
    actie: handboekPublicatieActieEnum().notNull(),
    door: text()
      .notNull()
      .references(() => gebruiker.id),
    op: tijd().notNull().defaultNow(),
  },
  (t) => [
    index("handboek_publicatie_pagina_idx").on(t.paginaId),
    foreignKey({
      name: "handboek_publicatie_versie_fk",
      columns: [t.paginaId, t.versieId],
      foreignColumns: [handboekVersie.paginaId, handboekVersie.id],
    }),
  ],
);

/** Bestanden bij een pagina (afbeeldingen in de tekst, later ook pdf-bijlagen). */
export const handboekBijlage = pgTable(
  "handboek_bijlage",
  {
    id: uuid().primaryKey().defaultRandom(),
    paginaId: uuid()
      .notNull()
      .references(() => handboekPagina.id),
    opslagSleutel: text().notNull().unique(),
    bestandsnaam: text().notNull(),
    mimeType: text().notNull(),
    grootte: integer().notNull(),
    geuploadDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    geuploadOp: tijd().notNull().defaultNow(),
  },
  (t) => [index("handboek_bijlage_pagina_idx").on(t.paginaId)],
);

const bytes = customType<{ data: Uint8Array; driverData: Buffer }>({
  dataType: () => "bytea",
  toDriver: (d) => Buffer.from(d),
  fromDriver: (d) => new Uint8Array(d),
});

/** Inhoud van een bestand; apart van handboek_bijlage zodat gewone queries hem nooit meelezen. */
export const handboekBestand = pgTable("handboek_bestand", {
  sleutel: text()
    .primaryKey()
    .references(() => handboekBijlage.opslagSleutel, { onDelete: "cascade" }),
  data: bytes().notNull(),
});
