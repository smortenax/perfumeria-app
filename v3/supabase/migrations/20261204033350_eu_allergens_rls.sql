-- The EU's fragrance allergens (Annex III of Regulation (EC) 1223/2009): read-only for whoever
-- signs in, written only by the loading script (which bypasses RLS), like IFRA's layer.
ALTER TABLE "eu_allergens" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "eu_allergens: read" ON "eu_allergens" FOR SELECT TO authenticated USING (true);
--> statement-breakpoint
CREATE TRIGGER eu_allergens_touch BEFORE UPDATE ON public.eu_allergens FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
