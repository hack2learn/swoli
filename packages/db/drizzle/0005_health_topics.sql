CREATE TABLE "health_topics" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"language" text NOT NULL,
	"medline_id" integer NOT NULL,
	"title" text NOT NULL,
	"also_called" text[] DEFAULT '{}'::text[] NOT NULL,
	"summary_html" text NOT NULL,
	"source_url" text NOT NULL,
	"source_date" date NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "health_topics_slug_language_uq" ON "health_topics" USING btree ("slug","language");--> statement-breakpoint
-- The importer refreshes health topics (it never deletes one); the website only reads them.
GRANT SELECT, INSERT, UPDATE ON "health_topics" TO "importer";--> statement-breakpoint
GRANT USAGE, SELECT ON SEQUENCE "health_topics_id_seq" TO "importer";
