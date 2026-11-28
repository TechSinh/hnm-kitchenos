CREATE OR REPLACE FUNCTION public.fn_set_updated_by()
RETURNS trigger AS $$
BEGIN
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_set_updated_by ON public.hnm_production_plans;
CREATE TRIGGER trg_set_updated_by
BEFORE INSERT OR UPDATE ON public.hnm_production_plans
FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_by();