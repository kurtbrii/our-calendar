CREATE SCHEMA "production";
--> statement-breakpoint
CREATE TABLE "production"."entries" (
	"id" text PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"label_id" text NOT NULL,
	"values" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entries_id_format" CHECK ("production"."entries"."id" ~ '^[A-Za-z0-9_-]{1,64}$'),
	CONSTRAINT "entries_values_object" CHECK (jsonb_typeof("production"."entries"."values") = 'object'),
	CONSTRAINT "entries_values_size" CHECK (octet_length("production"."entries"."values"::text) <= 4000)
);
--> statement-breakpoint
CREATE TABLE "production"."labels" (
	"id" text PRIMARY KEY NOT NULL,
	"color" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "labels_id_format" CHECK ("production"."labels"."id" ~ '^[a-z][a-z0-9_-]{0,31}$'),
	CONSTRAINT "labels_color_hex" CHECK ("production"."labels"."color" ~ '^#[0-9A-Fa-f]{6}$')
);
--> statement-breakpoint
CREATE TABLE "production"."notes" (
	"id" text PRIMARY KEY NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notes_id_format" CHECK ("production"."notes"."id" ~ '^[A-Za-z0-9_-]{1,64}$'),
	CONSTRAINT "notes_body_length" CHECK (char_length("production"."notes"."body") between 1 and 5000)
);
--> statement-breakpoint
ALTER TABLE "production"."entries" ADD CONSTRAINT "entries_label_id_labels_id_fk" FOREIGN KEY ("label_id") REFERENCES "production"."labels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entries_date_idx" ON "production"."entries" USING btree ("date");--> statement-breakpoint
CREATE UNIQUE INDEX "entries_food_once_per_day" ON "production"."entries" USING btree ("date") WHERE "production"."entries"."label_id" = 'food';--> statement-breakpoint
CREATE INDEX "notes_created_at_idx" ON "production"."notes" USING btree ("created_at");--> statement-breakpoint
-- Seed the labels defined in lib/labels.ts, with their default colors (hand-added; drizzle-kit does not write data).
INSERT INTO "production"."labels" ("id", "color") VALUES
	('food', '#B0643F'),
	('stroll', '#6F7D5C'),
	('general', '#5E4B43')
ON CONFLICT ("id") DO NOTHING;