export interface Plan {
  id: string;
  nombre: string;
  precio_usd_mes: number | null;
  diagnosticos_org: number; // Infinity = ilimitados
  diagnosticos_ind: number;
  dashboard: 'basico' | 'completo';
  benchmarking: boolean;
  reportes_exportables: boolean;
  historial: boolean;
  pulsos: boolean;
  seguimiento_post_formacion: boolean;
  crm_integration?: boolean;
  diagnostico_personalizado?: boolean;
}

export const PLANES: Record<string, Plan> = {
  free: {
    id: 'free',
    nombre: 'Free',
    precio_usd_mes: 0,
    diagnosticos_org: Infinity,
    diagnosticos_ind: 10,
    dashboard: 'basico',
    benchmarking: false,
    reportes_exportables: false,
    historial: true,
    pulsos: false,
    seguimiento_post_formacion: false,
  },
  starter: {
    id: 'starter',
    nombre: 'Starter',
    precio_usd_mes: 79,
    diagnosticos_org: Infinity,
    diagnosticos_ind: 50,
    dashboard: 'completo',
    benchmarking: false,
    reportes_exportables: false,
    historial: true,
    pulsos: false,
    seguimiento_post_formacion: false,
  },
  growth: {
    id: 'growth',
    nombre: 'Growth',
    precio_usd_mes: 179,
    diagnosticos_org: Infinity,
    diagnosticos_ind: 200,
    dashboard: 'completo',
    benchmarking: true,
    reportes_exportables: true,
    historial: true,
    pulsos: true,
    seguimiento_post_formacion: false,
  },
  scale: {
    id: 'scale',
    nombre: 'Scale',
    precio_usd_mes: 349,
    diagnosticos_org: Infinity,
    diagnosticos_ind: 500,
    dashboard: 'completo',
    benchmarking: true,
    reportes_exportables: true,
    historial: true,
    pulsos: true,
    seguimiento_post_formacion: true,
  },
  enterprise: {
    id: 'enterprise',
    nombre: 'Enterprise',
    precio_usd_mes: null,
    diagnosticos_org: Infinity,
    diagnosticos_ind: Infinity,
    dashboard: 'completo',
    benchmarking: true,
    reportes_exportables: true,
    historial: true,
    pulsos: true,
    seguimiento_post_formacion: true,
    crm_integration: true,
    diagnostico_personalizado: true,
  },
};

export function getPlan(planId: string): Plan {
  return PLANES[planId] || PLANES.free;
}
