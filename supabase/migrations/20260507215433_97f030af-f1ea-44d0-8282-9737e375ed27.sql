CREATE POLICY "Vincular diagnóstico a empresa por dominio"
ON public.diagnosticos_ind
FOR UPDATE
USING (empresa_id IS NULL)
WITH CHECK (empresa_id IS NOT NULL);