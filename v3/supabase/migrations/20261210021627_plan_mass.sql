ALTER TABLE "formula_plan_lines" ADD COLUMN "mass_ug" bigint;--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ADD COLUMN "dilution_id" uuid;--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ADD CONSTRAINT "formula_plan_lines_dilution_id_lab_dilutions_id_fk" FOREIGN KEY ("dilution_id") REFERENCES "public"."lab_dilutions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "formula_plan_lines" ADD CONSTRAINT "formula_plan_lines_mass" CHECK ("formula_plan_lines"."mass_ug" is null or "formula_plan_lines"."mass_ug" > 0);