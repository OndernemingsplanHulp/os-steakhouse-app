CREATE TYPE "public"."handboek_bron" AS ENUM('handmatig', 'import', 'ai', 'herstel');--> statement-breakpoint
CREATE TYPE "public"."handboek_publicatie_actie" AS ENUM('gepubliceerd', 'ingetrokken');--> statement-breakpoint
CREATE TABLE "handboek_hoofdstuk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"naam" text NOT NULL,
	"omschrijving" text,
	"icoon" text DEFAULT 'boek' NOT NULL,
	"volgorde" integer DEFAULT 0 NOT NULL,
	"gearchiveerd" boolean DEFAULT false NOT NULL,
	"aangemaakt_op" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "handboek_pagina" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"hoofdstuk_id" uuid NOT NULL,
	"vestiging_id" uuid,
	"titel" text NOT NULL,
	"volgorde" integer DEFAULT 0 NOT NULL,
	"gepubliceerde_versie_id" uuid,
	"gearchiveerd" boolean DEFAULT false NOT NULL,
	"aangemaakt_door" text NOT NULL,
	"aangemaakt_op" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "handboek_publicatie" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pagina_id" uuid NOT NULL,
	"versie_id" uuid,
	"actie" "handboek_publicatie_actie" NOT NULL,
	"door" text NOT NULL,
	"op" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "handboek_versie" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pagina_id" uuid NOT NULL,
	"versienummer" integer NOT NULL,
	"titel" text NOT NULL,
	"inhoud" jsonb NOT NULL,
	"bron" "handboek_bron" DEFAULT 'handmatig' NOT NULL,
	"hersteld_van_id" uuid,
	"gewijzigd_door" text NOT NULL,
	"gewijzigd_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "handboek_versie_nummer" UNIQUE("pagina_id","versienummer"),
	CONSTRAINT "handboek_versie_pagina_id" UNIQUE("pagina_id","id")
);
--> statement-breakpoint
ALTER TABLE "handboek_pagina" ADD CONSTRAINT "handboek_pagina_hoofdstuk_id_handboek_hoofdstuk_id_fk" FOREIGN KEY ("hoofdstuk_id") REFERENCES "public"."handboek_hoofdstuk"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_pagina" ADD CONSTRAINT "handboek_pagina_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_pagina" ADD CONSTRAINT "handboek_pagina_gepubliceerde_versie_id_handboek_versie_id_fk" FOREIGN KEY ("gepubliceerde_versie_id") REFERENCES "public"."handboek_versie"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_pagina" ADD CONSTRAINT "handboek_pagina_aangemaakt_door_gebruiker_id_fk" FOREIGN KEY ("aangemaakt_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_publicatie" ADD CONSTRAINT "handboek_publicatie_pagina_id_handboek_pagina_id_fk" FOREIGN KEY ("pagina_id") REFERENCES "public"."handboek_pagina"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_publicatie" ADD CONSTRAINT "handboek_publicatie_door_gebruiker_id_fk" FOREIGN KEY ("door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_publicatie" ADD CONSTRAINT "handboek_publicatie_versie_fk" FOREIGN KEY ("pagina_id","versie_id") REFERENCES "public"."handboek_versie"("pagina_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_versie" ADD CONSTRAINT "handboek_versie_pagina_id_handboek_pagina_id_fk" FOREIGN KEY ("pagina_id") REFERENCES "public"."handboek_pagina"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handboek_versie" ADD CONSTRAINT "handboek_versie_gewijzigd_door_gebruiker_id_fk" FOREIGN KEY ("gewijzigd_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "handboek_pagina_hoofdstuk_idx" ON "handboek_pagina" USING btree ("hoofdstuk_id");--> statement-breakpoint
CREATE INDEX "handboek_pagina_vestiging_idx" ON "handboek_pagina" USING btree ("vestiging_id");--> statement-breakpoint
CREATE INDEX "handboek_publicatie_pagina_idx" ON "handboek_publicatie" USING btree ("pagina_id");