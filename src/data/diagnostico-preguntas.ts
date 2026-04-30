export type QuestionType = 'scale' | 'single' | 'form';

export interface Opcion {
  emoji: string;
  label: string;
  subtexto: string;
}

export interface Pregunta {
  id: string;
  dimension: string;
  dimensionNombre: string;
  subdimension: string;
  texto: string;
  contexto: string;
  tipo: QuestionType;
  opciones: Opcion[];
  activa?: boolean;
}

export const DIMENSIONES: Record<string, { nombre: string; icon: string; color: string; central?: boolean }> = {
  I: { nombre: 'IA en Operación', icon: '🤖', color: '#FF6B8A', central: true },
  L: { nombre: 'Liderazgo para la Era de la IA', icon: '🎯', color: '#6C46EB' },
  C: { nombre: 'Cultura de Adopción de IA', icon: '🧬', color: '#00C98D' },
  D: { nombre: 'Datos como fundamento para la IA', icon: '📊', color: '#F9B32A' },
  T: { nombre: 'Talento Preparado para la IA', icon: '👥', color: '#00C98D' },
  F: { nombre: 'Aprendizaje Continuo en IA', icon: '🎓', color: '#A78BFA' },
};

const PREGUNTAS_ALL: Pregunta[] = [
  // ─── L — Liderazgo Digital ───
  {
    id: 'L1', dimension: 'L', dimensionNombre: 'Liderazgo para la Era de la IA',
    subdimension: 'Visión y compromiso ejecutivo',
    tipo: 'scale',
    texto: '¿Hasta dónde llega el compromiso real de su alta dirección con la adopción estratégica de la IA?',
    contexto: '**Deloitte (2024)** identifica el liderazgo como el factor #1 diferenciador entre organizaciones de alta y baja madurez. No se mide en discursos — se mide en decisiones, inversión y comportamientos visibles.',
    opciones: [
      { emoji: '💬', label: 'Lo enuncian', subtexto: 'Discurso de IA sin inversión estructurada' },
      { emoji: '📋', label: 'Lo planean', subtexto: 'Hoja de ruta, ejecución esporádica' },
      { emoji: '💰', label: 'Lo financian', subtexto: 'Presupuesto asignado y roles dedicados' },
      { emoji: '🚀', label: 'Lo protagonizan', subtexto: 'C-level rinde cuentas del avance en IA' },
    ],
  },
  {
    id: 'L2', dimension: 'L', dimensionNombre: 'Liderazgo para la Era de la IA',
    subdimension: 'Decisiones basadas en datos',
    tipo: 'single',
    texto: 'Cuando el equipo directivo toma decisiones estratégicas, ¿qué tan presentes están los datos y las herramientas de IA?',
    contexto: '**McKinsey Digital Quotient** evalúa si el liderazgo decide con datos como indicador central de madurez — no si "tienen dashboards", sino si los usan para decidir de verdad.',
    opciones: [
      { emoji: '🤔', label: 'Intuición y experiencia', subtexto: 'Los datos no llegan estructurados a la mesa directiva' },
      { emoji: '📈', label: 'Datos para validar lo ya decidido', subtexto: 'Se usan cifras que confirman la posición previa' },
      { emoji: '🔍', label: 'Datos como insumo regular', subtexto: 'Informan buena parte de las decisiones estratégicas' },
      { emoji: '🧠', label: 'Cultura orientada a datos e IA en el liderazgo', subtexto: 'Ninguna decisión relevante se toma sin datos ni sin explorar qué aporta la IA' },
    ],
  },
  {
    id: 'L3', dimension: 'L', dimensionNombre: 'Liderazgo para la Era de la IA',
    subdimension: 'Gestión activa del cambio',
    tipo: 'single',
    texto: '¿Cómo gestiona su liderazgo la resistencia interna cuando se implementan soluciones o cambios impulsados por IA?',
    contexto: 'Según **Prosci (2025)**, el patrocinio ejecutivo activo es el factor #1 de éxito en transformaciones. La mayoría falla no por tecnología — sino por ausencia de liderazgo visible del cambio.',
    opciones: [
      { emoji: '🙈', label: 'No la gestiona activamente', subtexto: 'El cambio se anuncia y se espera adaptación' },
      { emoji: '📧', label: 'Comunica pero no acompaña', subtexto: 'Hay mensajes pero poca presencia en el proceso' },
      { emoji: '🛠️', label: 'Destina recursos y metodología', subtexto: 'Plan de gestión del cambio con líderes asignados' },
      { emoji: '🌟', label: 'Liderazgo activo y visible', subtexto: 'Directivos son embajadores del cambio sostenidamente' },
    ],
  },
  {
    id: 'L4', dimension: 'L', dimensionNombre: 'Liderazgo para la Era de la IA',
    subdimension: 'Inversión en capacidades digitales',
    tipo: 'single',
    texto: '¿Qué porción del presupuesto de formación y desarrollo está orientada a capacidades de inteligencia artificial este año?',
    contexto: '**IDC MaturityScape** incluye la inversión en talento digital como variable cuantificable. Las organizaciones avanzadas destinan entre el 30% y 50% de su L&D a capacidades digitales.',
    opciones: [
      { emoji: '⬜', label: 'Menos del 10%', subtexto: 'Inversión en formación de IA marginal o inexistente' },
      { emoji: '🟨', label: 'Entre 10% y 25%', subtexto: 'Hay iniciativas aisladas, no es prioridad presupuestal' },
      { emoji: '🟧', label: 'Entre 25% y 50%', subtexto: 'La IA tiene peso real en el plan de Formación y Desarrollo' },
      { emoji: '🟩', label: 'Más del 50%', subtexto: 'Capacidades de IA son el eje central del desarrollo' },
    ],
  },

  // ─── C — Cultura & Cambio ───
  {
    id: 'C1', dimension: 'C', dimensionNombre: 'Cultura de Adopción de IA',
    subdimension: 'Tolerancia al error y experimentación',
    tipo: 'single',
    texto: '¿Cómo reacciona su organización cuando un piloto o experimento de IA no da los resultados esperados?',
    contexto: '**BCG Digital Acceleration Index** mide la cultura de experimentación como diferenciador clave. Las organizaciones que sancionan el error desaceleran su transformación — las que aprenden de él, la aceleran.',
    opciones: [
      { emoji: '❄️', label: 'El fracaso tiene consecuencias negativas', subtexto: 'Hay temor a probar cosas nuevas' },
      { emoji: '🤫', label: 'Se guarda silencio y se sigue adelante', subtexto: 'No se castiga, pero tampoco se aprende' },
      { emoji: '📝', label: 'Se analiza y documenta el aprendizaje', subtexto: 'Proceso para extraer lecciones de los fracasos' },
      { emoji: '🔄', label: 'Cultura de iteración y mejora', subtexto: 'Fallar rápido y aprender es parte del ADN' },
    ],
  },
  {
    id: 'C2', dimension: 'C', dimensionNombre: 'Cultura de Adopción de IA',
    subdimension: 'Colaboración cross-funcional',
    tipo: 'single',
    texto: 'Cuando distintas áreas necesitan colaborar para implementar una solución de IA, ¿qué ocurre habitualmente?',
    contexto: '**MIT Sloan / Capgemini** encontraron que la colaboración transversal es el principal predictor de éxito en transformación digital — más que la tecnología disponible.',
    opciones: [
      { emoji: '🏝️', label: 'Silos: cada área trabaja sola', subtexto: 'Colaboración entre áreas escasa y llena de fricción' },
      { emoji: '📧', label: 'Comunicación formal y lenta', subtexto: 'Se colabora pero a través de procesos burocráticos' },
      { emoji: '🤝', label: 'Colaboración ágil en proyectos', subtexto: 'Hay equipos cross-funcionales que trabajan bien juntos' },
      { emoji: '🌐', label: 'Cultura de red integrada', subtexto: 'Colaboración fluye naturalmente entre áreas y jerarquías' },
    ],
  },
  {
    id: 'C3', dimension: 'C', dimensionNombre: 'Cultura de Adopción de IA',
    subdimension: 'Mentalidad de aprendizaje continuo',
    tipo: 'single',
    texto: 'Si le preguntara a sus colaboradores sobre su última actividad de aprendizaje en inteligencia artificial, ¿qué responderían?',
    contexto: '**Gartner (2024):** el 58% de los empleados no ha actualizado sus habilidades digitales en el último año. La mentalidad de aprendizaje continuo es escasa — y una ventaja competitiva cuando existe.',
    opciones: [
      { emoji: '🤷', label: '"¿Formación en IA? No hemos tenido"', subtexto: 'La formación en IA no es hábito ni expectativa' },
      { emoji: '📅', label: '"Hubo algo hace unos meses"', subtexto: 'Formación esporádica, no es prioritaria' },
      { emoji: '📚', label: '"Estoy en un programa de la empresa"', subtexto: 'Hay iniciativas activas de IA aunque no todos participan' },
      { emoji: '🚀', label: '"Esta semana usé o exploré una herramienta de IA"', subtexto: 'El aprendizaje en IA es hábito visible individual y organizacional' },
    ],
  },
  {
    id: 'C4', dimension: 'C', dimensionNombre: 'Cultura de Adopción de IA',
    subdimension: 'Seguridad psicológica para la experimentación con IA',
    tipo: 'single',
    texto: '¿Qué tan seguro se siente su equipo de proponer o probar iniciativas de IA sin miedo a fallar o ser juzgado?',
    contexto: '**Google Project Aristotle (2016)** identificó la seguridad psicológica como el factor #1 de los equipos de alto rendimiento. Sin ella, ninguna cultura de innovación con IA es posible — las personas ejecutan instrucciones pero no experimentan.',
    opciones: [
      { emoji: '😶', label: 'Hay temor', subtexto: 'Nadie propone nada sin aprobación previa' },
      { emoji: '💬', label: 'Apertura en el discurso', subtexto: 'Hay disposición declarada pero pocos se atreven en la práctica' },
      { emoji: '🛡️', label: 'Experimentación con respaldo', subtexto: 'Se propone y se prueba con respaldo visible del liderazgo' },
      { emoji: '🚀', label: 'Cultura de innovación activa', subtexto: 'Las ideas de IA se celebran, se iteran y se escalan' },
    ],
  },

  // ─── D — Datos & Analítica ───
  {
    id: 'D1', dimension: 'D', dimensionNombre: 'Datos como fundamento para la IA',
    subdimension: 'Calidad y gobernanza del dato',
    tipo: 'single',
    texto: '¿En qué estado están los datos de su organización como insumo para decisiones e implementación de IA?',
    contexto: '**Gartner** estima que los datos de baja calidad cuestan en promedio USD 12.9 millones anuales a las organizaciones. Antes de analítica avanzada, se necesita confianza en el dato.',
    opciones: [
      { emoji: '🌫️', label: 'Dispersos y poco confiables', subtexto: 'Datos en distintos lugares y nadie confía en ellos' },
      { emoji: '📂', label: 'Centralizados sin estándares', subtexto: 'Hay repositorio pero con problemas de calidad' },
      { emoji: '🔧', label: 'Gobernanza incipiente', subtexto: 'Procesos de calidad del dato en áreas clave' },
      { emoji: '🏆', label: 'Datos como activo estratégico', subtexto: 'Gobernanza formal, diccionario de datos, ownership definido' },
    ],
  },
  {
    id: 'D2', dimension: 'D', dimensionNombre: 'Datos como fundamento para la IA',
    subdimension: 'Nivel de analítica en uso',
    tipo: 'single',
    texto: '¿Hasta qué nivel de analítica e inteligencia artificial llega su organización en la práctica cotidiana?',
    contexto: '**Digitopia DAIMI** distingue cuatro niveles: descriptiva (qué pasó), diagnóstica (por qué), predictiva (qué pasará) y prescriptiva (qué hacer). Cada nivel multiplica el valor extraído del dato.',
    opciones: [
      { emoji: '📊', label: 'Descriptiva: reportes de lo que pasó', subtexto: 'Dashboards e informes históricos básicos' },
      { emoji: '🔍', label: 'Diagnóstica: se analiza el porqué', subtexto: 'Se investigan causas y cruces de variables' },
      { emoji: '🔮', label: 'Predictiva: se anticipan tendencias', subtexto: 'Modelos de predicción en al menos un área' },
      { emoji: '⚙️', label: 'Prescriptiva: el dato recomienda acción', subtexto: 'Sistemas de IA sugieren o automatizan decisiones en tiempo real' },
    ],
  },
  {
    id: 'D3', dimension: 'D', dimensionNombre: 'Datos como fundamento para la IA',
    subdimension: 'Alfabetismo de datos en toda la organización',
    tipo: 'scale',
    texto: 'Más allá del área de analytics, ¿qué tan capaces son sus líderes y equipos de interpretar datos y trabajar con outputs de inteligencia artificial?',
    contexto: '**Gartner (2024):** el 53% de los CDOs identifica el bajo alfabetismo en datos fuera del área técnica como su principal obstáculo. La analítica no escala si solo unos pocos la entienden.',
    opciones: [
      { emoji: '🙈', label: 'Solo los técnicos', subtexto: 'Solo el data team interpreta datos' },
      { emoji: '👔', label: 'Mandos medios', subtexto: 'Algunos gerentes consultan reportes' },
      { emoji: '📋', label: 'Mayoría de líderes', subtexto: 'Líderes deciden con datos regularmente' },
      { emoji: '🌐', label: 'Toda la organización', subtexto: 'Cualquier colaborador lee datos de su rol y entiende cómo la IA los usa' },
    ],
  },
  {
    id: 'D4', dimension: 'D', dimensionNombre: 'Datos como fundamento para la IA',
    subdimension: 'Privacidad, seguridad y ética del dato',
    tipo: 'single',
    texto: '¿Cómo maneja su organización la privacidad de los datos, el compliance y el uso ético de la IA?',
    contexto: '**PwC Digital IQ** incluye la gobernanza ética del dato como dimensión de madurez. Con regulaciones crecientes (Ley 1581 en Colombia, GDPR), esto ya no es opcional para ninguna organización.',
    opciones: [
      { emoji: '⚠️', label: 'Sin política formal', subtexto: 'No hay lineamientos de privacidad o seguridad' },
      { emoji: '📄', label: 'Políticas básicas documentadas', subtexto: 'Documentación existe pero poca aplicación real' },
      { emoji: '🔐', label: 'Cumplimiento activo', subtexto: 'Se cumple normativa, hay roles responsables y auditorías' },
      { emoji: '🛡️', label: 'Cultura de data ethics', subtexto: 'Privacidad de datos y uso ético de la IA son valores organizacionales activos' },
    ],
  },

  // ─── I — IA & Automatización ───
  {
    id: 'I1', dimension: 'I', dimensionNombre: 'IA en Operación',
    subdimension: 'Adopción de IA generativa',
    tipo: 'single',
    texto: '¿Cómo describe el nivel de adopción de herramientas de inteligencia artificial generativa en su organización hoy?',
    contexto: '**McKinsey (2024):** el 65% de las organizaciones ya usa IA generativa en al menos una función. La brecha entre quienes la adoptan y quienes la ignoran se amplía cada trimestre.',
    opciones: [
      { emoji: '😶', label: 'No está en la agenda', subtexto: 'La IA es tema de noticias, no de herramientas en uso' },
      { emoji: '🛠️', label: 'Uso individual espontáneo', subtexto: 'Algunos la usan por cuenta propia, sin lineamiento' },
      { emoji: '🏢', label: 'Pilotos corporativos activos', subtexto: 'Proyectos piloto formales en una o más áreas' },
      { emoji: '⚡', label: 'Integrada en flujos de trabajo', subtexto: 'La IA ya hace parte del trabajo cotidiano de varios equipos' },
    ],
  },
  {
    id: 'I2', dimension: 'I', dimensionNombre: 'IA en Operación',
    subdimension: 'Automatización de procesos internos',
    tipo: 'single',
    texto: '¿En qué nivel está la automatización inteligente de procesos en su organización?',
    contexto: '**Deloitte Digital Pivots** incluye la automatización como uno de los 3 pilares fundacionales de la madurez digital. Sin ella, el talento gasta energía en tareas que no generan valor.',
    opciones: [
      { emoji: '📋', label: 'Procesos mayoritariamente manuales', subtexto: 'Flujos internos dependen de trabajo manual repetitivo' },
      { emoji: '⚙️', label: 'Automatización básica', subtexto: 'Automatizaciones puntuales sin estrategia integral' },
      { emoji: '🔗', label: 'Procesos integrados digitalmente', subtexto: 'Principales flujos digitalizados y parcialmente automatizados' },
      { emoji: '🤖', label: 'Hiperautomatización con IA en marcha', subtexto: 'IA, RPA y orquestación de procesos en varias áreas' },
    ],
  },
  {
    id: 'I3', dimension: 'I', dimensionNombre: 'IA en Operación',
    subdimension: 'Medición del retorno de iniciativas de IA',
    tipo: 'single',
    texto: '¿Cómo mide su organización el retorno de sus iniciativas de inteligencia artificial?',
    contexto: '**McKinsey (2024):** solo el 21% de las organizaciones que adoptaron IA mide su impacto en indicadores de negocio. Sin métricas claras, la inversión en IA se vuelve un gasto difícil de justificar y de escalar.',
    opciones: [
      { emoji: '🌫️', label: 'No medimos', subtexto: 'Adoptamos herramientas sin métricas de éxito definidas' },
      { emoji: '📊', label: 'Medimos uso y satisfacción', subtexto: 'Sabemos cuántos usan la IA, no qué impacto genera' },
      { emoji: '📈', label: 'Indicadores de eficiencia', subtexto: 'Tenemos indicadores vinculados a proyectos específicos de IA' },
      { emoji: '🏆', label: 'Retorno integrado a la estrategia', subtexto: 'El retorno de la IA está en los indicadores estratégicos de la organización' },
    ],
  },
  {
    id: 'I4', dimension: 'I', dimensionNombre: 'IA en Operación',
    subdimension: 'Gobernanza y ética de IA',
    tipo: 'single',
    texto: '¿Su organización tiene una postura formal sobre cómo usar la IA de manera responsable?',
    contexto: '**Gartner (2024):** el 79% de los líderes esperan políticas de IA responsable, pero menos del 30% las tiene formalizadas. Esta brecha crea riesgo reputacional y operativo creciente.',
    opciones: [
      { emoji: '🌫️', label: 'Sin postura definida', subtexto: 'No hay lineamientos sobre cuándo y cómo usar IA' },
      { emoji: '💬', label: 'Conversaciones iniciales', subtexto: 'Se discute pero sin política formal aún' },
      { emoji: '📄', label: 'Política documentada', subtexto: 'Guía de uso de IA aprobada y comunicada' },
      { emoji: '🏛️', label: 'Gobernanza de IA activa', subtexto: 'Comité, principios éticos, auditorías y formación en uso responsable' },
    ],
  },

  // ─── T — Talento & Desarrollo ───
  {
    id: 'T1', dimension: 'T', dimensionNombre: 'Talento Preparado para la IA',
    subdimension: 'Identificación de brechas de habilidades',
    tipo: 'single',
    texto: '¿Cómo identifica su organización las brechas de competencias en IA de sus equipos?',
    contexto: '**IDC MaturityScape** evalúa la visibilidad de brechas como prerrequisito para cualquier estrategia de desarrollo. Sin diagnóstico, la formación es disparo al azar.',
    opciones: [
      { emoji: '🌫️', label: 'No lo hacemos formalmente', subtexto: 'Las brechas se conocen por intuición o cuando ya son problema' },
      { emoji: '💬', label: 'Por feedback informal de líderes', subtexto: 'Jefes reportan necesidades sin metodología estructurada' },
      { emoji: '📊', label: 'Con evaluaciones periódicas', subtexto: 'Hay assessments con cierta regularidad' },
      { emoji: '🔄', label: 'Monitoreo continuo y sistemático', subtexto: 'Datos de desempeño, evaluaciones de competencias en IA y señales del mercado' },
    ],
  },
  {
    id: 'T2', dimension: 'T', dimensionNombre: 'Talento Preparado para la IA',
    subdimension: 'Banco de talento y movilidad interna',
    activa: false,
    tipo: 'scale',
    texto: 'Si mañana necesita cubrir un rol crítico en inteligencia artificial o datos, ¿qué tan preparada está internamente?',
    contexto: '**Korn Ferry (2023):** la movilidad interna será la ventaja más subestimada de la próxima década. Desarrollar internamente es hasta 6x más rápido y rentable que contratar afuera.',
    opciones: [
      { emoji: '🔴', label: 'Sin alternativas internas', subtexto: 'Siempre buscamos afuera' },
      { emoji: '🟡', label: 'Potencial sin desarrollar', subtexto: 'Hay talento pero sin planes formales' },
      { emoji: '🔵', label: 'Planes de sucesión activos', subtexto: 'Rutas de carrera definidas para roles clave' },
      { emoji: '⭐', label: 'Ecosistema propio', subtexto: 'Formamos internamente perfiles de IA que el mercado busca' },
    ],
  },
  {
    id: 'T3', dimension: 'T', dimensionNombre: 'Talento Preparado para la IA',
    subdimension: 'Competencias digitales en evaluaciones de desempeño',
    tipo: 'single',
    texto: '¿Qué tan integradas están las competencias en IA en los procesos de evaluación de desempeño?',
    contexto: '**McKinsey (2024):** menos del 20% de organizaciones tiene competencias digitales formalmente en sus evaluaciones. Lo que no se mide, no se desarrolla.',
    opciones: [
      { emoji: '❌', label: 'No están incluidas', subtexto: 'Las evaluaciones no contemplan competencias en IA' },
      { emoji: '📝', label: 'Mencionadas sin peso real', subtexto: 'Aparecen en el formulario pero no impactan decisiones' },
      { emoji: '⚖️', label: 'Con peso significativo', subtexto: 'Criterios claros que afectan el desempeño medido' },
      { emoji: '🏆', label: 'Eje central del desarrollo', subtexto: 'Las competencias en IA guían planes individuales, promociones y compensación' },
    ],
  },
  {
    id: 'T4', dimension: 'T', dimensionNombre: 'Talento Preparado para la IA',
    subdimension: 'Rol estratégico de RRHH / Talento Humano',
    tipo: 'single',
    texto: '¿Qué rol juega su área de Recursos Humanos en la estrategia de adopción de IA de su organización?',
    contexto: '**Deloitte Global Human Capital Trends (2024):** las organizaciones más maduras tienen un área de RRHH que diseña la estrategia de talento digital como palanca del negocio — no solo la administra.',
    opciones: [
      { emoji: '📂', label: 'Rol administrativo', subtexto: 'RRHH gestiona nómina y contratos, no lidera la agenda de IA' },
      { emoji: '🎓', label: 'Ejecutor de formación', subtexto: 'Coordina programas que el negocio solicita' },
      { emoji: '🔧', label: 'Socio estratégico en construcción', subtexto: 'RRHH está en la conversación de IA con influencia creciente' },
      { emoji: '🚀', label: 'Líder de la agenda de talento en IA', subtexto: 'RRHH diseña la estrategia de capacidades alineada al negocio' },
    ],
  },
  {
    id: 'T5', dimension: 'T', dimensionNombre: 'Talento Preparado para la IA',
    subdimension: 'Preparación del equipo para trabajar con IA',
    tipo: 'scale',
    texto: '¿Qué tan preparados están sus colaboradores para trabajar junto a sistemas de inteligencia artificial?',
    contexto: '**World Economic Forum (2025):** el 44% de las habilidades actuales quedarán obsoletas en 5 años. Preparar a los equipos para colaborar con IA es la habilidad más urgente del mercado laboral.',
    opciones: [
      { emoji: '😰', label: 'No están preparados', subtexto: 'La mayoría teme a la IA o no sabe usarla' },
      { emoji: '🌱', label: 'Solo los técnicos', subtexto: 'Solo perfiles de TI tienen capacidad real' },
      { emoji: '📈', label: 'Habilidades crecientes', subtexto: 'Hay programas activos en marcha' },
      { emoji: '🚀', label: 'IA como amplificador', subtexto: 'El equipo usa IA para potenciar productividad' },
    ],
  },

  // ─── F — Formación Continua ───
  {
    id: 'F1', dimension: 'F', dimensionNombre: 'Aprendizaje Continuo en IA',
    subdimension: 'Estructura y frecuencia de la formación',
    tipo: 'single',
    texto: '¿Cómo describe el estado actual del aprendizaje en inteligencia artificial en su organización? Piense en frecuencia, acceso y continuidad.',
    contexto: '**Deloitte (2024):** las organizaciones de alta madurez tienen 5x más probabilidad de contar con aprendizaje continuo estructurado. La formación episódica no construye capacidades reales.',
    opciones: [
      { emoji: '❄️', label: 'Reactiva: solo cuando hay un problema', subtexto: 'Se capacita cuando ya es tarde o hay un requisito legal' },
      { emoji: '📅', label: 'Anual y puntual', subtexto: 'Uno o dos eventos al año sin seguimiento' },
      { emoji: '🗓️', label: 'Programas periódicos por área', subtexto: 'Planes con cierta regularidad y estructura' },
      { emoji: '🔄', label: 'Aprendizaje continuo integrado', subtexto: 'Microlearning, comunidades, mentoring y actualización permanente' },
    ],
  },
  {
    id: 'F2', dimension: 'F', dimensionNombre: 'Aprendizaje Continuo en IA',
    subdimension: 'Medición del impacto de la formación',
    tipo: 'single',
    texto: '¿Cómo mide su organización si los programas de formación en IA generaron cambio real en el desempeño?',
    contexto: '**Modelo Kirkpatrick** (estándar global de evaluación L&D): el 90% de organizaciones solo mide satisfacción (nivel 1). Las que miden impacto en negocio (nivel 4) obtienen hasta 3x más retorno de su inversión en formación.',
    opciones: [
      { emoji: '😊', label: 'Encuesta de satisfacción al final', subtexto: '"¿Le gustó el curso?" — el nivel más básico' },
      { emoji: '📝', label: 'Prueba de conocimiento post-formación', subtexto: 'Se mide si aprendieron, no si lo aplican' },
      { emoji: '📈', label: 'Seguimiento de aplicación en el puesto', subtexto: 'Se monitorea si el comportamiento cambió' },
      { emoji: '💼', label: 'Impacto medido en indicadores de negocio', subtexto: 'La formación se vincula a métricas de productividad' },
    ],
  },
  {
    id: 'F3', dimension: 'F', dimensionNombre: 'Aprendizaje Continuo en IA',
    subdimension: 'Personalización de rutas de aprendizaje',
    tipo: 'scale',
    texto: '¿Qué tan personalizada es la formación en IA según el rol, nivel y brecha individual de cada colaborador?',
    contexto: '**LinkedIn Learning Report (2025):** el 94% de los empleados permanecería más tiempo en una empresa que invierte en su desarrollo personalizado. Un programa para todos desperdicia presupuesto y pierde talento.',
    opciones: [
      { emoji: '📦', label: 'Un programa para todos', subtexto: 'Misma formación sin distinción de rol o nivel' },
      { emoji: '📂', label: 'Segmentado por área', subtexto: 'Algo de diferenciación por departamento' },
      { emoji: '🗺️', label: 'Rutas por rol y nivel', subtexto: 'Cada perfil tiene ruta de desarrollo definida' },
      { emoji: '🎯', label: 'Personalización individual', subtexto: 'Planes ajustados a brechas y metas de cada persona' },
    ],
  },
  {
    id: 'F4', dimension: 'F', dimensionNombre: 'Aprendizaje Continuo en IA',
    subdimension: 'Aprendizaje entre pares',
    tipo: 'single',
    texto: '¿En qué medida el conocimiento sobre IA y nuevas herramientas se comparte horizontalmente entre colaboradores, más allá de programas formales?',
    contexto: '**BCG (2024):** el aprendizaje social entre pares genera hasta el 70% del desarrollo real de habilidades en organizaciones de alto rendimiento. Es el activo más subutilizado en L&D.',
    opciones: [
      { emoji: '🏝️', label: 'El conocimiento no circula', subtexto: 'Cada quien aprende solo; no hay cultura de compartir' },
      { emoji: '💬', label: 'Conversaciones informales', subtexto: 'Se comparte espontáneamente pero sin estructura' },
      { emoji: '🎙️', label: 'Espacios formales de sharing', subtexto: 'Comunidades de práctica, talks internos, mentoring estructurado' },
      { emoji: '🌐', label: 'Organización que aprende junta', subtexto: 'Aprendizaje entre pares es cultura medida y fomentada' },
    ],
  },
];

