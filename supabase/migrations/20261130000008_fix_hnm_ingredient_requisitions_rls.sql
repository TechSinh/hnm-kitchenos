ALTER TABLE public.hnm_ingredient_requisitions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS hnm_ingredient_requisitions_insert_policy ON public.hnm_ingredient_requisitions;
CREATE POLICY hnm_ingredient_requisitions_insert_policy
ON public.hnm_ingredient_requisitions
FOR INSERT
TO authenticated, anon
WITH CHECK (
  usage_date IS NOT NULL
  AND length(btrim(COALESCE(dept_code, ''))) > 0
  AND length(btrim(COALESCE(dept_name, ''))) > 0
  AND length(btrim(COALESCE(requester_name, ''))) > 0
  AND COALESCE(status, 'SUBMITTED') IN ('SUBMITTED', 'DRAFT')
);

DROP POLICY IF EXISTS hnm_ingredient_requisitions_select_policy ON public.hnm_ingredient_requisitions;
CREATE POLICY hnm_ingredient_requisitions_select_policy
ON public.hnm_ingredient_requisitions
FOR SELECT
TO authenticated, anon
USING (true);