DROP POLICY IF EXISTS "Vincular diagnóstico a empresa por dominio" ON public.diagnosticos_ind;

CREATE POLICY "Vincular diagnóstico a empresa por dominio"
ON public.diagnosticos_ind
FOR UPDATE
USING (empresa_id IS NULL)
WITH CHECK (
  empresa_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.empresas e
    WHERE e.id = empresa_id
      AND e.dominio_email = split_part(email, '@', 2)
  )
);