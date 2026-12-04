CREATE TABLE "handboek_bijlage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pagina_id" uuid NOT NULL,
	"opslag_sleutel" text NOT NULL,
	"bestandsnaam" text NOT NULL,
	"mime_type" text NOT NULL,
	"grootte" integer NOT NULL,
	"geupload_door" text NOT NULL,
	"geupload_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "handboek_bijlage_opslagSleutel_unique" UNIQUE("opslag_sleutel")
);
--> statement-breakpoint
ALTER TABLE "handboek_bijlage" ADD CONSTRAINT "handboek_bijlage_pagina_id_handboek_pagina_id_fk" FOREIGN KEY ("pagina_id") REFERENCES "public"."handboek_pagina"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_bijlage" ADD CONSTRAINT "handboek_bijlage_geupload_door_gebruiker_id_fk" FOREIGN KEY ("geupload_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "handboek_bijlage_pagina_idx" ON "handboek_bijlage" USING btree ("pagina_id");