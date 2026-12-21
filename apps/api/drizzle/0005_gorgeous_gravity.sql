ALTER TABLE "bookings" ADD COLUMN "couple_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "data_delivered" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "data_size" text DEFAULT '' NOT NULL;