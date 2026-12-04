CREATE TYPE "public"."rol" AS ENUM('org_beheerder', 'vestigingsmanager', 'medewerker');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gebruiker" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"username" text,
	"two_factor_enabled" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gebruiker_email_unique" UNIQUE("email"),
	CONSTRAINT "gebruiker_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "sessie" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "sessie_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "twee_factor" (
	"id" text PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"user_id" text NOT NULL,
	"verified" boolean DEFAULT true,
	"failed_verification_count" integer DEFAULT 0,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "verificatie" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gebruiker_rol" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"gebruiker_id" text NOT NULL,
	"rol" "rol" NOT NULL,
	"vestiging_id" uuid,
	"toegekend_door" text,
	"toegekend_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gebruiker_rol_uniek" UNIQUE NULLS NOT DISTINCT("gebruiker_id","rol","vestiging_id"),
	CONSTRAINT "gebruiker_rol_bereik" CHECK (("gebruiker_rol"."rol" = 'org_beheerder' and "gebruiker_rol"."vestiging_id" is null) or ("gebruiker_rol"."rol" <> 'org_beheerder' and "gebruiker_rol"."vestiging_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "vestiging" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"naam" text NOT NULL,
	"actief" boolean DEFAULT true NOT NULL,
	"aangemaakt_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vestiging_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "proef_bijlage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"proef_item_id" uuid NOT NULL,
	"vestiging_id" uuid NOT NULL,
	"opslag_sleutel" text NOT NULL,
	"bestandsnaam" text NOT NULL,
	"mime_type" text NOT NULL,
	"grootte" integer NOT NULL,
	"geupload_door" text NOT NULL,
	"geupload_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proef_bijlage_opslagSleutel_unique" UNIQUE("opslag_sleutel")
);
--> statement-breakpoint
CREATE TABLE "proef_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vestiging_id" uuid NOT NULL,
	"titel" text NOT NULL,
	"aangemaakt_door" text NOT NULL,
	"aangemaakt_op" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proef_item_id_vestiging" UNIQUE("id","vestiging_id")
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_gebruiker_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."gebruiker"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessie" ADD CONSTRAINT "sessie_user_id_gebruiker_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."gebruiker"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "twee_factor" ADD CONSTRAINT "twee_factor_user_id_gebruiker_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."gebruiker"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gebruiker_rol" ADD CONSTRAINT "gebruiker_rol_gebruiker_id_gebruiker_id_fk" FOREIGN KEY ("gebruiker_id") REFERENCES "public"."gebruiker"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gebruiker_rol" ADD CONSTRAINT "gebruiker_rol_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gebruiker_rol" ADD CONSTRAINT "gebruiker_rol_toegekend_door_gebruiker_id_fk" FOREIGN KEY ("toegekend_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proef_bijlage" ADD CONSTRAINT "proef_bijlage_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proef_bijlage" ADD CONSTRAINT "proef_bijlage_geupload_door_gebruiker_id_fk" FOREIGN KEY ("geupload_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proef_bijlage" ADD CONSTRAINT "proef_bijlage_item_vestiging_fk" FOREIGN KEY ("proef_item_id","vestiging_id") REFERENCES "public"."proef_item"("id","vestiging_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proef_item" ADD CONSTRAINT "proef_item_vestiging_id_vestiging_id_fk" FOREIGN KEY ("vestiging_id") REFERENCES "public"."vestiging"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proef_item" ADD CONSTRAINT "proef_item_aangemaakt_door_gebruiker_id_fk" FOREIGN KEY ("aangemaakt_door") REFERENCES "public"."gebruiker"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessie_user_id_idx" ON "sessie" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "twee_factor_user_id_idx" ON "twee_factor" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "twee_factor_secret_idx" ON "twee_factor" USING btree ("secret");--> statement-breakpoint
CREATE INDEX "verificatie_identifier_idx" ON "verificatie" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "gebruiker_rol_gebruiker_vestiging_idx" ON "gebruiker_rol" USING btree ("gebruiker_id","vestiging_id");--> statement-breakpoint
CREATE INDEX "proef_bijlage_vestiging_idx" ON "proef_bijlage" USING btree ("vestiging_id");--> statement-breakpoint
CREATE INDEX "proef_item_vestiging_idx" ON "proef_item" USING btree ("vestiging_id");