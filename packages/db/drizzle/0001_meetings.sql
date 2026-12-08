CREATE TABLE "fellowships" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"addictions" text[] NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meetings" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"source_id" text NOT NULL,
	"fellowship" text NOT NULL,
	"name" text NOT NULL,
	"weekday" smallint NOT NULL,
	"start_time" time NOT NULL,
	"duration_minutes" integer,
	"timezone" text,
	"venue" text NOT NULL,
	"location_name" text,
	"address" text,
	"city" text,
	"region" text,
	"postal_code" text,
	"country" text,
	"latitude" double precision,
	"longitude" double precision,
	"geo" geography(Point,4326),
	"online_url" text,
	"online_phone" text,
	"formats" text[] DEFAULT '{}'::text[] NOT NULL,
	"source_formats" text[] DEFAULT '{}'::text[] NOT NULL,
	"language" text,
	"notes" text,
	"source_url" text,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_fellowship_fellowships_slug_fk" FOREIGN KEY ("fellowship") REFERENCES "public"."fellowships"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "meetings_source_uq" ON "meetings" USING btree ("source","source_id");--> statement-breakpoint
CREATE INDEX "meetings_geo_idx" ON "meetings" USING gist ("geo");--> statement-breakpoint
CREATE INDEX "meetings_weekday_idx" ON "meetings" USING btree ("weekday");--> statement-breakpoint
CREATE INDEX "meetings_fellowship_idx" ON "meetings" USING btree ("fellowship");--> statement-breakpoint
CREATE INDEX "meetings_source_seen_idx" ON "meetings" USING btree ("source","last_seen_at");
--> statement-breakpoint
-- The importer role (created by the migration function) refreshes meetings; the website only reads them.
GRANT SELECT ON "fellowships" TO "importer";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "meetings" TO "importer";--> statement-breakpoint
GRANT USAGE, SELECT ON SEQUENCE "meetings_id_seq" TO "importer";
