-- Undo any step (2026-12-19). The user: «el botón de echar para atrás puede echar para atrás cualquier
-- paso». A remove now strikes any earlier event of the same formula (a pour, a reweighing or a «Remove
-- weight», a note, a correction, an undo); a set_mass corrects a pour or a reweighing (what was left).
-- Never changed once written, as before.
CREATE OR REPLACE FUNCTION public.check_formula_event() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  formula_owner uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'a history is only added to: undoing adds the opposite event' USING ERRCODE = 'check_violation';
  END IF;
  SELECT owner_id INTO formula_owner FROM public.formulas WHERE id = NEW.formula_id;
  NEW.owner_id := formula_owner;
  IF EXISTS (
    SELECT 1 FROM public.materials m
    WHERE m.id IN (NEW.material_id, NEW.diluent_id, NEW.second_diluent_id)
      AND m.owner_id IS NOT NULL AND m.owner_id IS DISTINCT FROM formula_owner
  ) THEN
    RAISE EXCEPTION 'a formula uses only common materials or its owner''s' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.target IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.formula_events e
    WHERE e.id = NEW.target AND e.formula_id = NEW.formula_id
      AND (NEW.kind = 'remove' OR e.kind IN ('add', 'reweigh'))
  ) THEN
    RAISE EXCEPTION 'a change points at a step of the same formula' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.check_formula_event() FROM PUBLIC, anon, authenticated;
