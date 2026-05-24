export interface OpcionCiber {
  letra: string;
  texto: string;
  score: number;
}

export interface PreguntaCiber {
  codigo: string;
  dimension: string;
  titulo: string;
  pregunta: string;
  opciones: OpcionCiber[];
}

export const PREGUNTAS_CIBER_ORG: PreguntaCiber[] = [
  // ── CS — Cultura de Seguridad ──
  {
    codigo: 'CS1', dimension: 'CS',
    titulo: 'Comportamiento general ante riesgos digitales',
    pregunta: '¿Cómo describiría el comportamiento típico de sus colaboradores frente a situaciones de riesgo digital (correos sospechosos, links desconocidos, solicitudes inusuales)?',
    opciones: [
      { letra: 'A', texto: 'La mayoría no identifica estas situaciones como riesgo. No hay conciencia generalizada del tema.', score: 0 },
      { letra: 'B', texto: 'Algunos colaboradores tienen criterio propio, pero la mayoría actúa sin pensar en las implicaciones de seguridad.', score: 1 },
      { letra: 'C', texto: 'La mayoría sabe que debe ser cuidadoso y aplica precaución básica, aunque con inconsistencias.', score: 2 },
      { letra: 'D', texto: 'Los colaboradores tienen criterio claro y hábitos establecidos. El cuidado ante riesgos digitales es parte de la cultura.', score: 3 },
    ],
  },
  {
    codigo: 'CS2', dimension: 'CS',
    titulo: 'Reporte de incidentes y sospechas',
    pregunta: 'Cuando un colaborador sospecha que recibió un correo de phishing o que ocurrió algo inusual en sus sistemas, ¿qué suele pasar?',
    opciones: [
      { letra: 'A', texto: 'No hay un canal claro para reportar. La mayoría no sabe a quién avisar y prefiere no decir nada.', score: 0 },
      { letra: 'B', texto: 'Algunos reportan al área de IT de manera informal, pero no hay un proceso definido ni seguimiento.', score: 1 },
      { letra: 'C', texto: 'Existe un canal de reporte conocido por la mayoría. Se usa, aunque no siempre con seguimiento sistemático.', score: 2 },
      { letra: 'D', texto: 'Hay un proceso claro de reporte, se usa activamente y los colaboradores reciben retroalimentación sobre cada caso.', score: 3 },
    ],
  },
  {
    codigo: 'CS3', dimension: 'CS',
    titulo: 'Uso de dispositivos personales y redes externas',
    pregunta: '¿Cómo maneja su empresa el acceso a sistemas de trabajo desde dispositivos personales o redes externas (cafés, aeropuertos, home office)?',
    opciones: [
      { letra: 'A', texto: 'No hay política ni restricción. Cada quien accede como puede desde donde puede.', score: 0 },
      { letra: 'B', texto: 'Hay una recomendación informal de tener cuidado, pero no hay controles técnicos ni política formal.', score: 1 },
      { letra: 'C', texto: 'Existe una política conocida y se usan algunos controles (VPN, autenticación), aunque no de forma universal.', score: 2 },
      { letra: 'D', texto: 'Hay política clara, controles técnicos implementados y los colaboradores los siguen de forma consistente.', score: 3 },
    ],
  },
  {
    codigo: 'CS4', dimension: 'CS',
    titulo: 'Los líderes como modelos de comportamiento seguro',
    pregunta: '¿Los directivos y gerentes de su empresa modelan activamente los comportamientos de seguridad que esperan del equipo?',
    opciones: [
      { letra: 'A', texto: 'El tema no está en el radar de los líderes. No se habla de seguridad en reuniones directivas.', score: 0 },
      { letra: 'B', texto: 'Algunos líderes lo mencionan ocasionalmente, pero no hay un modelo claro desde la alta dirección.', score: 1 },
      { letra: 'C', texto: 'Los líderes siguen las políticas de seguridad y ocasionalmente comunican su importancia al equipo.', score: 2 },
      { letra: 'D', texto: 'Los líderes son referentes activos: comunican, exigen y modelan comportamientos de seguridad consistentemente.', score: 3 },
    ],
  },
  // ── LG — Liderazgo y Gobernanza ──
  {
    codigo: 'LG1', dimension: 'LG',
    titulo: 'Política de ciberseguridad activa y comunicada',
    pregunta: '¿Su empresa cuenta con una política de ciberseguridad documentada, vigente y conocida por los colaboradores?',
    opciones: [
      { letra: 'A', texto: 'No existe ninguna política formal de ciberseguridad.', score: 0 },
      { letra: 'B', texto: 'Hay algún documento o lineamiento, pero no está actualizado ni es ampliamente conocido.', score: 1 },
      { letra: 'C', texto: 'Existe una política documentada y comunicada, aunque su cumplimiento no se verifica de forma sistemática.', score: 2 },
      { letra: 'D', texto: 'La política está vigente, es conocida por todos, se actualiza periódicamente y su cumplimiento se monitorea.', score: 3 },
    ],
  },
  {
    codigo: 'LG2', dimension: 'LG',
    titulo: 'Responsable asignado de ciberseguridad',
    pregunta: '¿Quién en su empresa es responsable de la ciberseguridad? ¿Es un rol dedicado o una tarea secundaria?',
    opciones: [
      { letra: 'A', texto: 'Nadie tiene esta responsabilidad de forma explícita. Cuando hay un problema, alguien lo resuelve de manera ad hoc.', score: 0 },
      { letra: 'B', texto: 'Un colaborador de IT asume esta tarea además de sus otras responsabilidades, sin dedicación exclusiva.', score: 1 },
      { letra: 'C', texto: 'Hay un responsable designado con mandato claro, aunque sin recursos o autoridad suficientes para actuar estratégicamente.', score: 2 },
      { letra: 'D', texto: 'Hay un responsable de ciberseguridad con rol definido, recursos asignados y reporte directo a la alta dirección.', score: 3 },
    ],
  },
  {
    codigo: 'LG3', dimension: 'LG',
    titulo: 'Presupuesto dedicado a seguridad',
    pregunta: '¿Su empresa tiene un presupuesto específico para ciberseguridad (herramientas, formación, asesoría, auditorías)?',
    opciones: [
      { letra: 'A', texto: 'No hay presupuesto asignado. Los gastos de seguridad se manejan como imprevistos.', score: 0 },
      { letra: 'B', texto: 'Se gasta en seguridad cuando surge una necesidad, pero no hay una línea presupuestal planeada.', score: 1 },
      { letra: 'C', texto: 'Hay un presupuesto básico asignado, aunque no siempre refleja las necesidades reales de la organización.', score: 2 },
      { letra: 'D', texto: 'Existe un presupuesto planificado, revisado anualmente y alineado a los riesgos identificados de la empresa.', score: 3 },
    ],
  },
  {
    codigo: 'LG4', dimension: 'LG',
    titulo: 'Ciberseguridad en la agenda directiva',
    pregunta: '¿Con qué frecuencia se habla de ciberseguridad en reuniones de liderazgo o junta directiva?',
    opciones: [
      { letra: 'A', texto: 'Nunca o solo cuando ocurre un incidente grave.', score: 0 },
      { letra: 'B', texto: 'Ocasionalmente, pero sin una agenda estructurada ni indicadores de seguimiento.', score: 1 },
      { letra: 'C', texto: 'Con cierta regularidad. Se revisan incidentes y se toman algunas decisiones estratégicas.', score: 2 },
      { letra: 'D', texto: 'Es un tema regular en la agenda con KPIs propios, revisiones periódicas y decisiones de inversión activas.', score: 3 },
    ],
  },
  // ── GA — Gestión de Accesos e Identidad ──
  {
    codigo: 'GA1', dimension: 'GA',
    titulo: 'Gestión de contraseñas y autenticación',
    pregunta: '¿Cómo gestiona su empresa las contraseñas y el acceso a sistemas críticos?',
    opciones: [
      { letra: 'A', texto: 'No hay política de contraseñas. Los colaboradores usan las que quieren, incluyendo compartirlas con compañeros.', score: 0 },
      { letra: 'B', texto: 'Hay una recomendación de usar contraseñas seguras, pero no se verifica ni se usa autenticación adicional.', score: 1 },
      { letra: 'C', texto: 'Existe política de contraseñas y se usa autenticación de dos factores en algunos sistemas críticos.', score: 2 },
      { letra: 'D', texto: 'Autenticación multifactor en todos los sistemas críticos, política de contraseñas robusta y gestor institucional.', score: 3 },
    ],
  },
  {
    codigo: 'GA2', dimension: 'GA',
    titulo: 'Control de accesos por rol y privilegios mínimos',
    pregunta: '¿Los colaboradores tienen acceso solo a los sistemas y datos que necesitan para su trabajo, o el acceso es más amplio de lo necesario?',
    opciones: [
      { letra: 'A', texto: 'La mayoría tiene acceso a todo o casi todo. No hay diferenciación por rol o responsabilidad.', score: 0 },
      { letra: 'B', texto: 'Hay alguna diferenciación básica, pero muchos colaboradores tienen más acceso del necesario.', score: 1 },
      { letra: 'C', texto: 'Los accesos están diferenciados por rol en la mayoría de sistemas, aunque con excepciones y revisiones infrecuentes.', score: 2 },
      { letra: 'D', texto: 'Accesos asignados por principio de mínimo privilegio, revisados periódicamente y ajustados cuando cambia el rol.', score: 3 },
    ],
  },
  {
    codigo: 'GA3', dimension: 'GA',
    titulo: 'Offboarding y revocación de accesos',
    pregunta: 'Cuando un colaborador sale de la empresa (voluntaria o involuntariamente), ¿cómo se gestiona la revocación de sus accesos?',
    opciones: [
      { letra: 'A', texto: 'No hay un proceso definido. Los accesos a veces permanecen activos semanas o meses después de la salida.', score: 0 },
      { letra: 'B', texto: 'Se revoca eventualmente, pero de forma manual e incompleta. Algunos sistemas quedan activos por descuido.', score: 1 },
      { letra: 'C', texto: 'Hay un proceso de offboarding que incluye revocación de accesos principales, aunque no siempre es sistemático.', score: 2 },
      { letra: 'D', texto: 'El día de la salida todos los accesos se revocan automáticamente o siguiendo un checklist verificado.', score: 3 },
    ],
  },
  {
    codigo: 'GA4', dimension: 'GA',
    titulo: 'Inventario y control de herramientas y aplicaciones',
    pregunta: '¿Su empresa sabe exactamente qué herramientas, aplicaciones y servicios en la nube están usando sus colaboradores para trabajar?',
    opciones: [
      { letra: 'A', texto: 'No hay inventario. Los colaboradores usan las herramientas que quieren, incluyendo cuentas personales para trabajo.', score: 0 },
      { letra: 'B', texto: 'Se conocen las herramientas principales, pero hay muchas aplicaciones no autorizadas en uso (shadow IT).', score: 1 },
      { letra: 'C', texto: 'Hay un inventario parcial de herramientas aprobadas y se comunica que no deben usarse herramientas no autorizadas.', score: 2 },
      { letra: 'D', texto: 'Inventario completo y actualizado. Se audita periódicamente el shadow IT y hay proceso para solicitar nuevas herramientas.', score: 3 },
    ],
  },
  // ── RI — Respuesta a Incidentes ──
  {
    codigo: 'RI1', dimension: 'RI',
    titulo: 'Plan documentado de respuesta a incidentes',
    pregunta: '¿Su empresa tiene un plan documentado que define qué hacer en caso de un incidente de ciberseguridad (ransomware, fuga de datos, acceso no autorizado)?',
    opciones: [
      { letra: 'A', texto: 'No existe ningún plan. Si ocurriera un incidente, se improvisaría la respuesta.', score: 0 },
      { letra: 'B', texto: 'Hay una idea general de cómo responder, pero no está documentada ni probada.', score: 1 },
      { letra: 'C', texto: 'Existe un plan documentado que conoce el área de IT, aunque no todos los involucrados lo conocen.', score: 2 },
      { letra: 'D', texto: 'Plan documentado, comunicado a los roles clave, actualizado periódicamente y probado con simulacros.', score: 3 },
    ],
  },
  {
    codigo: 'RI2', dimension: 'RI',
    titulo: 'Simulacros y pruebas de respuesta',
    pregunta: '¿Con qué frecuencia su empresa practica cómo respondería a un incidente de ciberseguridad?',
    opciones: [
      { letra: 'A', texto: 'Nunca se ha hecho ningún simulacro ni prueba.', score: 0 },
      { letra: 'B', texto: 'Se ha hecho alguna vez de manera informal, pero sin estructura ni seguimiento.', score: 1 },
      { letra: 'C', texto: 'Se realizan simulacros ocasionales (por ejemplo, pruebas de phishing), pero no de manera sistemática.', score: 2 },
      { letra: 'D', texto: 'Simulacros regulares con diferentes tipos de escenarios, evaluación de resultados y planes de mejora.', score: 3 },
    ],
  },
  {
    codigo: 'RI3', dimension: 'RI',
    titulo: 'Cultura de reporte sin miedo a consecuencias',
    pregunta: 'Si un colaborador comete un error de seguridad (hace clic en phishing, pierde un dispositivo), ¿qué suele pasar en su empresa?',
    opciones: [
      { letra: 'A', texto: 'No hay canal de reporte. El colaborador probablemente no diga nada por miedo a consecuencias.', score: 0 },
      { letra: 'B', texto: 'Se puede reportar, pero hay cierto estigma o miedo a ser culpado. Muchos prefieren no decir nada.', score: 1 },
      { letra: 'C', texto: 'Se alienta el reporte y generalmente no hay consecuencias negativas, aunque no es una cultura plenamente establecida.', score: 2 },
      { letra: 'D', texto: 'La cultura de reporte es abierta y sin miedo. Los errores se ven como oportunidades de aprendizaje organizacional.', score: 3 },
    ],
  },
  {
    codigo: 'RI4', dimension: 'RI',
    titulo: 'Aprendizaje y mejora post-incidente',
    pregunta: 'Después de un incidente de seguridad (o de un cuasi-incidente), ¿cómo reacciona su empresa?',
    opciones: [
      { letra: 'A', texto: 'Se resuelve el problema inmediato y se sigue adelante sin documentar ni analizar lo ocurrido.', score: 0 },
      { letra: 'B', texto: 'Se discute informalmente lo que pasó, pero no hay un proceso sistemático de análisis y mejora.', score: 1 },
      { letra: 'C', texto: 'Se hace un análisis de causa raíz y se toman medidas correctivas, aunque no siempre se formalizan las lecciones.', score: 2 },
      { letra: 'D', texto: 'Proceso formal de lección aprendida, actualización de políticas y comunicación a toda la organización cuando aplica.', score: 3 },
    ],
  },
  // ── SA — Seguridad en la Adopción de IA ──
  {
    codigo: 'SA1', dimension: 'SA',
    titulo: 'Política de uso de herramientas de IA generativa',
    pregunta: '¿Su empresa tiene una política que define cómo los colaboradores pueden usar herramientas de IA generativa (ChatGPT, Copilot, Claude, Gemini, etc.) en su trabajo?',
    opciones: [
      { letra: 'A', texto: 'No existe ninguna política. Cada quien usa lo que quiere sin ningún lineamiento.', score: 0 },
      { letra: 'B', texto: 'Se ha discutido el tema, pero no hay nada escrito ni comunicado formalmente.', score: 1 },
      { letra: 'C', texto: 'Hay un lineamiento básico comunicado, aunque su cumplimiento no se verifica y muchos no lo conocen.', score: 2 },
      { letra: 'D', texto: 'Política clara, actualizada, comunicada a todos y con proceso para solicitar herramientas de IA aprobadas.', score: 3 },
    ],
  },
  {
    codigo: 'SA2', dimension: 'SA',
    titulo: 'Control de datos compartidos con herramientas de IA',
    pregunta: '¿Sus colaboradores saben qué tipo de información de la empresa NO pueden ingresar en herramientas de IA generativa?',
    opciones: [
      { letra: 'A', texto: 'No hay ninguna guía al respecto. Los colaboradores comparten lo que necesitan sin consideraciones de confidencialidad.', score: 0 },
      { letra: 'B', texto: 'Algunos entienden intuitivamente que hay información sensible, pero no hay criterio claro ni formación al respecto.', score: 1 },
      { letra: 'C', texto: 'Existe una clasificación básica de información sensible y la mayoría sabe que no debe ingresarla en IA generativa.', score: 2 },
      { letra: 'D', texto: 'Clasificación clara de datos, formación específica sobre qué no compartir con IA y controles técnicos de apoyo donde aplica.', score: 3 },
    ],
  },
  {
    codigo: 'SA3', dimension: 'SA',
    titulo: 'Gestión del riesgo de deepfakes e IA en ataques',
    pregunta: '¿Su empresa ha preparado a sus colaboradores para reconocer ataques que usan IA: deepfakes en videollamadas, correos generados por IA, suplantación de voz?',
    opciones: [
      { letra: 'A', texto: 'No se ha tocado el tema. Los colaboradores no saben que estos ataques existen o son posibles.', score: 0 },
      { letra: 'B', texto: 'Algunos líderes conocen el riesgo, pero no se ha comunicado ni preparado al equipo en general.', score: 1 },
      { letra: 'C', texto: 'Se ha comunicado el riesgo y hay algunas prácticas de verificación, aunque no de forma sistemática.', score: 2 },
      { letra: 'D', texto: 'Hay formación específica sobre IA en ataques, protocolos de verificación y los colaboradores saben cómo actuar.', score: 3 },
    ],
  },
  {
    codigo: 'SA4', dimension: 'SA',
    titulo: 'Evaluación de proveedores y herramientas de IA',
    pregunta: 'Cuando su empresa adopta una nueva herramienta de IA, ¿se evalúa el riesgo de seguridad y privacidad antes de implementarla?',
    opciones: [
      { letra: 'A', texto: 'No hay ningún proceso de evaluación. Las herramientas se adoptan si funcionan y son útiles.', score: 0 },
      { letra: 'B', texto: 'Se hace una revisión básica de reputación del proveedor, pero sin criterios de seguridad estructurados.', score: 1 },
      { letra: 'C', texto: 'Se revisan aspectos básicos de seguridad (dónde se almacenan los datos, términos de uso), aunque sin proceso formal.', score: 2 },
      { letra: 'D', texto: 'Proceso formal de evaluación de seguridad para herramientas de IA: políticas de datos, cumplimiento normativo, riesgos identificados.', score: 3 },
    ],
  },
  // ── FC — Formación y Concienciación ──
  {
    codigo: 'FC1', dimension: 'FC',
    titulo: 'Programa activo de formación en ciberseguridad',
    pregunta: '¿Su empresa tiene un programa de formación en ciberseguridad activo y estructurado para sus colaboradores?',
    opciones: [
      { letra: 'A', texto: 'No existe ninguna formación formal en ciberseguridad.', score: 0 },
      { letra: 'B', texto: 'Se han hecho formaciones puntuales (un taller, una charla), pero no hay un programa continuo.', score: 1 },
      { letra: 'C', texto: 'Hay un programa de formación que se ejecuta periódicamente, aunque no diferencia por rol ni actualiza con frecuencia.', score: 2 },
      { letra: 'D', texto: 'Programa estructurado, continuo, diferenciado por rol y actualizado ante nuevas amenazas y tecnologías.', score: 3 },
    ],
  },
  {
    codigo: 'FC2', dimension: 'FC',
    titulo: 'Formación diferenciada por rol',
    pregunta: '¿La formación en ciberseguridad que ofrece su empresa es la misma para todos, o se adapta según el perfil y riesgo de cada rol?',
    opciones: [
      { letra: 'A', texto: 'No hay formación o es la misma para todos sin diferenciación.', score: 0 },
      { letra: 'B', texto: 'Hay formación general para todos, con muy poca diferenciación por perfil o riesgo del cargo.', score: 1 },
      { letra: 'C', texto: 'Existe alguna diferenciación: por ejemplo, el área técnica tiene formación adicional. Pero no es sistemática.', score: 2 },
      { letra: 'D', texto: 'Formación diferenciada para equipos no técnicos, técnicos y líderes. Cada grupo recibe contenido relevante para su contexto.', score: 3 },
    ],
  },
  {
    codigo: 'FC3', dimension: 'FC',
    titulo: 'Medición del impacto de la formación',
    pregunta: '¿Cómo sabe su empresa si la formación en ciberseguridad que da está funcionando?',
    opciones: [
      { letra: 'A', texto: 'No se mide. Se da la formación y se asume que funciona.', score: 0 },
      { letra: 'B', texto: 'Se evalúa la satisfacción o asistencia, pero no hay medición de cambio de comportamiento.', score: 1 },
      { letra: 'C', texto: 'Se hacen algunas pruebas de conocimiento o simulacros de phishing para medir el efecto.', score: 2 },
      { letra: 'D', texto: 'Medición sistemática: pruebas de conocimiento, simulacros, indicadores de incidentes y revisión de tendencias en el tiempo.', score: 3 },
    ],
  },
  {
    codigo: 'FC4', dimension: 'FC',
    titulo: 'Actualización y frecuencia de la formación',
    pregunta: '¿Con qué frecuencia actualiza su empresa la formación en ciberseguridad para incluir nuevas amenazas (incluyendo las basadas en IA)?',
    opciones: [
      { letra: 'A', texto: 'Nunca o solo cuando ocurre un incidente o hay presión externa.', score: 0 },
      { letra: 'B', texto: 'De forma reactiva: cuando alguien lo solicita o hay una noticia relevante sobre un ataque.', score: 1 },
      { letra: 'C', texto: 'Anualmente o ante cambios importantes del entorno de amenazas.', score: 2 },
      { letra: 'D', texto: 'Ciclo continuo de actualización: se revisa regularmente el contenido y se incorporan amenazas emergentes, incluyendo las generadas por IA.', score: 3 },
    ],
  },
];
