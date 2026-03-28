export interface Programa {
  id: string;
  nombre: string;
  linea: string;
  lineaColor: string;
  descripcion: string;
  dims: string[];
  dimLabels: string[];
  duraciones: number[];
  precioBase: number;
  iva: boolean;
  precioGrupo: { basico: number; estandar: number; profundo: number };
  ivaVirtual: boolean;
}

export const PROGRAMAS: Programa[] = [
  {
    id: 'HDB', nombre: 'Habilidades Digitales para el Trabajo',
    linea: 'Habilidades Digitales', lineaColor: '#6C46EB',
    descripcion: 'Fundamentos digitales para equipos no técnicos: herramientas de productividad, colaboración en la nube, seguridad básica y adaptación al cambio tecnológico.',
    dims: ['C', 'F'], dimLabels: ['Cultura IA', 'Aprendizaje Continuo'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: false,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false,
  },
  {
    id: 'CYBER', nombre: 'Ciberseguridad & Ciberhigiene Práctica',
    linea: 'Habilidades Digitales', lineaColor: '#6C46EB',
    descripcion: 'Buenas prácticas de seguridad digital para toda la organización: identificación de amenazas, protección de datos y respuesta ante incidentes.',
    dims: ['D', 'I'], dimLabels: ['Datos & IA', 'IA en Operación'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: false,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false,
  },
  {
    id: 'CLOUD', nombre: 'Colaboración en la Nube',
    linea: 'Habilidades Digitales', lineaColor: '#6C46EB',
    descripcion: 'Dominio de plataformas colaborativas (Google Workspace, Microsoft 365, Teams, Slack) para equipos híbridos y remotos.',
    dims: ['C', 'F'], dimLabels: ['Cultura IA', 'Aprendizaje Continuo'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: true,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false,
  },
  {
    id: 'DATA', nombre: 'Data Analytics & Visualización',
    linea: 'Tecnologías Emergentes', lineaColor: '#00C98D',
    descripcion: 'Pensamiento analítico, lectura de datos, dashboards y visualización para perfiles no técnicos que necesitan tomar decisiones basadas en datos.',
    dims: ['D', 'L'], dimLabels: ['Datos & IA', 'Liderazgo IA'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: false,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false,
  },
  {
    id: 'CIBER_ADV', nombre: 'Ciberseguridad Avanzada',
    linea: 'Tecnologías Emergentes', lineaColor: '#00C98D',
    descripcion: 'Para equipos técnicos y de seguridad: arquitectura de seguridad, gestión de vulnerabilidades, respuesta a incidentes y cumplimiento normativo.',
    dims: ['D', 'I'], dimLabels: ['Datos & IA', 'IA en Operación'],
    duraciones: [4, 6, 8], precioBase: 4900000, iva: false,
    precioGrupo: { basico: 4900000, estandar: 6900000, profundo: 9500000 }, ivaVirtual: false,
  },
  {
    id: 'ML', nombre: 'Fundamentos de IA & Machine Learning',
    linea: 'Tecnologías Emergentes', lineaColor: '#00C98D',
    descripcion: 'Conceptos esenciales de inteligencia artificial y machine learning para equipos que necesitan entender, evaluar e implementar soluciones de IA.',
    dims: ['I', 'D'], dimLabels: ['IA en Operación', 'Datos & IA'],
    duraciones: [4, 6, 8], precioBase: 4900000, iva: false,
    precioGrupo: { basico: 4900000, estandar: 6900000, profundo: 9500000 }, ivaVirtual: false,
  },
  {
    id: 'AUTO', nombre: 'Automatización de Procesos (RPA & Low-Code)',
    linea: 'Tecnologías Emergentes', lineaColor: '#00C98D',
    descripcion: 'Identificación y automatización de procesos repetitivos usando herramientas RPA y plataformas low-code/no-code.',
    dims: ['I', 'F'], dimLabels: ['IA en Operación', 'Aprendizaje Continuo'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: false,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false,
  },
  {
    id: 'DEV', nombre: 'Desarrollo Web & Software / Testing',
    linea: 'Tecnologías Emergentes', lineaColor: '#00C98D',
    descripcion: 'Fundamentos de desarrollo web, buenas prácticas de software y testing para equipos técnicos que quieren mejorar la calidad de su código.',
    dims: ['T', 'I'], dimLabels: ['Talento IA', 'IA en Operación'],
    duraciones: [4, 6, 8], precioBase: 4900000, iva: false,
    precioGrupo: { basico: 4900000, estandar: 6900000, profundo: 9500000 }, ivaVirtual: false,
  },
  {
    id: 'IAG', nombre: 'IA Generativa para Equipos No Técnicos',
    linea: 'Mindset Digital & Liderazgo con IA', lineaColor: '#F9B32A',
    descripcion: 'Uso práctico y responsable de IA generativa (ChatGPT, Copilot, Gemini) para optimizar tareas, mejorar la productividad y tomar mejores decisiones.',
    dims: ['I', 'C', 'F'], dimLabels: ['IA en Operación', 'Cultura IA', 'Aprendizaje Continuo'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: false,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: false,
  },
  {
    id: 'LIDER', nombre: 'Liderazgo para la Era Digital',
    linea: 'Mindset Digital & Liderazgo con IA', lineaColor: '#F9B32A',
    descripcion: 'Competencias de liderazgo para la era de la IA: toma de decisiones con datos, gestión de equipos híbridos y conducción del cambio tecnológico.',
    dims: ['L', 'C', 'T'], dimLabels: ['Liderazgo IA', 'Cultura IA', 'Talento IA'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: true,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: true,
  },
  {
    id: 'INNOV', nombre: 'Innovación & Agilidad Empresarial',
    linea: 'Mindset Digital & Liderazgo con IA', lineaColor: '#F9B32A',
    descripcion: 'Metodologías ágiles, design thinking y cultura de innovación para equipos que necesitan adaptarse y crear valor en entornos de cambio acelerado.',
    dims: ['C', 'L'], dimLabels: ['Cultura IA', 'Liderazgo IA'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: true,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: true,
  },
  {
    id: 'CAMBIO', nombre: 'Gestión Estratégica del Cambio Digital',
    linea: 'Mindset Digital & Liderazgo con IA', lineaColor: '#F9B32A',
    descripcion: 'Metodología y herramientas para liderar procesos de transformación digital: gestión de resistencia, comunicación del cambio y movilización de equipos.',
    dims: ['L', 'C', 'T'], dimLabels: ['Liderazgo IA', 'Cultura IA', 'Talento IA'],
    duraciones: [4, 6, 8], precioBase: 3650000, iva: true,
    precioGrupo: { basico: 3650000, estandar: 4900000, profundo: 6900000 }, ivaVirtual: true,
  },
];

export const LINEAS = ['Habilidades Digitales', 'Tecnologías Emergentes', 'Mindset Digital & Liderazgo con IA'] as const;

export function getProgramasRecomendados(scores: Record<string, number>): Programa[] {
  const sorted = Object.entries(scores)
    .filter(([k]) => k !== 'overall')
    .sort((a, b) => a[1] - b[1]);
  const worstDims = sorted.slice(0, 2).map(([dim]) => dim);
  return PROGRAMAS.filter(p => p.dims.some(d => worstDims.includes(d)));
}

export function getWorstDimLabels(scores: Record<string, number>): string[] {
  const DIM_LABELS: Record<string, string> = {
    C: 'Cultura IA', D: 'Datos & IA', I: 'IA en Operación',
    L: 'Liderazgo IA', T: 'Talento IA', F: 'Aprendizaje Continuo',
  };
  const sorted = Object.entries(scores)
    .filter(([k]) => k !== 'overall')
    .sort((a, b) => a[1] - b[1]);
  return sorted.slice(0, 2).map(([dim]) => DIM_LABELS[dim] || dim);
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
    subtotal, iva, descuento, total, grupos,
    rangoMin: Math.round(total * 0.9),
    rangoMax: Math.round(total * 1.1),
  };
}

export function formatCOP(amount: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}
