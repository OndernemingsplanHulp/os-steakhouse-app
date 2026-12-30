CREATE TABLE "startscherm_volgorde" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vestiging_id" uuid,
	"volgorde" text[] NOT NULL,
	"gewijzigd_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "startscherm_volgorde_vestiging_uniek" UNIQUE NULLS NOT DISTINCT("vestiging_id")
);
--> statement-breakpoint
ALTER TABLE "startscherm_volgorde" ADD CONSTRAINT "startscherm_volgorde_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Tegelvolgorde: lezen binnen de eigen vestiging (zonder vestiging = beheerders); wijzigen manager eigen vestiging, beheerder alles.
ALTER TABLE startscherm_volgorde ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE startscherm_volgorde FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY startscherm_volgorde_lezen ON startscherm_volgorde FOR SELECT TO os_app
  USING (app.heeft_rol_op_vestiging(vestiging_id) OR (vestiging_id IS NULL AND app.heeft_enige_rol()));
--> statement-breakpoint
CREATE POLICY startscherm_volgorde_toevoegen ON startscherm_volgorde FOR INSERT TO os_app
  WITH CHECK (app.is_beheerder() OR app.is_manager_van(vestiging_id));
--> statement-breakpoint
CREATE POLICY startscherm_volgorde_wijzigen ON startscherm_volgorde FOR UPDATE TO os_app
  USING (app.is_beheerder() OR app.is_manager_van(vestiging_id))
  WITH CHECK (app.is_beheerder() OR app.is_manager_van(vestiging_id));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON startscherm_volgorde TO os_app;
