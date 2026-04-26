import { supabase } from '@/integrations/supabase/client';
import { extraerDominio, esDominioCorporativo } from '@/lib/dominio-utils';

const STORAGE_KEY = 'pending_signup_setup';

export interface PendingSignupData {
  email: string;
  nombre: string;
  empresa: string;
  cargo: string;
  whatsapp: string;
}

export function savePendingSignup(data: PendingSignupData) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  // Backup in localStorage in case the user opens the confirmation link in the same browser later
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getPendingSignup(): PendingSignupData | null {
  const raw = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function clearPendingSignup() {
  sessionStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Runs after the user has confirmed their email and signed in for the first time.
 * Creates the empresa, links the perfil, assigns admin role, and recovers any
 * pending org diagnostico. Idempotent: safe to call multiple times.
 */
export async function completePendingSignup(userId: string): Promise<{ ok: boolean; error?: string }> {
  // Already linked?
  const { data: existing } = await supabase
    .from('perfiles')
    .select('empresa_id')
    .eq('id', userId)
    .maybeSingle();

  if (existing?.empresa_id) {
    // Try to recover any pending org diagnostic for this returning user
    await recoverPendingOrgDiagnostic(userId, existing.empresa_id);
    clearPendingSignup();
    return { ok: true };
  }

  const pending = getPendingSignup();
  if (!pending) {
    // Returning user without empresa yet — still attempt diag recovery if empresa gets linked elsewhere
    return { ok: true };
  }

  try {
    const dominio = extraerDominio(pending.email);
    const dominioCorp = dominio && esDominioCorporativo(dominio) ? dominio : null;

    // 1. Create empresa
    const { data: empresaData, error: empErr } = await supabase
      .from('empresas')
      .insert({ nombre: pending.empresa, dominio_email: dominioCorp } as never)
      .select()
      .single();

    if (empErr || !empresaData) throw empErr || new Error('No se pudo crear la empresa');
    const empresaId = (empresaData as { id: string }).id;

    // 2. Upsert perfil with retry
    let perfilLinked = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      await new Promise(r => setTimeout(r, 600));
      const { error: perfilErr } = await supabase
        .from('perfiles')
        .upsert({
          id: userId,
          nombre: pending.nombre,
          empresa_id: empresaId,
          cargo: pending.cargo,
          whatsapp: pending.whatsapp || null,
        } as never);
      if (!perfilErr) { perfilLinked = true; break; }
    }
    if (!perfilLinked) throw new Error('No se pudo vincular el perfil');

    // 3. Assign admin role
    await supabase.rpc('assign_admin_empresa_role' as never);

    // 4. Recover pending org diagnostico
    await recoverPendingOrgDiagnostic(userId, empresaId);

    clearPendingSignup();
    return { ok: true };
  } catch (e) {
    console.error('completePendingSignup error:', e);
    return { ok: false, error: e instanceof Error ? e.message : 'Error desconocido' };
  }
}

/**
 * Recover any pending organizational diagnostic stored locally (from a guest session)
 * and persist it to the authenticated user's empresa. Idempotent and safe to call from
 * both the signup-completion flow and the standard login flow.
 */
export async function recoverPendingOrgDiagnostic(
  userId: string,
  empresaId: string,
): Promise<{ recovered: boolean }> {
  const TWENTY_FOUR_H = 24 * 60 * 60 * 1000;
  let pendienteDiag = sessionStorage.getItem('diagnostico_org_pendiente');
  let fromLocal = false;
  if (!pendienteDiag) {
    const localPending = localStorage.getItem('betek_diagnostico_pendiente');
    if (localPending) {
      try {
        const parsed = JSON.parse(localPending);
        if (parsed?.timestamp && Date.now() - parsed.timestamp <= TWENTY_FOUR_H) {
          pendienteDiag = localPending;
          fromLocal = true;
        } else {
          localStorage.removeItem('betek_diagnostico_pendiente');
        }
      } catch {
        localStorage.removeItem('betek_diagnostico_pendiente');
      }
    }
  }
  if (!pendienteDiag) return { recovered: false };

  try {
    const diagData = JSON.parse(pendienteDiag);
    const { error: insertErr } = await supabase.from('diagnosticos_org').insert({
      empresa_id: empresaId,
      creado_por: userId,
      respuestas: diagData.respuestas,
      scores: diagData.scores ?? diagData.resultados?.dimensiones,
      nivel: diagData.nivel ?? diagData.resultados?.nivel,
    } as never);
    if (insertErr) {
      console.error('recoverPendingOrgDiagnostic insert error:', insertErr);
      return { recovered: false };
    }
    sessionStorage.removeItem('diagnostico_org_pendiente');
    if (fromLocal) localStorage.removeItem('betek_diagnostico_pendiente');
    return { recovered: true };
  } catch (e) {
    console.error('recoverPendingOrgDiagnostic error:', e);
    return { recovered: false };
  }
}
