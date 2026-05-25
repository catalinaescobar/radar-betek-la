import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { extraerDominio } from '@/lib/dominio-utils';

export type DomainMatchStatus =
  | 'idle'
  | 'checking'
  | 'found'
  | 'not_found'
  | 'personal'
  | 'linked'
  | 'error';

export interface EmpresaMatch {
  id: string;
  nombre: string;
  diagnosticosCompletados: number;
}

export interface UseEmailDomainMatchReturn {
  status: DomainMatchStatus;
  empresa: EmpresaMatch | null;
  empresaId: string | null;
  dominio: string | null;
  check: (email: string) => Promise<void>;
  linkDiagnostico: (diagId: string, empresaId: string) => Promise<boolean>;
  autoRegisterAndLink: (diagId: string, dominio: string) => Promise<boolean>;
  reset: () => void;
}

export function useEmailDomainMatch(): UseEmailDomainMatchReturn {
  const [status, setStatus] = useState<DomainMatchStatus>('idle');
  const [empresa, setEmpresa] = useState<EmpresaMatch | null>(null);
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [dominio, setDominio] = useState<string | null>(null);
  const lastCheckedEmail = useRef<string>('');

  const check = useCallback(async (email: string) => {
    const trimmed = email.trim().toLowerCase();
    if (trimmed === lastCheckedEmail.current) return;
    lastCheckedEmail.current = trimmed;

    const dom = extraerDominio(trimmed);

    if (!dom) {
      setStatus('personal');
      setEmpresa(null);
      setDominio(null);
      return;
    }

    setDominio(dom);
    setStatus('checking');
    setEmpresa(null);

    try {
      const { data: empresaData, error: empresaError } = await supabase
        .from('empresas')
        .select('id, nombre')
        .eq('dominio_email', dom)
        .maybeSingle();

      if (empresaError) throw empresaError;

      if (empresaData) {
        const { count, error: countError } = await supabase
          .from('diagnosticos_ind')
          .select('id', { count: 'exact', head: true })
          .eq('empresa_id', empresaData.id)
          .not('completado_en', 'is', null);

        if (countError) throw countError;

        setEmpresa({
          id: empresaData.id,
          nombre: empresaData.nombre,
          diagnosticosCompletados: count ?? 0,
        });
        setStatus('found');
      } else {
        setStatus('not_found');
      }
    } catch {
      setStatus('error');
    }
  }, []);

  const linkDiagnostico = useCallback(
    async (diagId: string, _empresaId: string): Promise<boolean> => {
      // RLS no longer allows client-side updates — delegate to edge function
      // that re-reads the email server-side and links via service_role.
      const { data, error } = await supabase.functions.invoke('vincular-diagnostico-empresa', {
        body: { diagnostico_id: diagId },
      });
      const ok = !error && !!(data as { linked?: boolean } | null)?.linked;
      if (ok) setStatus('linked');
      return ok;
    },
    []
  );

  const autoRegisterAndLink = useCallback(
    async (diagId: string, dom: string): Promise<boolean> => {
      try {
        const { data, error } = await supabase.functions.invoke('auto-registrar-empresa', {
          body: { dominio: dom, diagId },
        });
        if (error || !data?.empresaId) return false;
        setEmpresa({
          id: data.empresaId,
          nombre: data.empresaNombre,
          diagnosticosCompletados: data.totalCompletados ?? 0,
        });
        setEmpresaId(data.empresaId);
        setStatus('linked');
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const reset = useCallback(() => {
    setStatus('idle');
    setEmpresa(null);
    setEmpresaId(null);
    setDominio(null);
    lastCheckedEmail.current = '';
  }, []);

  return { status, empresa, empresaId, dominio, check, linkDiagnostico, autoRegisterAndLink, reset };
}
