ALTER TABLE "production"."notes" DROP CONSTRAINT "notes_body_length";--> statement-breakpoint
ALTER TABLE "production"."notes" ADD COLUMN "title" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "production"."notes" ADD CONSTRAINT "notes_title_length" CHECK (char_length("production"."notes"."title") <= 120);--> statement-breakpoint
ALTER TABLE "production"."notes" ADD CONSTRAINT "notes_not_empty" CHECK (char_length("production"."notes"."title") > 0 or char_length("production"."notes"."body") > 0);--> statement-breakpoint
ALTER TABLE "production"."notes" ADD CONSTRAINT "notes_body_length" CHECK (char_length("production"."notes"."body") <= 5000);