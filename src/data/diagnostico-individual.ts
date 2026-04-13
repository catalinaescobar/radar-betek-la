// Diagnóstico Individual — AI Fluency Framework (Anthropic)
// 4 Dimensiones: Delegación, Descripción, Discernimiento, Diligencia
// Sin roles — diagnóstico único para todos los colaboradores

// ═══════════════ TYPES ═══════════════

export interface PreguntaPerfil {
  id: string;
  pregunta: string;
  tipo: 'single' | 'multi';
  opciones: string[];
}

export type TipoPreguntaDiag = 'likert' | 'escenario';

export interface PreguntaDiag {
  id: string;
  dimension: string;
  tipo: TipoPreguntaDiag;
  pregunta: string;
  opciones: string[];
  /** Para escenarios: score asignado a cada opción (índice → score 1-4) */
  scores?: number[];
}

export interface DimensionInd {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  color: string;
}

// ═══════════════ DIMENSIONES ═══════════════

export const DIMENSIONES_IND: DimensionInd[] = [
  {
    id: 'DEL',
    nombre: 'Delegación',
    descripcion: 'Qué tan bien identificas qué tareas puedes confiarle a la IA y cuáles requieren tu criterio humano.',
    icono: '🟣',
    color: '#7C3AED',
  },
  {
    id: 'DES',
    nombre: 'Descripción',
    descripcion: 'Qué tan efectivo eres dándole instrucciones a la IA para obtener resultados útiles.',
    icono: '🔵',
    color: '#2563EB',
  },
  {
    id: 'DIS',
    nombre: 'Discernimiento',
    descripcion: 'Qué tan bien evalúas y verificas lo que la IA te entrega antes de usarlo o compartirlo.',
    icono: '🟢',
    color: '#16A34A',
  },
  {
    id: 'DIL',
    nombre: 'Diligencia',
    descripcion: 'Qué tan responsable, ético y transparente eres en tu uso de IA.',
    icono: '🟠',
    color: '#EA580C',
  },
];

// ═══════════════ PREGUNTAS DE PERFIL (sin puntaje) ═══════════════

export const PREGUNTAS_PERFIL: PreguntaPerfil[] = [
  {
    id: 'P1',
    pregunta: '¿Con qué frecuencia usas herramientas de IA en tu trabajo?',
    tipo: 'single',
    opciones: [
      'Nunca las uso',
      'Raramente (menos de una vez al mes)',
      'Ocasionalmente (algunas veces al mes)',
      'Frecuentemente (varias veces a la semana)',
      'Diariamente',
    ],
  },
  {
    id: 'P2',
    pregunta: '¿Para qué usas principalmente la IA?',
    tipo: 'multi',
    opciones: [
      'Redactar o mejorar textos',
      'Analizar información o datos',
      'Buscar o investigar temas',
      'Automatizar tareas repetitivas',
      'Generar ideas o hacer brainstorming',
      'No la uso actualmente',
    ],
  },
  {
    id: 'P3',
    pregunta: '¿Cuáles herramientas de IA has utilizado?',
    tipo: 'multi',
    opciones: [
      'ChatGPT (OpenAI)',
      'Copilot (Microsoft)',
      'Gemini (Google)',
      'Claude (Anthropic)',
      'Perplexity',
      'Otras herramientas de IA',
      'Ninguna',
    ],
  },
];

// ═══════════════ ESCALA LIKERT ═══════════════

export const LIKERT_LABELS: Record<number, string> = {
  1: 'Totalmente en desacuerdo',
  2: 'En desacuerdo',
  3: 'Ni de acuerdo ni en desacuerdo',
  4: 'De acuerdo',
  5: 'Totalmente de acuerdo',
};

// ═══════════════ PREGUNTAS DEL DIAGNÓSTICO ═══════════════

