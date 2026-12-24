CREATE TABLE "daily_readings" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"set" text NOT NULL,
	"day" smallint NOT NULL,
	"theme" text NOT NULL,
	"angle" text NOT NULL,
	"quote" text NOT NULL,
	"reflection" text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "daily_readings_set_day_uq" ON "daily_readings" USING btree ("set","day");