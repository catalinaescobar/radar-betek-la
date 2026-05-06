export interface Plan {
  id: string;
  nombre: string;
  precio_cop_mes: number | null;
  precio_cop_anual: number | null;
  precio_cop_mes_anual: number | null; // equivalente mensual del plan anual
  diagnosticos_org: number;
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
    precio_cop_mes: 0,
    precio_cop_anual: 0,
    precio_cop_mes_anual: 0,
    diagnosticos_org: Infinity,
    diagnosticos_ind: 100,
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
    precio_cop_mes: 189000,
    precio_cop_anual: 1814000,
    precio_cop_mes_anual: 151000,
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
    precio_cop_mes: 449000,
    precio_cop_anual: 4310000,
    precio_cop_mes_anual: 359000,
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
    precio_cop_mes: 890000,
    precio_cop_anual: 8544000,
    precio_cop_mes_anual: 712000,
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
    precio_cop_mes: null,
    precio_cop_anual: null,
    precio_cop_mes_anual: null,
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

export function formatCOP(value: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
}
