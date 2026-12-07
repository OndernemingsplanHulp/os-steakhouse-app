CREATE TABLE "handboek_import" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bestandsnaam" text NOT NULL,
	"samenvatting" jsonb NOT NULL,
	"door" text NOT NULL,
	"op" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "handboek_pagina" ADD COLUMN "import_sleutel" text;--> statement-breakpoint
ALTER TABLE "handboek_versie" ADD COLUMN "import_id" uuid;--> statement-breakpoint
ALTER TABLE "handboek_versie" ADD COLUMN "import_vingerafdruk" text;--> statement-breakpoint
ALTER TABLE "handboek_import" ADD CONSTRAINT "handboek_import_door_gebruiker_id_fk" FOREIGN KEY ("door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_versie" ADD CONSTRAINT "handboek_versie_import_id_handboek_import_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."handboek_import"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "handboek_pagina_import_sleutel" ON "handboek_pagina" USING btree ("import_sleutel") WHERE "handboek_pagina"."import_sleutel" is not null;