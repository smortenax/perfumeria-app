CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid DEFAULT auth.uid() NOT NULL,
	"workbench_id" uuid,
	"name" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plans_name" CHECK (length(trim("plans"."name")) > 0)
);
--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ALTER COLUMN "formula_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ADD COLUMN "plan_id" uuid;--> statement-breakpoint
ALTER TABLE "formulas" ADD COLUMN "plan_id" uuid;--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_workbench_id_workbenches_id_fk" FOREIGN KEY ("workbench_id") REFERENCES "public"."workbenches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plans_owner_idx" ON "plans" USING btree ("owner_id");--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ADD CONSTRAINT "formula_plan_lines_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "formulas" ADD CONSTRAINT "formulas_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "formula_plan_lines_plan_idx" ON "formula_plan_lines" USING btree ("plan_id");--> statement-breakpoint
CREATE INDEX "formulas_plan_idx" ON "formulas" USING btree ("plan_id");--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ADD CONSTRAINT "formula_plan_lines_plan_material" UNIQUE("plan_id","material_id");--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ADD CONSTRAINT "formula_plan_lines_holder" CHECK (num_nonnulls("formula_plan_lines"."formula_id", "formula_plan_lines"."plan_id") = 1);