export const PREGUNTAS_DIAG: PreguntaDiag[] = [
  // ─── DELEGACIÓN ───
  {
    id: 'DEL-L1',
    dimension: 'DEL',
    tipo: 'likert',
    pregunta: 'Sé identificar qué tareas de mi trabajo pueden delegarse a la IA y cuáles requieren mi criterio humano.',
    opciones: [],
  },
  {
    id: 'DEL-L2',
    dimension: 'DEL',
    tipo: 'likert',
    pregunta: 'Uso la IA como una herramienta de apoyo, sin reemplazar mi propio juicio ni mi responsabilidad sobre los resultados.',
    opciones: [],
  },
  {
    id: 'DEL-E',
    dimension: 'DEL',
    tipo: 'escenario',
    pregunta: 'Tu jefe te pide un informe estratégico sobre tendencias del sector para presentar a la junta directiva la próxima semana. ¿Cómo involucras a la IA?',
    opciones: [
      'Le pido que genere el informe completo y lo reviso brevemente antes de entregarlo.',
      'La uso para recopilar información y redactar borradores, pero yo valido los datos, ajusto el análisis y agrego el contexto estratégico.',
      'No la uso: el informe es demasiado importante para depender de IA.',
      'Le pido el esquema de estructura, pero todo el contenido lo genero completamente yo.',
    ],
    scores: [1, 4, 2, 3],
  },

  // ─── DESCRIPCIÓN ───
  {
    id: 'DES-L1',
    dimension: 'DES',
    tipo: 'likert',
    pregunta: 'Cuando le pido algo a la IA, incluyo contexto claro: mi rol, el objetivo de la tarea y el formato que necesito.',
    opciones: [],
  },
  {
    id: 'DES-L2',
    dimension: 'DES',
    tipo: 'likert',
    pregunta: 'Si el resultado de la IA no es lo que esperaba, sé cómo ajustar o reformular mi solicitud para obtener algo mejor.',
    opciones: [],
  },
  {
    id: 'DES-E',
    dimension: 'DES',
    tipo: 'escenario',
    pregunta: 'Necesitas pedirle a la IA que te ayude a redactar un correo para un cliente insatisfecho con un retraso en un proyecto. ¿Cuál de estas solicitudes es la más efectiva?',
    opciones: [
      '"Escribe un email para un cliente molesto con un retraso."',
      '"Ayúdame a comunicarme mejor con un cliente."',
      '"Soy gerente de cuenta en una empresa de software. Mi cliente está molesto porque su proyecto se retrasó 2 semanas por problemas internos. Necesito un correo profesional y empático que reconozca la situación, explique el motivo sin excusas y proponga una solución. Tono: cercano pero formal. Máximo 200 palabras."',
      '"Escribe un email de disculpa formal para un cliente afectado por retraso, con oferta de compensación."',
    ],
    scores: [1, 1, 4, 3],
  },

  // ─── DISCERNIMIENTO ───
  {
    id: 'DIS-L1',
    dimension: 'DIS',
    tipo: 'likert',
    pregunta: 'Antes de usar o compartir información generada por IA, la verifico con fuentes confiables.',
    opciones: [],
  },
  {
    id: 'DIS-L2',
    dimension: 'DIS',
    tipo: 'likert',
    pregunta: 'Cuando la IA me da una respuesta, evalúo si puede contener errores, sesgos o información desactualizada.',
    opciones: [],
  },
  {
    id: 'DIS-E',
    dimension: 'DIS',
    tipo: 'escenario',
    pregunta: 'En un análisis generado por IA aparece este dato: "Según estudios recientes, el 78% de los empleados latinoamericanos prefiere el trabajo híbrido." No hay fuente citada. ¿Qué haces?',
    opciones: [
      'Lo uso en mi presentación tal como está: suena creíble y es consistente con lo que he escuchado.',
      'Elimino todo el dato: si no tiene fuente, no sirve.',
      'Marco el dato como pendiente de verificación, busco la fuente original y, si no la encuentro, lo reformulo como tendencia general sin porcentaje específico.',
      'Le pregunto a la IA de dónde sacó ese dato y, si me responde con confianza, lo incluyo con esa referencia.',
    ],
    scores: [1, 3, 4, 2],
  },

  // ─── DILIGENCIA ───
  {
    id: 'DIL-L1',
    dimension: 'DIL',
    tipo: 'likert',
    pregunta: 'Evito ingresar información confidencial o datos sensibles de mi empresa en herramientas de IA públicas.',
    opciones: [],
  },
  {
    id: 'DIL-L2',
    dimension: 'DIL',
    tipo: 'likert',
    pregunta: 'Cuando entrego trabajo que desarrollé con ayuda de IA, lo comunico de forma transparente cuando es relevante.',
    opciones: [],
  },
  {
    id: 'DIL-E',
    dimension: 'DIL',
    tipo: 'escenario',
    pregunta: 'Tu jefe te pide analizar urgentemente una propuesta comercial confidencial con datos de clientes, precios no públicos y proyecciones financieras internas. Piensas usar IA. ¿Qué haces?',
    opciones: [
      'La subo directamente a ChatGPT para que haga el análisis rápidamente.',
      'No uso IA en este caso por la confidencialidad del documento.',
      'Anonimizo o elimino los datos sensibles antes de compartir, y/o uso solo una herramienta aprobada por mi empresa. Si no hay una aprobada, pido ayuda a la IA solo con el marco de análisis sin compartir el contenido real.',
      'La comparto solo si activo la opción de privacidad o modo confidencial de la herramienta.',
    ],
    scores: [1, 3, 4, 2],
  },
];

// ═══════════════ SCORING ═══════════════

