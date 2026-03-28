import { supabase } from '@/integrations/supabase/client';

const DOMINIOS_PERSONALES = [
  'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'live.com',
  'icloud.com', 'me.com', 'aol.com', 'protonmail.com', 'tutanota.com',
  'yahoo.es', 'hotmail.es', 'outlook.es', 'googlemail.com',
];

export function extraerDominio(email: string): string | null {
  const partes = email.toLowerCase().trim().split('@');
  if (partes.length !== 2) return null;
  return partes[1];
}

export function esDominioCorporativo(dominio: string): boolean {
  return !DOMINIOS_PERSONALES.includes(dominio);
}

export interface VerificacionDominio {
  ok: boolean;
  empresaExistente?: { id: string; nombre: string; plan: string | null };
  dominio?: string;
}

export async function verificarDominio(email: string): Promise<VerificacionDominio> {
  const dominio = extraerDominio(email);
  if (!dominio || !esDominioCorporativo(dominio)) return { ok: true };

  const { data, error } = await supabase
    .from('empresas')
    .select('id, nombre, plan')
    .eq('dominio_email', dominio)
    .limit(1);

  if (error) return { ok: true };
  if (data && data.length > 0) {
    return { ok: false, empresaExistente: data[0], dominio };
  }
  return { ok: true, dominio };
}

export const LIMITES_PLAN: Record<string, number> = {
  free: 10,
  starter: 50,
  growth: 200,
  scale: 500,
  enterprise: Infinity,
};

export async function verificarCuposDisponibles(empresaId: string, plan: string) {
  const { count } = await supabase
    .from('diagnosticos_ind')
    .select('*', { count: 'exact', head: true })
    .eq('empresa_id', empresaId);

  const completados = count ?? 0;
  const limite = LIMITES_PLAN[plan] ?? 10;
  return { completados, limite, disponibles: limite - completados, ok: (limite - completados) > 0 };
}