export const PREGUNTAS: Pregunta[] = PREGUNTAS_ALL.filter(p => p.activa !== false);

// ─── Scoring ───
export function calcularScores(respuestas: Record<string, number>): { dimensiones: Record<string, number>; overall: number; nivel: string } {
  const dims = ['L', 'C', 'D', 'I', 'T', 'F'];
  const dimensiones: Record<string, number> = {};

  for (const dim of dims) {
    const keys = dim === 'T'
      ? ['T1', 'T3', 'T4', 'T5']
      : [1, 2, 3, 4].map(i => `${dim}${i}`);
    const total = keys.reduce((sum, k) => sum + (respuestas[k] ?? 0), 0);
    dimensiones[dim] = Math.round((total / 12) * 100);
  }

  const overall = Math.round(Object.values(dimensiones).reduce((a, b) => a + b, 0) / 6);

  let nivel: string;
  if (overall <= 27) nivel = 'IA Ausente';
  else if (overall <= 51) nivel = 'IA Explorando';
  else if (overall <= 74) nivel = 'IA Adoptando';
  else nivel = 'IA Liderando';

  return { dimensiones, overall, nivel };
}

export function getNivelOrg(score: number): { emoji: string; nivel: string; mensaje: string; color: string } {
  if (score <= 27) return { emoji: '🔴', nivel: 'IA Ausente', mensaje: 'Su organización aún no ha incorporado la IA en sus procesos ni en su cultura', color: 'text-red-400' };
  if (score <= 51) return { emoji: '🟡', nivel: 'IA Explorando', mensaje: 'Hay iniciativas aisladas pero sin estrategia ni preparación del equipo', color: 'text-warning' };
  if (score <= 74) return { emoji: '🔵', nivel: 'IA Adoptando', mensaje: 'Tienen bases sólidas pero las brechas de talento frenan el potencial real', color: 'text-primary' };
  return { emoji: '🟢', nivel: 'IA Liderando', mensaje: 'Su organización está entre las más preparadas del mercado latinoamericano', color: 'text-success' };
}

export function getNivelColor(nivel: string): string {
  switch (nivel) {
    case 'IA Ausente': return 'destructive';
    case 'IA Explorando': return 'warning';
    case 'IA Adoptando': return 'primary';
    case 'IA Liderando': return 'success';
    default: return 'muted';
  }
}

export function getScoreLabel(score: number): { label: string; color: string } {
  if (score < 33) return { label: 'Brecha crítica', color: 'destructive' };
  if (score < 66) return { label: 'En desarrollo', color: 'warning' };
  return { label: 'Fortaleza', color: 'success' };
}
