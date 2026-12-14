ALTER TABLE "handboek_hoofdstuk" ADD COLUMN "verborgen" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "handboek_pagina" ADD COLUMN "verborgen" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "registratie_formulier" ADD COLUMN "verborgen" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "registratie_formulier" ADD COLUMN "afvinken" boolean DEFAULT false NOT NULL;