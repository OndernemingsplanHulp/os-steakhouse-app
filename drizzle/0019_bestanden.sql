CREATE TABLE "handboek_bestand" (
	"sleutel" text PRIMARY KEY NOT NULL,
	"data" "bytea" NOT NULL
);
--> statement-breakpoint
ALTER TABLE "handboek_bestand" ADD CONSTRAINT "handboek_bestand_sleutel_handboek_bijlage_opslag_sleutel_fk" FOREIGN KEY ("sleutel") REFERENCES "public"."handboek_bijlage"("opslag_sleutel") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Bestandsinhoud volgt de afscherming van de bijlage (en die van de pagina). Alleen toevoegen.
ALTER TABLE handboek_bestand ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE handboek_bestand FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY handboek_bestand_lezen ON handboek_bestand FOR SELECT TO os_app
  USING (EXISTS (SELECT 1 FROM handboek_bijlage b WHERE b.opslag_sleutel = handboek_bestand.sleutel));
--> statement-breakpoint
CREATE POLICY handboek_bestand_toevoegen ON handboek_bestand FOR INSERT TO os_app
  WITH CHECK (EXISTS (SELECT 1 FROM handboek_bijlage b WHERE b.opslag_sleutel = handboek_bestand.sleutel
    AND (b.geupload_door = app.huidige_gebruiker() OR app.is_beheerder())));
--> statement-breakpoint
REVOKE UPDATE, DELETE, TRUNCATE ON handboek_bestand FROM os_app;
