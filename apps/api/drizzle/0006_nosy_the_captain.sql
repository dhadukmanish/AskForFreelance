CREATE TABLE IF NOT EXISTS "quotations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"quote_no" text NOT NULL,
	"party_name" text NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"quote_date" date NOT NULL,
	"total" numeric(14, 2) DEFAULT 0 NOT NULL,
	"data" jsonb NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "quotations" ADD CONSTRAINT "quotations_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "quotations_no_uq" ON "quotations" USING btree ("tenant_id","quote_no");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quotations_tenant_idx" ON "quotations" USING btree ("tenant_id","quote_date");