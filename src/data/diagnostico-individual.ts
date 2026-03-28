// Diagnóstico Individual — Modelo KSA (DigComp 3.0)
// K = Conocimiento (25%), S = Habilidad situacional (50%), A = Actitud/hábito (25%)
// P = Prompt engineering (solo en DIA)

export type TipoRol = 'lider' | 'tecnico' | 'operativo';
export type TipoPregunta = 'K' | 'S' | 'A' | 'P';

export interface PreguntaKSA {
  id: string;
  dimension: string;
  tipo: TipoPregunta;
  pregunta: string;
  contexto?: string;
  instruccion?: string;
  opciones: string[];
  roles: TipoRol[];
  isPrompt?: boolean; // Special prompt engineering question
}

export interface DimensionInd {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  roles: TipoRol[];
}

export const ROLES_INFO: Record<TipoRol, { emoji: string; titulo: string; descripcion: string }> = {
  lider: {
    emoji: '🧑‍💼',
    titulo: 'Líder / Directivo',
    descripcion: 'Gerente, director, coordinador, jefe de área o cualquier persona que gestione equipos',
  },
  tecnico: {
    emoji: '💻',
    titulo: 'Perfil técnico',
    descripcion: 'Desarrollador, analista de datos, ingeniero, especialista en ciberseguridad, QA, arquitecto de soluciones',
  },
  operativo: {
    emoji: '👩‍💼',
    titulo: 'Perfil no técnico / Operativo',
    descripcion: 'Comercial, operaciones, RRHH, finanzas, servicio al cliente, administrativo, comunicaciones',
  },
};

export const DIMENSIONES_IND: DimensionInd[] = [
  { id: 'HDB', nombre: 'Habilidades Digitales Básicas', descripcion: 'Uso de herramientas digitales, seguridad y colaboración en línea', icono: '🖥️', roles: ['lider', 'tecnico', 'operativo'] },
  { id: 'DIA', nombre: 'Datos & IA', descripcion: 'Comprensión y uso de datos e inteligencia artificial', icono: '🤖', roles: ['lider', 'tecnico', 'operativo'] },
  { id: 'ADP', nombre: 'Adaptabilidad & Aprendizaje', descripcion: 'Mentalidad de aprendizaje continuo y respuesta al cambio', icono: '🔄', roles: ['lider', 'tecnico', 'operativo'] },
  { id: 'LID', nombre: 'Liderazgo Digital', descripcion: 'Gestión del cambio, decisiones basadas en datos y transformación cultural', icono: '🎯', roles: ['lider'] },
  { id: 'TEC', nombre: 'Habilidades Técnicas', descripcion: 'Buenas prácticas de ingeniería, deuda técnica y actualización técnica', icono: '⚙️', roles: ['tecnico'] },
];

