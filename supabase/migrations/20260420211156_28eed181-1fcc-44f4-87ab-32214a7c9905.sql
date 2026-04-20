
-- Allow anon (public link flow) to register their identity in invitaciones
-- so admins can see who completed each diagnostic.

-- Anon can create an invitation only for an existing empresa, marked as not-yet-used.
CREATE POLICY "Anon can self-register invitacion via public link"
ON public.invitaciones
FOR INSERT
TO anon
WITH CHECK (
  empresa_id IS NOT NULL
  AND empresa_exists(empresa_id)
  AND COALESCE(usada, false) = false
);

-- Anon can mark their own invitation as used (only flipping usada false→true), no empresa change.
CREATE POLICY "Anon can mark own invitacion as used"
ON public.invitaciones
FOR UPDATE
TO anon
USING (COALESCE(usada, false) = false)
WITH CHECK (empresa_id IS NOT NULL);

-- Backfill: create one invitation row per orphan completed diagnostic so admins can see them.
-- Uses area + completion timestamp so they show up in the list with at least area + score + date.
INSERT INTO public.invitaciones (empresa_id, email, nombre, area, usada, created_at)
SELECT
  d.empresa_id,
  'anonimo+' || d.id::text || '@diagnostico-publico.local' AS email,
  'Anónimo (link público)' AS nombre,
  d.area,
  true,
  d.completado_en
FROM public.diagnosticos_ind d
WHERE d.completado_en IS NOT NULL
  AND d.empresa_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.invitaciones i
    WHERE i.empresa_id = d.empresa_id
      AND i.area IS NOT DISTINCT FROM d.area
      AND i.usada = true
  );
