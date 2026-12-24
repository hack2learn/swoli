DROP INDEX "daily_readings_set_day_uq";--> statement-breakpoint
ALTER TABLE "daily_readings" ADD COLUMN "language" text DEFAULT 'en' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "daily_readings_set_language_day_uq" ON "daily_readings" USING btree ("set","language","day");