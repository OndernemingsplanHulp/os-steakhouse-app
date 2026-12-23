/**
 * Tabellen van Better Auth (inloggen). Veldnamen volgen Better Auth (camelCase in TS,
 * snake_case in de database). Tabelnamen Nederlands via `modelName` in src/kern/auth/auth.ts.
 * Deze tabellen vallen buiten RLS en zijn alleen bereikbaar via de auth-laag (SPEC §9.8).
 */
import { bigint, boolean, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

const tijd = () => timestamp({ withTimezone: true, mode: "date" });

export const gebruiker = pgTable("gebruiker", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  username: text().unique(),
  twoFactorEnabled: boolean().default(false),
  /** Account uitgezet: inloggen kan niet meer, historie blijft staan (SPEC §6.4). NULL = actief. */
  uitgezetOp: tijd(),
  createdAt: tijd().notNull().defaultNow(),
  updatedAt: tijd().notNull().defaultNow(),
});

export const sessie = pgTable(
  "sessie",
  {
    id: text().primaryKey(),
    expiresAt: tijd().notNull(),
    token: text().notNull().unique(),
    createdAt: tijd().notNull().defaultNow(),
    updatedAt: tijd().notNull(),
    ipAddress: text(),
    userAgent: text(),
    // TIJDELIJK (testfase): sessie via de testinlogknop. Weghalen vóór livegang (M5).
    testInlog: boolean().notNull().default(false),
    /** Ingelogd op iPad of telefoon: geen uitloggen na 30 minuten niets doen. */
    eigenApparaat: boolean().notNull().default(false),
    laatstActief: tijd().notNull().defaultNow(),
    userId: text()
      .notNull()
      .references(() => gebruiker.id, { onDelete: "cascade" }),
  },
  (t) => [index("sessie_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => gebruiker.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: tijd(),
    refreshTokenExpiresAt: tijd(),
    scope: text(),
    password: text(),
    createdAt: tijd().notNull().defaultNow(),
    updatedAt: tijd().notNull(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verificatie = pgTable(
  "verificatie",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: tijd().notNull(),
    createdAt: tijd().notNull().defaultNow(),
    updatedAt: tijd().notNull().defaultNow(),
  },
  (t) => [index("verificatie_identifier_idx").on(t.identifier)],
);

export const tweeFactor = pgTable(
  "twee_factor",
  {
    id: text().primaryKey(),
    secret: text().notNull(),
    backupCodes: text().notNull(),
    userId: text()
      .notNull()
      .references(() => gebruiker.id, { onDelete: "cascade" }),
    verified: boolean().default(true),
    failedVerificationCount: integer().default(0),
    lockedUntil: tijd(),
  },
  (t) => [index("twee_factor_user_id_idx").on(t.userId), index("twee_factor_secret_idx").on(t.secret)],
);

/**
 * Inlogpogingen per naam (SPEC §6.4 Blokkering). Sleutel = hash van de getypte naam: ook onbekende
 * namen tellen mee (verraadt dus niet of een naam bestaat) en er staat nooit getypte tekst in.
 */
export const inlogPoging = pgTable("inlog_poging", {
  sleutel: text().primaryKey(),
  aantal: integer().notNull(),
  sinds: tijd().notNull().defaultNow(),
});

export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint({ mode: "number" }).notNull(),
});
