CREATE TABLE "eu_allergens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"annex_ref" text NOT NULL,
	"label_name" text NOT NULL,
	"names" text[] DEFAULT '{}'::text[] NOT NULL,
	"cas" text[] DEFAULT '{}'::text[] NOT NULL,
	"kind" text NOT NULL,
	"species" text[] DEFAULT '{}'::text[] NOT NULL,
	"parts" text[] DEFAULT '{}'::text[] NOT NULL,
	"leave_on_threshold" numeric NOT NULL,
	"rinse_off_threshold" numeric NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "eu_allergens_ref" UNIQUE("annex_ref"),
	CONSTRAINT "eu_allergens_kind" CHECK ("eu_allergens"."kind" in ('substance', 'natural')),
	CONSTRAINT "eu_allergens_thresholds" CHECK ("eu_allergens"."leave_on_threshold" > 0 and "eu_allergens"."leave_on_threshold" < 1 and "eu_allergens"."rinse_off_threshold" > 0 and "eu_allergens"."rinse_off_threshold" < 1)
);
