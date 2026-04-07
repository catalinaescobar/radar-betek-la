import { supabase } from '@/integrations/supabase/client';

type EventoTipo =
  | 'diagnostico_org_iniciado'
  | 'diagnostico_org_completado'
  | 'formulario_contacto_completado'
  | 'diagnostico_ind_iniciado'
  | 'diagnostico_ind_completado'
  | 'dashboard_visitado'
  | 'upsell_visto'
  | 'upsell_cliqueado'
  | 'plan_seleccionado'
  | 'referido_enviado'
  | 'invitaciones_enviadas';

export async function trackEvento(
  tipo: EventoTipo,
  options?: { empresa_id?: string; perfil_id?: string; metadata?: Record<string, unknown> }
) {
  try {
    // Get current user session to enforce RLS — authenticated users must set perfil_id
    const { data: { session } } = await supabase.auth.getSession();
    const perfilId = options?.perfil_id || session?.user?.id || null;

    await supabase.from('eventos' as any).insert({
      tipo,
      empresa_id: options?.empresa_id || null,
      perfil_id: perfilId,
      metadata: options?.metadata || {},
    });
  } catch {
    // Silently fail — tracking should never break the app
  }
}
