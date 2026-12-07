ALTER TABLE "fellowships" ADD COLUMN "audience" text DEFAULT 'recovery' NOT NULL;--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "source_name" text;--> statement-breakpoint
ALTER TABLE "meetings" ADD COLUMN "approximate" boolean DEFAULT false NOT NULL;