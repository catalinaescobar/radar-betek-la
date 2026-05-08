DELETE FROM diagnosticos_ind 
WHERE empresa_id = (SELECT id FROM empresas WHERE dominio_email = 'makaia.org')
AND created_at >= '2026-05-07 00:00:00';

DELETE FROM leads_individuales
WHERE email IN ('catalina.escobar@makaia.org', 'cata@makaia.org')
AND created_at >= '2026-05-07 00:00:00';