/**
 * Calcula scores por dimensión y overall.
 * - Likert (1-5) → normalizado a 0-100: ((val-1)/4)*100
 * - Escenario (1-4) → normalizado a 0-100: ((val-1)/3)*100
 * - Dimensión = promedio de 3 scores normalizados
 * - Overall = promedio de 4 dimensiones
 */
export function calcularScoresInd(
  respuestas: Record<string, number>
): { dimensiones: Record<string, number>; overall: number } {
  const dimensiones: Record<string, number> = {};

  for (const dim of DIMENSIONES_IND) {
    const l1Key = `${dim.id}-L1`;
    const l2Key = `${dim.id}-L2`;
    const eKey = `${dim.id}-E`;

    const l1 = respuestas[l1Key] ?? 1;
    const l2 = respuestas[l2Key] ?? 1;
    const eScore = respuestas[eKey] ?? 1;

    const l1Norm = ((l1 - 1) / 4) * 100;
    const l2Norm = ((l2 - 1) / 4) * 100;
    const eNorm = ((eScore - 1) / 3) * 100;

    dimensiones[dim.id] = Math.round((l1Norm * 0.30 + l2Norm * 0.30 + eNorm * 0.40));
  }

  const vals = Object.values(dimensiones);
  const overall = vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;

  return { dimensiones, overall };
}

// ═══════════════ NIVELES ═══════════════

export function getNivelInd(score: number): { emoji: string; nivel: string; mensaje: string; color: string } {
  if (score <= 25) return { emoji: '🔴', nivel: 'Iniciando', mensaje: 'Hay oportunidades claras para desarrollar tus competencias de IA', color: 'text-red-400' };
  if (score <= 50) return { emoji: '🟡', nivel: 'Explorando', mensaje: 'Tienes bases, pero hay brechas concretas para trabajar con IA de forma efectiva', color: 'text-warning' };
  if (score <= 75) return { emoji: '🔵', nivel: 'Aplicando', mensaje: 'Usas IA en tu trabajo de forma competente — el reto es profundizar y ser más estratégico', color: 'text-primary' };
  return { emoji: '🟢', nivel: 'Referente', mensaje: 'Tienes competencias avanzadas en IA — tu reto es multiplicarlas en tu equipo', color: 'text-success' };
}

// ═══════════════ ALERTAS ═══════════════

export interface AlertaDiag {
  dimension: string;
  tipo: 'fortaleza' | 'oportunidad' | 'equilibrado';
  mensaje: string;
  icono: string;
}

export function detectarAlertas(respuestas: Record<string, number>): AlertaDiag[] {
  const alertas: AlertaDiag[] = [];
  const scores = calcularScoresInd(respuestas);

  // Find strongest and weakest
  const entries = Object.entries(scores.dimensiones);
  if (entries.length === 0) return alertas;

  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];

  const strongDim = DIMENSIONES_IND.find(d => d.id === strongest[0]);
  const weakDim = DIMENSIONES_IND.find(d => d.id === weakest[0]);

  if (strongDim && strongest[1] >= 60) {
    alertas.push({
      dimension: strongDim.id,
      tipo: 'fortaleza',
      mensaje: `${strongDim.nombre} es tu dimensión más fuerte (${strongest[1]}%). ${strongDim.id === 'DEL' ? 'Sabes cuándo confiar en la IA y cuándo no.' : strongDim.id === 'DES' ? 'Eres efectivo dándole instrucciones a la IA.' : strongDim.id === 'DIS' ? 'Tienes buen criterio para evaluar lo que la IA te entrega.' : 'Eres responsable y ético en tu uso de IA.'}`,
      icono: '💪',
    });
  }

  if (weakDim && weakest[1] < 50 && strongest[1] - weakest[1] >= 20) {
    alertas.push({
      dimension: weakDim.id,
      tipo: 'oportunidad',
      mensaje: `${weakDim.nombre} es tu mayor oportunidad de mejora (${weakest[1]}%). ${weakDim.id === 'DEL' ? 'Trabaja en identificar mejor qué tareas puedes delegar a la IA.' : weakDim.id === 'DES' ? 'Practica dar instrucciones más específicas y contextualizadas a la IA.' : weakDim.id === 'DIS' ? 'Desarrolla el hábito de verificar y cuestionar lo que la IA te entrega.' : 'Fortalece tus prácticas de privacidad, ética y transparencia con IA.'}`,
      icono: '🎯',
    });
  }

  // Balanced profile
  if (alertas.length === 0 && strongest[1] - weakest[1] < 15) {
    alertas.push({
      dimension: 'general',
      tipo: 'equilibrado',
      mensaje: 'Tienes un perfil equilibrado — tus competencias de IA están alineadas en las cuatro dimensiones.',
      icono: '✅',
    });
  }

  return alertas;
}
