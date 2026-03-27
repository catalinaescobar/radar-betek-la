export interface Pregunta {
  id: string;
  dimension: string;
  dimensionNombre: string;
  texto: string;
  opciones: string[];
}

export const DIMENSIONES: Record<string, { nombre: string; icon: string; color: string }> = {
  L: { nombre: 'Liderazgo Digital', icon: '🎯', color: 'primary' },
  C: { nombre: 'Cultura & Cambio', icon: '🔄', color: 'secondary' },
  D: { nombre: 'Datos & Analítica', icon: '📊', color: 'success' },
  I: { nombre: 'IA & Automatización', icon: '🤖', color: 'warning' },
  T: { nombre: 'Talento & Desarrollo', icon: '👥', color: 'destructive' },
  F: { nombre: 'Formación Continua', icon: '📚', color: 'accent' },
};

export const PREGUNTAS: Pregunta[] = [
  // L — Liderazgo Digital
  { id: 'L1', dimension: 'L', dimensionNombre: 'Liderazgo Digital', texto: '¿Hasta dónde llega el compromiso real de su alta dirección con la transformación digital?', opciones: ['Lo enuncian', 'Lo planean', 'Lo financian', 'Lo protagonizan'] },
  { id: 'L2', dimension: 'L', dimensionNombre: 'Liderazgo Digital', texto: 'Cuando el equipo directivo toma decisiones estratégicas, ¿qué tan presentes están los datos?', opciones: ['Intuición', 'Datos para validar', 'Datos como insumo', 'Cultura data-driven'] },
  { id: 'L3', dimension: 'L', dimensionNombre: 'Liderazgo Digital', texto: '¿Cómo gestiona su liderazgo la resistencia al cambio tecnológico?', opciones: ['No la gestiona', 'Comunica sin acompañar', 'Destina recursos', 'Liderazgo activo y visible'] },
  { id: 'L4', dimension: 'L', dimensionNombre: 'Liderazgo Digital', texto: '¿Qué porción del presupuesto de formación va a capacidades digitales?', opciones: ['Menos del 10%', '10-25%', '25-50%', 'Más del 50%'] },

  // C — Cultura & Cambio
  { id: 'C1', dimension: 'C', dimensionNombre: 'Cultura & Cambio', texto: '¿Cómo reacciona la organización cuando un proyecto digital falla?', opciones: ['Consecuencias negativas', 'Silencio', 'Se analiza', 'Cultura de iteración'] },
  { id: 'C2', dimension: 'C', dimensionNombre: 'Cultura & Cambio', texto: '¿Cómo colaboran las áreas ante retos digitales?', opciones: ['Silos', 'Formal y lento', 'Ágil en proyectos', 'Cultura de red'] },
  { id: 'C3', dimension: 'C', dimensionNombre: 'Cultura & Cambio', texto: 'Si pregunta a colaboradores sobre su última formación digital, ¿qué responderían?', opciones: ['No hemos tenido', 'Hace meses', 'Estoy en un programa', 'Usé algo nuevo esta semana'] },
  { id: 'C4', dimension: 'C', dimensionNombre: 'Cultura & Cambio', texto: '¿Cómo percibe su organización frente a perfiles de talento digital?', opciones: ['Nos cuesta atraerlos', 'Los perdemos rápido', 'Somos opción interesante', 'Somos referentes'] },

  // D — Datos & Analítica
  { id: 'D1', dimension: 'D', dimensionNombre: 'Datos & Analítica', texto: '¿En qué estado están los datos de la organización para decisiones?', opciones: ['Dispersos e inconfiables', 'Centralizados sin estándares', 'Gobernanza incipiente', 'Datos como activo estratégico'] },
  { id: 'D2', dimension: 'D', dimensionNombre: 'Datos & Analítica', texto: '¿Hasta qué nivel de analítica llegan?', opciones: ['Descriptiva', 'Diagnóstica', 'Predictiva', 'Prescriptiva'] },
  { id: 'D3', dimension: 'D', dimensionNombre: 'Datos & Analítica', texto: '¿Qué tan capaces son líderes y equipos de interpretar datos?', opciones: ['Solo técnicos', 'Mandos medios', 'Mayoría de líderes', 'Toda la organización'] },
  { id: 'D4', dimension: 'D', dimensionNombre: 'Datos & Analítica', texto: '¿Cómo manejan privacidad, compliance y ética del dato?', opciones: ['Sin política', 'Políticas básicas', 'Cumplimiento activo', 'Cultura de data ethics'] },

  // I — IA & Automatización
  { id: 'I1', dimension: 'I', dimensionNombre: 'IA & Automatización', texto: '¿Nivel de adopción de IA generativa hoy?', opciones: ['No está en agenda', 'Uso individual espontáneo', 'Pilotos corporativos', 'Integrada en flujos'] },
  { id: 'I2', dimension: 'I', dimensionNombre: 'IA & Automatización', texto: '¿Nivel de automatización de procesos internos?', opciones: ['Mayoritariamente manuales', 'Automatización básica', 'Integrados digitalmente', 'Hiperautomatización'] },
  { id: 'I3', dimension: 'I', dimensionNombre: 'IA & Automatización', texto: '¿Qué tan preparados están los colaboradores para trabajar con IA?', opciones: ['No preparados', 'Solo técnicos', 'Habilidades crecientes', 'IA como amplificador'] },
  { id: 'I4', dimension: 'I', dimensionNombre: 'IA & Automatización', texto: '¿Tienen postura formal sobre uso responsable de IA?', opciones: ['Sin postura', 'Conversaciones iniciales', 'Política documentada', 'Gobernanza de IA activa'] },

  // T — Talento & Desarrollo
  { id: 'T1', dimension: 'T', dimensionNombre: 'Talento & Desarrollo', texto: '¿Cómo identifican brechas de habilidades digitales?', opciones: ['No formalmente', 'Feedback informal', 'Evaluaciones periódicas', 'Monitoreo continuo'] },
  { id: 'T2', dimension: 'T', dimensionNombre: 'Talento & Desarrollo', texto: 'Si necesitan cubrir un rol crítico digital mañana, ¿qué tan preparados están?', opciones: ['Sin alternativas internas', 'Potencial sin desarrollar', 'Planes de sucesión activos', 'Ecosistema propio'] },
  { id: 'T3', dimension: 'T', dimensionNombre: 'Talento & Desarrollo', texto: '¿Qué tan integradas están las competencias digitales en evaluaciones de desempeño?', opciones: ['No incluidas', 'Mencionadas sin peso', 'Con peso significativo', 'Eje central'] },
  { id: 'T4', dimension: 'T', dimensionNombre: 'Talento & Desarrollo', texto: '¿Qué rol juega RRHH en la agenda de transformación digital?', opciones: ['Administrativo', 'Ejecutor', 'Socio estratégico', 'Líder de la agenda'] },

  // F — Formación Continua
  { id: 'F1', dimension: 'F', dimensionNombre: 'Formación Continua', texto: '¿Cómo describe el estado actual del aprendizaje?', opciones: ['Reactiva', 'Anual y puntual', 'Programas periódicos', 'Aprendizaje continuo integrado'] },
  { id: 'F2', dimension: 'F', dimensionNombre: 'Formación Continua', texto: '¿Cómo miden impacto de la formación?', opciones: ['Encuesta de satisfacción', 'Prueba de conocimiento', 'Seguimiento en el puesto', 'Impacto en indicadores de negocio'] },
  { id: 'F3', dimension: 'F', dimensionNombre: 'Formación Continua', texto: '¿Qué tan personalizada es la formación?', opciones: ['Un programa para todos', 'Segmentado por área', 'Rutas por rol y nivel', 'Personalización individual'] },
  { id: 'F4', dimension: 'F', dimensionNombre: 'Formación Continua', texto: '¿El conocimiento se comparte entre colaboradores?', opciones: ['No circula', 'Conversaciones informales', 'Espacios formales de sharing', 'Organización que aprende junta'] },
];

