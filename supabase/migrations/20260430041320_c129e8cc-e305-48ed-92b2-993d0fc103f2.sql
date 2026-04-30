-- Empresas de prueba a eliminar completamente
WITH empresas_borrar AS (
  SELECT unnest(ARRAY[
    '4db02d33-94aa-4c6e-82ca-a7bd3f13fb09'::uuid,
    '1ee8bb9f-f5ee-4766-b0a8-d091e1eef972'::uuid,
    '705aed97-9a00-43f9-8da5-c9e6681f3d95'::uuid
  ]) AS id
)
DELETE FROM public.diagnosticos_ind WHERE empresa_id IN (SELECT id FROM empresas_borrar);

DELETE FROM public.diagnosticos_org WHERE empresa_id IN (
  '4db02d33-94aa-4c6e-82ca-a7bd3f13fb09',
  '1ee8bb9f-f5ee-4766-b0a8-d091e1eef972',
  '705aed97-9a00-43f9-8da5-c9e6681f3d95'
);

DELETE FROM public.invitaciones WHERE empresa_id IN (
  '4db02d33-94aa-4c6e-82ca-a7bd3f13fb09',
  '1ee8bb9f-f5ee-4766-b0a8-d091e1eef972',
  '705aed97-9a00-43f9-8da5-c9e6681f3d95'
);

DELETE FROM public.eventos WHERE empresa_id IN (
  '4db02d33-94aa-4c6e-82ca-a7bd3f13fb09',
  '1ee8bb9f-f5ee-4766-b0a8-d091e1eef972',
  '705aed97-9a00-43f9-8da5-c9e6681f3d95'
);

DELETE FROM public.pulsos WHERE empresa_id IN (
  '4db02d33-94aa-4c6e-82ca-a7bd3f13fb09',
  '1ee8bb9f-f5ee-4766-b0a8-d091e1eef972',
  '705aed97-9a00-43f9-8da5-c9e6681f3d95'
);

UPDATE public.perfiles SET empresa_id = NULL WHERE empresa_id IN (
  '4db02d33-94aa-4c6e-82ca-a7bd3f13fb09',
  '1ee8bb9f-f5ee-4766-b0a8-d091e1eef972',
  '705aed97-9a00-43f9-8da5-c9e6681f3d95'
);

DELETE FROM public.empresas WHERE id IN (
  '4db02d33-94aa-4c6e-82ca-a7bd3f13fb09',
  '1ee8bb9f-f5ee-4766-b0a8-d091e1eef972',
  '705aed97-9a00-43f9-8da5-c9e6681f3d95'
);

-- Makaia y BeTek: solo eliminar diagnósticos (conservar empresas)
DELETE FROM public.diagnosticos_org WHERE empresa_id IN (
  'b24e67e1-ce13-415b-8bbe-a62ead7b7194',
  '68155627-83c8-4c1a-87f3-ca819e2af11a'
);

DELETE FROM public.diagnosticos_ind WHERE empresa_id IN (
  'b24e67e1-ce13-415b-8bbe-a62ead7b7194',
  '68155627-83c8-4c1a-87f3-ca819e2af11a'
);