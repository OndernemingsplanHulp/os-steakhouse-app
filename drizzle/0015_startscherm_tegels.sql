CREATE TABLE "startscherm_tegel" (
	"sleutel" text PRIMARY KEY NOT NULL,
	"verborgen_voor" "rol"[] DEFAULT '{}' NOT NULL,
	"gewijzigd_op" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vestiging" ADD COLUMN "nostradamus_url" text;--> statement-breakpoint
-- Tegelinstellingen (SPEC §13.29): lezen voor iedereen met een rol, schrijven alleen beheerder.
ALTER TABLE startscherm_tegel ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE startscherm_tegel FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY startscherm_tegel_lezen ON startscherm_tegel FOR SELECT TO os_app
  USING (app.heeft_enige_rol());
--> statement-breakpoint
CREATE POLICY startscherm_tegel_schrijven ON startscherm_tegel FOR ALL TO os_app
  USING (app.is_beheerder()) WITH CHECK (app.is_beheerder());
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON startscherm_tegel TO os_app;