export function calcularScores(respuestas: Record<string, number>): { dimensiones: Record<string, number>; overall: number; nivel: string } {
  const dims = ['L', 'C', 'D', 'I', 'T', 'F'];
  const dimensiones: Record<string, number> = {};
  
  for (const dim of dims) {
    const keys = [1, 2, 3, 4].map(i => `${dim}${i}`);
    const total = keys.reduce((sum, k) => sum + (respuestas[k] ?? 0), 0);
    // Max per dimension = 4 questions * 3 = 12, normalize to 100
    dimensiones[dim] = Math.round((total / 12) * 100);
  }
  
  const overall = Math.round(Object.values(dimensiones).reduce((a, b) => a + b, 0) / 6);
  
  let nivel: string;
  if (overall < 25) nivel = 'Emergente';
  else if (overall < 50) nivel = 'En Transición';
  else if (overall < 75) nivel = 'En Desarrollo';
  else nivel = 'Avanzado';
  
  return { dimensiones, overall, nivel };
}

export function getNivelColor(nivel: string): string {
  switch (nivel) {
    case 'Emergente': return 'destructive';
    case 'En Transición': return 'warning';
    case 'En Desarrollo': return 'primary';
    case 'Avanzado': return 'success';
    default: return 'muted';
  }
}

export function getScoreLabel(score: number): { label: string; color: string } {
  if (score < 33) return { label: 'Brecha crítica', color: 'destructive' };
  if (score < 66) return { label: 'En desarrollo', color: 'warning' };
  return { label: 'Fortaleza', color: 'success' };
}
