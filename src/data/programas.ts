export interface Programa {
  id: string;
  nombre: string;
  categoria: string;
  icon: string;
  dims: string[];
  precioGrupo: { basico: number; estandar: number; profundo: number };
  ivaVirtual: boolean;
}

export const PROGRAMAS: Programa[] = [
  { id: 'HDB', nombre: 'Habilidades Digitales para el Trabajo', categoria: 'Habilidades Digitales', icon: '💻', dims: ['C','F'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false },
  { id: 'CYBER', nombre: 'Ciberseguridad & Ciberhigiene Práctica', categoria: 'Habilidades Digitales', icon: '🔐', dims: ['D','I'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false },
  { id: 'CLOUD', nombre: 'Colaboración en la Nube', categoria: 'Habilidades Digitales', icon: '☁️', dims: ['C','F'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false },
  { id: 'DATA', nombre: 'Data Analytics & Visualización', categoria: 'Tecnologías Emergentes', icon: '📊', dims: ['D','L'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false },
  { id: 'CIBER_ADV', nombre: 'Ciberseguridad Avanzada', categoria: 'Tecnologías Emergentes', icon: '🛡️', dims: ['D','I'], precioGrupo: { basico: 4900000, estandar: 6900000, profundo: 9500000 }, ivaVirtual: false },
  { id: 'ML', nombre: 'Fundamentos de IA & Machine Learning', categoria: 'Tecnologías Emergentes', icon: '🤖', dims: ['I','D'], precioGrupo: { basico: 4900000, estandar: 6900000, profundo: 9500000 }, ivaVirtual: false },
  { id: 'AUTO', nombre: 'Automatización de Procesos (RPA & Low-Code)', categoria: 'Tecnologías Emergentes', icon: '⚙️', dims: ['I','F'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false },
  { id: 'DEV', nombre: 'Desarrollo Web & Software / Testing', categoria: 'Tecnologías Emergentes', icon: '💾', dims: ['T','I'], precioGrupo: { basico: 4900000, estandar: 6900000, profundo: 9500000 }, ivaVirtual: false },
  { id: 'IAG', nombre: 'IA Generativa para Equipos No Técnicos', categoria: 'Mindset Digital & Liderazgo con IA', icon: '✨', dims: ['I','C','F'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false },
  { id: 'LIDER', nombre: 'Liderazgo para la Era Digital', categoria: 'Mindset Digital & Liderazgo con IA', icon: '🎯', dims: ['L','C','T'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: true },
  { id: 'INNOV', nombre: 'Innovación & Agilidad Empresarial', categoria: 'Mindset Digital & Liderazgo con IA', icon: '💡', dims: ['C','L'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: true },
  { id: 'CAMBIO', nombre: 'Gestión Estratégica del Cambio Digital', categoria: 'Mindset Digital & Liderazgo con IA', icon: '🔄', dims: ['L','C','T'], precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: true },
];

export function getProgramasRecomendados(scores: Record<string, number>): Programa[] {
  // Sort dimensions by score ascending (worst first)
  const sorted = Object.entries(scores).sort((a, b) => a[1] - b[1]);
  const worstDims = sorted.slice(0, 3).map(([dim]) => dim);
  
  // Return programs that impact the worst dimensions
  return PROGRAMAS.filter(p => p.dims.some(d => worstDims.includes(d)));
}

export function calcularCotizacion(
  programa: Programa,
  personas: number,
  duracion: 'basico' | 'estandar' | 'profundo',
  modalidad: 'virtual' | 'presencial'
): { subtotal: number; iva: number; descuento: number; total: number; grupos: number; rangoMin: number; rangoMax: number } {
  const grupos = Math.ceil(personas / 30);
  const precioBase = programa.precioGrupo[duracion] * grupos;
  
  let descuentoPct = 0;
  if (personas >= 250) descuentoPct = 0.15;
  else if (personas >= 100) descuentoPct = 0.10;
  else if (personas >= 50) descuentoPct = 0.05;
  
  const descuento = precioBase * descuentoPct;
  const subtotal = precioBase - descuento;
  
  let iva = 0;
  if (modalidad === 'presencial' || programa.ivaVirtual) {
    iva = subtotal * 0.19;
  }
  
  const total = subtotal + iva;
  
  return {
    subtotal,
    iva,
    descuento,
    total,
    grupos,
    rangoMin: Math.round(total * 0.9),
    rangoMax: Math.round(total * 1.1),
  };
}

export function formatCOP(amount: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}
