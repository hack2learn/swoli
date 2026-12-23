CREATE TABLE "events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"source_id" text NOT NULL,
	"addiction" text NOT NULL,
	"kind" text NOT NULL,
	"city" text NOT NULL,
	"title" text NOT NULL,
	"organization" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"timezone" text NOT NULL,
	"all_day" boolean DEFAULT false NOT NULL,
	"location_name" text,
	"address" text,
	"latitude" double precision,
	"longitude" double precision,
	"online" boolean DEFAULT false NOT NULL,
	"source_url" text NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "events_source_uq" ON "events" USING btree ("source","source_id");--> statement-breakpoint
CREATE INDEX "events_ends_idx" ON "events" USING btree ("ends_at");--> statement-breakpoint
-- The importer replaces each feed's events; the website only reads them.
GRANT SELECT, INSERT, UPDATE, DELETE ON "events" TO "importer";--> statement-breakpoint
GRANT USAGE, SELECT ON SEQUENCE "events_id_seq" TO "importer";
