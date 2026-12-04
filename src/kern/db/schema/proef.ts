/**
 * TIJDELIJK (M0): proeftabellen voor de autorisatieproef. Worden in M1 vervangen door het
 * handboek; het patroon (vestiging_id + RLS + downloads na rechtencontrole) blijft.
 */
import { foreignKey, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { gebruiker } from "./auth";
import { vestiging } from "./kern";

export const proefItem = pgTable(
  "proef_item",
  {
    id: uuid().primaryKey().defaultRandom(),
    vestigingId: uuid()
      .notNull()
      .references(() => vestiging.id),
    titel: text().notNull(),
    aangemaaktDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    aangemaaktOp: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("proef_item_vestiging_idx").on(t.vestigingId),
    unique("proef_item_id_vestiging").on(t.id, t.vestigingId),
  ],
);

export const proefBijlage = pgTable(
  "proef_bijlage",
  {
    id: uuid().primaryKey().defaultRandom(),
    proefItemId: uuid().notNull(),
    // Gedupliceerd van het item zodat RLS zonder join kan filteren; samengestelde FK
    // garandeert dat het gelijk is aan de vestiging van het item.
    vestigingId: uuid()
      .notNull()
      .references(() => vestiging.id),
    opslagSleutel: text().notNull().unique(),
    bestandsnaam: text().notNull(),
    mimeType: text().notNull(),
    grootte: integer().notNull(),
    geuploadDoor: text()
      .notNull()
      .references(() => gebruiker.id),
    geuploadOp: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("proef_bijlage_vestiging_idx").on(t.vestigingId),
    foreignKey({
      name: "proef_bijlage_item_vestiging_fk",
      columns: [t.proefItemId, t.vestigingId],
      foreignColumns: [proefItem.id, proefItem.vestigingId],
    }).onDelete("cascade"),
  ],
);
