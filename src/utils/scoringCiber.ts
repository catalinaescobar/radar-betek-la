// Dimensiones del Diagnóstico Organizacional Ciber
export const DIMENSIONES_CIBER = [
  { codigo: 'CS', nombre: 'Cultura de Seguridad', icon: '🧠' },
  { codigo: 'LG', nombre: 'Liderazgo y Gobernanza', icon: '🏛️' },
  { codigo: 'GA', nombre: 'Gestión de Accesos', icon: '🔑' },
  { codigo: 'RI', nombre: 'Respuesta a Incidentes', icon: '🚨' },
  { codigo: 'SA', nombre: 'Seguridad en IA', icon: '🤖' },
  { codigo: 'FC', nombre: 'Formación Continua', icon: '🎓' },
] as const;

export const PREGUNTAS_POR_DIMENSION = 4;
export const MAX_SCORE_POR_DIMENSION = 3;

export function calcularScoreDimension(
  respuestas: Record<string, number>,
  codigoDimension: string
): number {
  const claves = Array.from({ length: PREGUNTAS_POR_DIMENSION }, (_, i) =>
    `${codigoDimension}${i + 1}`
  );
  const suma = claves.reduce((acc, k) => acc + (respuestas[k] ?? 0), 0);
  const maximo = PREGUNTAS_POR_DIMENSION * MAX_SCORE_POR_DIMENSION;
  return Math.round((suma / maximo) * 100);
}

export function calcularScoresCiber(respuestas: Record<string, number>) {
  const scores: Record<string, number> = {};
  DIMENSIONES_CIBER.forEach(({ codigo }) => {
    scores[codigo] = calcularScoreDimension(respuestas, codigo);
  });
  const valores = DIMENSIONES_CIBER.map(({ codigo }) => scores[codigo]);
  scores.overall = Math.round(valores.reduce((a, b) => a + b, 0) / valores.length);
  return scores;
}

export function getNivelCiber(scoreOverall: number): string {
  if (scoreOverall <= 30) return 'Expuesto';
  if (scoreOverall <= 55) return 'Consciente';
  if (scoreOverall <= 75) return 'Organizado';
  return 'Resiliente';
}

export const DESCRIPCIONES_NIVEL_CIBER: Record<string, string> = {
  Expuesto:
    'Sin políticas ni hábitos de seguridad consolidados. La empresa está expuesta a riesgos básicos.',
  Consciente:
    'Hay conciencia del problema pero sin estructura. Las acciones son reactivas, no preventivas.',
  Organizado:
    'Existen políticas y prácticas establecidas. Hay brechas en consistencia y en el riesgo de IA.',
  Resiliente:
    'Cultura de seguridad madura. La organización se prepara, actúa y aprende sistemáticamente.',
};

export const COLORES_NIVEL_CIBER: Record<string, string> = {
  Expuesto: '#C0392B',
  Consciente: '#D4700A',
  Organizado: '#2980B9',
  Resiliente: '#1A6B4A',
};

export const COLOR_PRIMARIO_CIBER = '#0E4D7B';

/** Recomienda el tipo de programa BeTek según las 2 dimensiones más bajas. */
export function recomendarFormacionCiber(scores: Record<string, number>): {
  titulo: string;
  publico: string;
} {
  const ordenadas = DIMENSIONES_CIBER
    .map(({ codigo, nombre }) => ({ codigo, nombre, score: scores[codigo] ?? 0 }))
    .sort((a, b) => a.score - b.score);
  const peores = new Set(ordenadas.slice(0, 2).map((d) => d.codigo));

  if (peores.has('GA')) {
    return {
      titulo: 'Formación para equipos técnicos en ciberseguridad — BeTek',
      publico: 'Equipos de IT, DevOps y seguridad técnica.',
    };
  }
  if (peores.has('LG') || peores.has('SA')) {
    return {
      titulo: 'Programa para líderes en ciberseguridad e IA segura — BeTek',
      publico: 'Comité directivo, gerencia y responsables de área.',
    };
  }
  return {
    titulo: 'Formación para equipos no técnicos en ciberseguridad — BeTek',
    publico: 'Todos los colaboradores: hábitos seguros y cultura de reporte.',
  };
}
