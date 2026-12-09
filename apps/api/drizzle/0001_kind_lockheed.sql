ALTER TABLE "booking_lines" ADD COLUMN "line_date" date;--> statement-breakpoint
ALTER TABLE "booking_lines" ADD COLUMN "event" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_lines" ADD COLUMN "venue" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "lump_sum" boolean DEFAULT false NOT NULL;