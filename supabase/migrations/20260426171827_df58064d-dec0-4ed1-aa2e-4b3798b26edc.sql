DO $$
DECLARE
  v_ids uuid[] := ARRAY[
    '706077f9-27fb-4f07-8711-c516f422da77',
    'a50612c0-65a9-4ff8-895e-efbccffb8bae',
    '8b2e8bc1-879e-4074-ba24-25e62219875c',
    '9f3c4054-e965-48bd-a8db-3e9416cf96cf',
    '94124d11-4634-444b-acc0-68f5be09984b',
    '2012cbe5-97de-496e-bd65-8be56cde7d82'
  ]::uuid[];
BEGIN
  -- 1. Diagnósticos individuales de estas empresas (incluye los vinculados a invitaciones)
  DELETE FROM public.diagnosticos_ind WHERE empresa_id = ANY(v_ids);

  -- 2. Invitaciones de estas empresas
  DELETE FROM public.invitaciones WHERE empresa_id = ANY(v_ids);

  -- 3. Diagnósticos organizacionales
  DELETE FROM public.diagnosticos_org WHERE empresa_id = ANY(v_ids);

  -- Eventos y pulsos asociados (limpieza adicional para evitar registros huérfanos)
  DELETE FROM public.eventos WHERE empresa_id = ANY(v_ids);
  DELETE FROM public.pulsos WHERE empresa_id = ANY(v_ids);

  -- 4. Las empresas mismas
  DELETE FROM public.empresas WHERE id = ANY(v_ids);
END $$;