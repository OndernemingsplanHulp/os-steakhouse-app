CREATE TABLE "inlog_poging" (
	"sleutel" text PRIMARY KEY NOT NULL,
	"aantal" integer NOT NULL,
	"sinds" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "logboek" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"op" timestamp with time zone DEFAULT now() NOT NULL,
	"door" text NOT NULL,
	"actie" text NOT NULL,
	"over" text,
	"details" text
);
--> statement-breakpoint
ALTER TABLE "gebruiker" ADD COLUMN "uitgezet_op" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessie" ADD COLUMN "eigen_apparaat" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sessie" ADD COLUMN "laatst_actief" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "logboek" ADD CONSTRAINT "logboek_door_gebruiker_id_fk" FOREIGN KEY ("door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "logboek" ADD CONSTRAINT "logboek_over_gebruiker_id_fk" FOREIGN KEY ("over") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "logboek_op_idx" ON "logboek" USING btree ("op");--> statement-breakpoint
-- Logboek (SPEC §7.2): append-only. Toevoegen alleen op eigen naam, lezen alleen beheerder.
ALTER TABLE logboek ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE logboek FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY logboek_lezen ON logboek FOR SELECT TO os_app USING (app.is_beheerder());
--> statement-breakpoint
CREATE POLICY logboek_toevoegen ON logboek FOR INSERT TO os_app WITH CHECK (door = app.huidige_gebruiker());
--> statement-breakpoint
REVOKE UPDATE, DELETE ON logboek FROM os_app;
--> statement-breakpoint
GRANT SELECT, INSERT ON logboek TO os_app;