// Orden por dimensión: S → K → A (situacional primero, luego conocimiento, luego actitud)
export const PREGUNTAS_IND: PreguntaKSA[] = [
  // ═══════════════ HDB — Habilidades Digitales Básicas ═══════════════
  {
    id: 'HDB-S',
    dimension: 'HDB',
    tipo: 'S',
    pregunta: '¿Cómo organizaría el trabajo colaborativo?',
    contexto: 'Está coordinando un proyecto con tres personas de distintas áreas. Necesitan compartir documentos, hacer seguimiento de tareas y tener una reunión semanal.',
    opciones: [
      'Lo manejaría por correo electrónico y reuniones presenciales o por teléfono',
      'Usaría WhatsApp para la comunicación y compartiría archivos por correo',
      'Usaría una plataforma colaborativa (Teams, Slack, Google Workspace) para todo: documentos, tareas y reuniones',
      'Diseñaría un flujo de trabajo en herramientas colaborativas, definiría roles de acceso, y automatizaría recordatorios o notificaciones de avance',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },
  {
    id: 'HDB-K',
    dimension: 'HDB',
    tipo: 'K',
    pregunta: '¿Cuál de las siguientes afirmaciones describe mejor este escenario?',
    contexto: 'Un compañero le reenvía un correo urgente del "área de sistemas" pidiendo que haga clic en un enlace para actualizar su contraseña. El correo tiene el logo de la empresa pero viene de una dirección externa.',
    instruccion: 'Selecciona la opción que mejor describe tu conocimiento actual',
    opciones: [
      'Es normal que sistemas pida actualizar contraseñas por correo, seguiría el enlace',
      'Me genera duda, pero no sé exactamente por qué podría ser riesgoso',
      'Es una señal clara de phishing: correos legítimos de sistemas no piden credenciales por enlace externo',
      'Lo identifico inmediatamente como phishing, sé exactamente cómo reportarlo y alertaría al equipo',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },
  {
    id: 'HDB-A',
    dimension: 'HDB',
    tipo: 'A',
    pregunta: 'Cuando su empresa adopta una nueva herramienta digital (un nuevo CRM, una plataforma de gestión, un sistema de videoconferencia), ¿qué hace habitualmente?',
    opciones: [
      'Espero que alguien me enseñe o me obligue a usarla',
      'La aprendo lo mínimo para cumplir con lo que me piden',
      'La exploro por mi cuenta, veo tutoriales y busco sacarle el mejor provecho',
      'La aprendo en profundidad, experimento con funciones avanzadas y suelo ayudar a otros a adoptarla',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },

  // ═══════════════ DIA — Datos & IA ═══════════════
  {
    id: 'DIA-S',
    dimension: 'DIA',
    tipo: 'S',
    pregunta: '¿Qué haría?',
    contexto: 'Su jefe le pide preparar una recomendación sobre si lanzar un nuevo producto en una región. Le entrega una hoja de Excel con ventas de los últimos 2 años por región y un reporte de satisfacción de clientes.',
    opciones: [
      'Leería los números y haría un resumen de los más relevantes que encontré',
      'Haría una tabla comparativa de las regiones y señalaría cuál tiene mejores ventas',
      'Analizaría tendencias, cruzaría ventas con satisfacción por región, identificaría patrones y daría una recomendación argumentada con datos',
      'Haría el análisis anterior y además identificaría qué datos faltan para una decisión más sólida, sugeriría métricas adicionales a rastrear y presentaría escenarios con supuestos explícitos',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },
  {
    id: 'DIA-P',
    dimension: 'DIA',
    tipo: 'P',
    pregunta: 'Escribe el prompt que le enviarías a ChatGPT, Copilot o cualquier IA para que te ayude con esta tarea:',
    contexto: '"Necesitas preparar un resumen ejecutivo de los resultados de ventas del último trimestre para presentarlo a tu gerente."',
    instruccion: 'No hay una sola respuesta correcta. Escribe el prompt que usarías realmente — como si fueras a pegarlo en una IA ahora mismo. Mínimo 15 palabras.',
    opciones: [], // Not used for prompt type
    roles: ['lider', 'tecnico', 'operativo'],
    isPrompt: true,
  },
  {
    id: 'DIA-K',
    dimension: 'DIA',
    tipo: 'K',
    pregunta: '¿Qué es lo más preciso respecto a esta afirmación?',
    contexto: 'Su empresa implementó un chatbot con IA para atención al cliente. Un colega dice que "la IA ya sabe todo y siempre da respuestas correctas".',
    instruccion: 'Selecciona la opción que mejor describe tu conocimiento actual',
    opciones: [
      'Tiene razón, la IA entrenada con datos de la empresa es muy confiable',
      'No estoy seguro/a, supongo que depende de cómo fue programada',
      'No es correcto: la IA puede generar respuestas incorrectas o sesgadas — requiere supervisión humana',
      'Es incorrecto. La IA puede alucinar, reproducir sesgos de sus datos de entrenamiento y fallar en casos atípicos. Sé cómo diseñar controles de calidad para sistemas de IA',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },
  {
    id: 'DIA-A',
    dimension: 'DIA',
    tipo: 'A',
    pregunta: 'En su trabajo diario, ¿con qué frecuencia usa herramientas de inteligencia artificial (ChatGPT, Copilot, Gemini, Perplexity u otras) para tareas concretas?',
    opciones: [
      'Nunca o casi nunca — no las he incorporado a mi trabajo',
      'Ocasionalmente, cuando alguien me lo sugiere o para curiosidad',
      'Regularmente — las uso para tareas específicas de mi rol (redactar, resumir, analizar, buscar información)',
      'Las tengo integradas como parte de mi flujo diario y experimento activamente con nuevos casos de uso en mi trabajo',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },

  // ═══════════════ ADP — Adaptabilidad & Aprendizaje ═══════════════
  {
    id: 'ADP-S',
    dimension: 'ADP',
    tipo: 'S',
    pregunta: '¿Qué haría?',
    contexto: 'Su empresa anuncia que en 30 días migrarán toda la gestión de proyectos a una nueva plataforma que usted nunca ha usado. El entrenamiento oficial es un webinar de 2 horas.',
    opciones: [
      'Esperaría el webinar y luego aprendería en el día a día con la ayuda de mis compañeros',
      'Asistiría al webinar y tomaría notas para consultarlas después',
      'Antes del webinar, buscaría tutoriales y videos de la plataforma para llegar con una base; después la usaría desde el primer día',
      'Haría lo anterior y además me ofrecería a apoyar a otros en la adopción, documentaría lo aprendido y propondría mejoras al proceso de implementación',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },
  {
    id: 'ADP-K',
    dimension: 'ADP',
    tipo: 'K',
    pregunta: '¿Cuál de estas afirmaciones describe mejor la forma más efectiva de mantenerse relevante profesionalmente?',
    contexto: 'El Foro Económico Mundial estima que el 44% de las habilidades laborales actuales quedarán obsoletas en los próximos 5 años.',
    instruccion: 'Selecciona la opción que mejor describe tu conocimiento actual',
    opciones: [
      'Dominar bien las herramientas que ya uso — la experiencia es el mejor activo',
      'Hacer cursos cuando la empresa los ofrezca o cuando haya un cambio importante',
      'Desarrollar el hábito de aprender continuamente, combinando habilidades técnicas con capacidad de adaptación',
      'Lo anterior, más la capacidad de identificar activamente qué habilidades serán relevantes antes de que sean urgentes, y construir un plan de desarrollo propio',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },
  {
    id: 'ADP-A',
    dimension: 'ADP',
    tipo: 'A',
    pregunta: 'En los últimos 3 meses, ¿cuántas actividades de aprendizaje digital ha completado por iniciativa propia? (cursos, tutoriales, podcasts, libros, comunidades, certificaciones — no contabilice las obligatorias de la empresa)',
    opciones: [
      'Ninguna — no he buscado aprender algo nuevo por mi cuenta',
      'Una o dos actividades cortas (un video, un artículo largo)',
      'Entre 2 y 5 actividades — tengo el hábito de actualizarme regularmente',
      'Más de 5 actividades — el aprendizaje autónomo es una práctica constante en mi vida profesional',
    ],
    roles: ['lider', 'tecnico', 'operativo'],
  },

  // ═══════════════ LID — Liderazgo Digital (solo líderes) ═══════════════
  {
    id: 'LID-S',
    dimension: 'LID',
    tipo: 'S',
    pregunta: '¿Cómo lo gestionaría?',
    contexto: 'Uno de sus equipos tiene resistencia alta a usar las nuevas herramientas digitales que la empresa implementó hace 3 meses. La mayoría dice que "el sistema antiguo era mejor".',
    opciones: [
      'Comunicaría que el uso es obligatorio y haría seguimiento de quiénes cumplen',
      'Pediría al área de TI o de formación que hiciera un refuerzo del entrenamiento',
      'Escucharía las fricciones concretas del equipo, identificaría si son problemas de usabilidad o de mentalidad, y co-diseñaría con ellos un plan de adopción gradual',
      'Haría lo anterior y además identificaría a los adoptadores tempranos del equipo para que sean embajadores internos, crearía incentivos visibles para la adopción y mediría el progreso con indicadores claros',
    ],
    roles: ['lider'],
  },
  {
    id: 'LID-K',
    dimension: 'LID',
    tipo: 'K',
    pregunta: '¿Qué consideraciones son más importantes antes de adoptarlo?',
    contexto: 'Su empresa quiere implementar IA en el proceso de reclutamiento para filtrar hojas de vida automáticamente. Como líder, usted debe evaluar esta decisión.',
    instruccion: 'Selecciona la opción que mejor describe tu conocimiento actual',
    opciones: [
      'Si ahorra tiempo en el proceso, tiene sentido implementarlo cuanto antes',
      'Habría que probarlo primero para ver si funciona bien',
      'Es necesario evaluar: posibles sesgos en el algoritmo, transparencia hacia los candidatos, cumplimiento legal y quién tiene la decisión final',
      'Lo anterior, más definir un marco de gobernanza: criterios de auditoría del sistema, protocolo de apelaciones para candidatos, métricas de equidad y revisión periódica del modelo',
    ],
    roles: ['lider'],
  },
  {
    id: 'LID-A',
    dimension: 'LID',
    tipo: 'A',
    pregunta: 'En su gestión del día a día como líder, ¿con qué frecuencia usa datos o indicadores para tomar o fundamentar decisiones sobre su equipo o área?',
    opciones: [
      'Raramente — me baso principalmente en mi experiencia y en lo que observo directamente',
      'Ocasionalmente — cuando me presentan reportes en reuniones o cuando hay un problema evidente',
      'Regularmente — tengo indicadores que reviso y uso para fundamentar mis decisiones y conversaciones con el equipo',
      'Siempre — defino los indicadores que necesito seguir, los reviso de forma proactiva y los uso para anticipar problemas antes de que escalen',
    ],
    roles: ['lider'],
  },

  // ═══════════════ TEC — Habilidades Técnicas (solo técnicos) ═══════════════
  {
    id: 'TEC-S',
    dimension: 'TEC',
    tipo: 'S',
    pregunta: '¿Cómo lo enfrenta?',
    contexto: 'Le asignan construir una funcionalidad nueva en un sistema existente. Al revisar el código base, encuentra que está mal documentado, tiene poca cobertura de pruebas y la arquitectura es difícil de entender.',
    opciones: [
      'Agrego mi funcionalidad de la forma más rápida posible para cumplir el plazo',
      'Trato de entender lo que puedo y construyo sobre lo existente intentando no romper nada',
      'Levanto el contexto necesario, identifico los riesgos de deuda técnica, agrego pruebas para las partes que voy a tocar y documento lo que hago',
      'Hago lo anterior y además estimo el esfuerzo de refactoring necesario, lo comunico al equipo con argumentos de impacto en velocidad futura, y propongo un plan incremental para mejorar la salud del código base',
    ],
    roles: ['tecnico'],
  },
  {
    id: 'TEC-K',
    dimension: 'TEC',
    tipo: 'K',
    pregunta: '¿Qué representa esto desde una perspectiva técnica?',
    contexto: 'Un compañero de su equipo sube código directamente a producción sin pasar por revisión ni pruebas automatizadas porque "el cambio era pequeño y urgente".',
    instruccion: 'Selecciona la opción que mejor describe tu conocimiento actual',
    opciones: [
      'Es razonable si el cambio es realmente pequeño — a veces la agilidad es más importante',
      'No es ideal, pero pasa en todos los equipos con deadlines apretados',
      'Es una práctica riesgosa: incluso cambios pequeños pueden generar regresiones. Las buenas prácticas requieren revisión de código y pruebas antes de producción',
      'Es una falla de proceso. Un equipo maduro tiene pipelines CI/CD que hacen esto imposible — los despliegues a producción siempre pasan por pruebas automatizadas y revisión, sin excepción',
    ],
    roles: ['tecnico'],
  },
  {
    id: 'TEC-A',
    dimension: 'TEC',
    tipo: 'A',
    pregunta: 'En los últimos 3 meses, ¿cómo ha mantenido o actualizado sus habilidades técnicas por iniciativa propia?',
    opciones: [
      'No he dedicado tiempo específico a actualización técnica — el trabajo diario es suficiente aprendizaje',
      'He leído algunos artículos o visto videos cuando surgió una necesidad puntual',
      'He completado al menos un curso, tutorial estructurado o proyecto personal para aprender algo nuevo',
      'Tengo una práctica continua: sigo comunidades técnicas, contribuyo a proyectos, experimento con nuevas tecnologías y comparto lo aprendido con mi equipo',
    ],
    roles: ['tecnico'],
  },
];

// ═══════════════ SCORING ═══════════════

export function scoreDimension(respK: number, respS: number, respA: number): number {
  const raw = respK * 0.25 + respS * 0.50 + respA * 0.25;
  return Math.round((raw / 3) * 100);
}

// DIA has special scoring with prompt (P) component
export function scoreDIA(K: number, P: number, S: number, A: number): number {
  return Math.round(((K * 0.20) + (P * 0.30) + (S * 0.35) + (A * 0.15)) / 3 * 100);
}

// ═══════════════ PROMPT EVALUATION ═══════════════

export interface PromptEvaluation {
  criterios: { c1: number; c2: number; c3: number; c4: number; c5: number };
  total: number;
  score: number;
}

export function evaluarPrompt(texto: string): PromptEvaluation {
  const palabras = texto.trim().split(/\s+/).filter(w => w.length > 0);
  const lower = texto.toLowerCase();

  const c1 = palabras.length >= 30 ? 1 : 0;

  const ctxPalabras = ['para','porque','ya que','con el fin','audiencia',
    'gerente','equipo','cliente','propósito','objetivo','contexto',
    'trimestre','resultados','ventas','presentación','dirigido'];
  const c2 = ctxPalabras.some(p => lower.includes(p)) ? 1 : 0;

  const fmtPalabras = ['formato','estructura','puntos','bullet','lista',
    'párrafo','tabla','resumen','máximo','mínimo','palabras','secciones',
    'incluye','incluir','organiza','divide','título','corto','breve',
    'detallado','conciso'];
  const c3 = fmtPalabras.some(p => lower.includes(p)) ? 1 : 0;

  const tonoPalabras = ['tono','formal','informal','profesional','ejecutivo',
    'claro','directo','simple','técnico','persuasivo','neutral','amigable',
    'serio','objetivo','lenguaje','estilo','actúa como','eres un','eres una',
    'actua como','imagina que'];
  const c4 = tonoPalabras.some(p => lower.includes(p)) ? 1 : 0;

  const tieneVariables = /\[.*?\]|\{.*?\}|<.*?>/.test(texto);
  const datosPalabras = ['último trimestre','q1','q2','q3','q4','%',
    'millones','miles','cifras','datos','métricas','kpi','indicadores','números'];
  const c5 = (tieneVariables || datosPalabras.some(p => lower.includes(p))) ? 1 : 0;

  const total = c1 + c2 + c3 + c4 + c5;
  const score = total <= 1 ? 0 : total === 2 ? 1 : total === 3 ? 2 : 3;

  return { criterios: { c1, c2, c3, c4, c5 }, total, score };
}

export const PROMPT_CRITERIOS_LABELS = [
  { key: 'c1', label: 'Longitud y desarrollo' },
  { key: 'c2', label: 'Contexto explícito (propósito, audiencia)' },
  { key: 'c3', label: 'Formato o estructura solicitada' },
  { key: 'c4', label: 'Tono o estilo especificado' },
  { key: 'c5', label: 'Datos o variables concretas' },
];

export const PROMPT_NIVELES: Record<number, { nivel: string; mensaje: string }> = {
  0: {
    nivel: 'Iniciando en prompting',
    mensaje: 'Tu prompt es muy básico para esta tarea. Los prompts efectivos van más allá de describir la tarea — especifican el formato, el tono, la audiencia y los datos relevantes. ¿Para quién es el resumen? ¿Cuántas páginas? ¿Qué tono debe tener?',
  },
  1: {
    nivel: 'Prompting básico',
    mensaje: 'Buen comienzo. Tu prompt da algo de contexto, pero le falta especificar el formato esperado y el tono de la respuesta.',
  },
  2: {
    nivel: 'Prompting intermedio',
    mensaje: 'Sólido. Tu prompt tiene varios elementos que ayudan a la IA a entender la tarea. Para llevarlo al siguiente nivel, especifica el tono exacto o usa marcadores de variables [como estos].',
  },
  3: {
    nivel: 'Prompting avanzado',
    mensaje: 'Excelente prompt. Tienes claro cómo comunicarte con una IA — contexto, formato, tono y datos específicos. Eso te pone por encima del 80% de los usuarios de IA en el mercado.',
  },
};

export function getPromptNivelLabel(score: number): string {
  return score === 0 ? 'Iniciando' : score === 1 ? 'Básico' : score === 2 ? 'Intermedio' : 'Avanzado';
}

export function scoreGeneral(scores: Record<string, number>): number {
  const vals = Object.values(scores);
  if (vals.length === 0) return 0;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export function calcularScoresInd(
  respuestas: Record<string, number>,
  rol: TipoRol
): { dimensiones: Record<string, number>; overall: number } {
  const dims = DIMENSIONES_IND.filter(d => d.roles.includes(rol));
  const dimensiones: Record<string, number> = {};

  for (const dim of dims) {
    const K = respuestas[`${dim.id}-K`] ?? 0;
    const S = respuestas[`${dim.id}-S`] ?? 0;
    const A = respuestas[`${dim.id}-A`] ?? 0;
    if (dim.id === 'DIA') {
      const P = respuestas[`${dim.id}-P`] ?? 0;
      dimensiones[dim.id] = scoreDIA(K, P, S, A);
    } else {
      dimensiones[dim.id] = scoreDimension(K, S, A);
    }
  }

  return { dimensiones, overall: scoreGeneral(dimensiones) };
}

// ═══════════════ NIVELES ═══════════════

export function getNivelInd(score: number): { emoji: string; nivel: string; mensaje: string; color: string } {
  if (score <= 30) return { emoji: '🔴', nivel: 'Iniciando', mensaje: 'Hay oportunidades claras para desarrollar tus capacidades en IA', color: 'text-red-400' };
  if (score <= 55) return { emoji: '🟡', nivel: 'Explorando', mensaje: 'Tienes bases, pero hay brechas concretas para trabajar con IA con confianza', color: 'text-warning' };
  if (score <= 75) return { emoji: '🔵', nivel: 'Aplicando', mensaje: 'Usas IA en tu trabajo, el reto es hacerlo de forma más sistemática y profunda', color: 'text-primary' };
  return { emoji: '🟢', nivel: 'Referente', mensaje: 'Tienes habilidades avanzadas en IA para tu rol — tu reto es multiplicarlas en tu equipo', color: 'text-success' };
}

// ═══════════════ ALERTAS AUTOMÁTICAS ═══════════════

export interface AlertaKSA {
  dimension: string;
  tipo: 'brecha-ka' | 'sobreestimacion' | 'equilibrado';
  mensaje: string;
  icono: string;
}

export function detectarAlertas(respuestas: Record<string, number>, rol: TipoRol): AlertaKSA[] {
  const alertas: AlertaKSA[] = [];
  const dims = DIMENSIONES_IND.filter(d => d.roles.includes(rol));

  for (const dim of dims) {
    const K = respuestas[`${dim.id}-K`] ?? 0;
    const S = respuestas[`${dim.id}-S`] ?? 0;
    const A = respuestas[`${dim.id}-A`] ?? 0;

    // Brecha K-A alta (sabe pero no lo hace)
    if (K >= 2 && A <= 1) {
      alertas.push({
        dimension: dim.id,
        tipo: 'brecha-ka',
        mensaje: `${dim.nombre}: Tienes el conocimiento conceptual, pero los hábitos aún no están instalados. El conocimiento sin práctica no genera impacto real.`,
        icono: '⚠️',
      });
    }
    // Sobreestimación potencial (A alto, S bajo)
    else if (A >= 2 && S <= 1) {
      alertas.push({
        dimension: dim.id,
        tipo: 'sobreestimacion',
        mensaje: `${dim.nombre}: Tu frecuencia de uso es alta, pero las situaciones prácticas muestran oportunidades de profundización. Considera formación más aplicada.`,
        icono: '🔍',
      });
    }
  }

  // Perfil equilibrado check
  const todosEquilibrados = dims.every(dim => {
    const K = respuestas[`${dim.id}-K`] ?? 0;
    const S = respuestas[`${dim.id}-S`] ?? 0;
    const A = respuestas[`${dim.id}-A`] ?? 0;
    return Math.abs(K - S) < 2 && Math.abs(K - A) < 2 && Math.abs(S - A) < 2;
  });

  if (todosEquilibrados && alertas.length === 0) {
    alertas.push({
      dimension: 'general',
      tipo: 'equilibrado',
      mensaje: 'Tienes un perfil equilibrado — tu conocimiento, habilidad y hábitos están alineados.',
      icono: '✅',
    });
  }

  return alertas;
}

// Helper: get preguntas for a given rol
export function getPreguntasParaRol(rol: TipoRol): PreguntaKSA[] {
  return PREGUNTAS_IND.filter(p => p.roles.includes(rol));
}
