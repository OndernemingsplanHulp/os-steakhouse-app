CREATE TABLE "registratie" (
	"id" uuid PRIMARY KEY NOT NULL,
	"formulier_id" uuid NOT NULL,
	"formulier_versie_id" uuid NOT NULL,
	"vestiging_id" uuid NOT NULL,
	"datum" date NOT NULL,
	"waarden" jsonb NOT NULL,
	"uitkomsten" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"ingevuld_door" text NOT NULL,
	"opgeslagen_op" timestamp with time zone DEFAULT now() NOT NULL,
	"vorige_id" uuid,
	"origineel_id" uuid NOT NULL,
	"correctie_reden" text,
	CONSTRAINT "registratie_correctie" CHECK (("registratie"."vorige_id" is null and "registratie"."correctie_reden" is null and "registratie"."origineel_id" = "registratie"."id")
       or ("registratie"."vorige_id" is not null and length(btrim("registratie"."correctie_reden")) > 0 and "registratie"."origineel_id" <> "registratie"."id"))
);
--> statement-breakpoint
CREATE TABLE "registratie_concept" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"formulier_id" uuid NOT NULL,
	"formulier_versie_id" uuid NOT NULL,
	"vestiging_id" uuid NOT NULL,
	"datum" date NOT NULL,
	"waarden" jsonb NOT NULL,
	"bijgewerkt_door" text NOT NULL,
	"bijgewerkt_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "registratie_concept_dag" UNIQUE("formulier_id","vestiging_id","datum")
);
--> statement-breakpoint
CREATE TABLE "registratie_formulier" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vestiging_id" uuid,
	"naam" text NOT NULL,
	"rekenmodel" text,
	"aliassen" text[] DEFAULT '{}'::text[] NOT NULL,
	"volgorde" integer DEFAULT 0 NOT NULL,
	"gearchiveerd" boolean DEFAULT false NOT NULL,
	"aangemaakt_door" text NOT NULL,
	"aangemaakt_op" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registratie_formulier_versie" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"formulier_id" uuid NOT NULL,
	"versienummer" integer NOT NULL,
	"naam" text NOT NULL,
	"definitie" jsonb NOT NULL,
	"gepubliceerd_door" text NOT NULL,
	"gepubliceerd_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "registratie_formulier_versie_nummer" UNIQUE("formulier_id","versienummer"),
	CONSTRAINT "registratie_formulier_versie_formulier_id" UNIQUE("formulier_id","id")
);
--> statement-breakpoint
ALTER TABLE "registratie" ADD CONSTRAINT "registratie_formulier_id_registratie_formulier_id_fk" FOREIGN KEY ("formulier_id") REFERENCES "public"."registratie_formulier"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie" ADD CONSTRAINT "registratie_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie" ADD CONSTRAINT "registratie_ingevuld_door_gebruiker_id_fk" FOREIGN KEY ("ingevuld_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie" ADD CONSTRAINT "registratie_vorige_id_registratie_id_fk" FOREIGN KEY ("vorige_id") REFERENCES "public"."registratie"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie" ADD CONSTRAINT "registratie_versie_fk" FOREIGN KEY ("formulier_id","formulier_versie_id") REFERENCES "public"."registratie_formulier_versie"("formulier_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_concept" ADD CONSTRAINT "registratie_concept_formulier_id_registratie_formulier_id_fk" FOREIGN KEY ("formulier_id") REFERENCES "public"."registratie_formulier"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_concept" ADD CONSTRAINT "registratie_concept_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_concept" ADD CONSTRAINT "registratie_concept_bijgewerkt_door_gebruiker_id_fk" FOREIGN KEY ("bijgewerkt_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_concept" ADD CONSTRAINT "registratie_concept_versie_fk" FOREIGN KEY ("formulier_id","formulier_versie_id") REFERENCES "public"."registratie_formulier_versie"("formulier_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_formulier" ADD CONSTRAINT "registratie_formulier_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_formulier" ADD CONSTRAINT "registratie_formulier_aangemaakt_door_gebruiker_id_fk" FOREIGN KEY ("aangemaakt_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_formulier_versie" ADD CONSTRAINT "registratie_formulier_versie_formulier_id_registratie_formulier_id_fk" FOREIGN KEY ("formulier_id") REFERENCES "public"."registratie_formulier"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registratie_formulier_versie" ADD CONSTRAINT "registratie_formulier_versie_gepubliceerd_door_gebruiker_id_fk" FOREIGN KEY ("gepubliceerd_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "registratie_vestiging_datum_idx" ON "registratie" USING btree ("vestiging_id","datum");--> statement-breakpoint
CREATE INDEX "registratie_origineel_idx" ON "registratie" USING btree ("origineel_id");--> statement-breakpoint
CREATE UNIQUE INDEX "registratie_een_per_dag" ON "registratie" USING btree ("formulier_id","vestiging_id","datum") WHERE "registratie"."vorige_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "registratie_vorige_uniek" ON "registratie" USING btree ("vorige_id") WHERE "registratie"."vorige_id" is not null;--> statement-breakpoint
CREATE INDEX "registratie_formulier_vestiging_idx" ON "registratie_formulier" USING btree ("vestiging_id");