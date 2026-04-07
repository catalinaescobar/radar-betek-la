ALTER TABLE empresas DROP CONSTRAINT IF EXISTS empresas_tamano_check;

ALTER TABLE empresas ADD CONSTRAINT empresas_tamano_check CHECK (tamano IN (
  '1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'
));