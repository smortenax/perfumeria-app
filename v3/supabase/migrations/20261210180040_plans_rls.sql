-- A plan of yours on its own (V3-125): only yours, in a workbench of yours when it says one.
CREATE FUNCTION public.plan_owned(plan uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.plans p WHERE p.id = plan AND p.owner_id = (SELECT auth.uid()))
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.plan_owned(uuid) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.plan_owned(uuid) TO authenticated;
--> statement-breakpoint
ALTER TABLE "plans" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "plans: own" ON "plans"
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()) AND (workbench_id IS NULL OR public.workbench_owned(workbench_id)));
--> statement-breakpoint
CREATE TRIGGER plans_touch BEFORE UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
--> statement-breakpoint
-- A plan line is of a formula of yours or of a plan of yours (the check says one of the two).
DROP POLICY "formula_plan_lines: own" ON "formula_plan_lines";
--> statement-breakpoint
CREATE POLICY "formula_plan_lines: own" ON "formula_plan_lines"
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND (formula_id IS NULL OR public.formula_owned(formula_id))
    AND (plan_id IS NULL OR public.plan_owned(plan_id))
    AND public.material_visible(material_id)
  );
--> statement-breakpoint
-- A formula started from a plan points at a plan of yours.
DROP POLICY "formulas: own" ON "formulas";
--> statement-breakpoint
CREATE POLICY "formulas: own" ON "formulas"
  FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND public.workbench_owned(workbench_id)
    AND (parent_id IS NULL OR public.formula_owned(parent_id))
    AND (plan_id IS NULL OR public.plan_owned(plan_id))
  );
