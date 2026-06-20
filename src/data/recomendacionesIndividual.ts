// Recomendaciones concretas por dimensión y nivel
// Nivel se determina por el score de ESA dimensión (no el score general):
// 0-39: novato | 40-59: explorador | 60-74: usuario | 75-89: avanzado | 90-100: referente

export type NivelDimension = 'novato' | 'explorador' | 'usuario' | 'avanzado' | 'referente';

export interface RecomendacionDimension {
  titulo: string;
  pasos: string[];
}

export const RECOMENDACIONES_INDIVIDUAL: Record<string, Record<NivelDimension, RecomendacionDimension>> = {
  delegacion: {
    novato: {
      titulo: 'Empieza a delegar tareas concretas',
      pasos: [
        'Esta semana identifica 3 tareas repetitivas de tu trabajo (redactar correos, resumir documentos, crear agendas) y prueba delegarle cada una a ChatGPT o Claude. No edites el resultado todavía — solo observa qué produce.',
        'Usa esta regla simple para decidir cuándo delegar: si la tarea es repetitiva, no requiere tu juicio personal y te toma más de 10 minutos, dásela a la IA primero.',
        'Anota durante una semana cuánto tiempo te toman 5 tareas específicas. Luego hazlas con IA y compara. Esa diferencia es el costo de no delegar.',
      ],
    },
    explorador: {
      titulo: 'Desarrolla criterio para delegar mejor',
      pasos: [
        'Practica dividir tareas complejas en partes: en lugar de pedirle a la IA que "haga un informe", pídele primero el esquema, luego que desarrolle cada sección por separado y finalmente el resumen ejecutivo. Delegas mejor cuando fracionas.',
        'Crea una lista personal de "tareas que siempre le delego a la IA" y otra de "tareas que nunca le delego". Tener criterio explícito evita la parálisis de decidir cada vez.',
        'Cuando la IA te dé un output, pregúntate: "¿Qué parte de esto sí aporta valor y qué parte necesito modificar con mi criterio?" Ese filtro es la clave de la buena delegación.',
      ],
    },
    usuario: {
      titulo: 'Expande la delegación a trabajo de mayor impacto',
      pasos: [
        'Empieza a delegar tareas de mayor impacto: análisis de información, síntesis de reuniones, borrador de propuestas. No solo tareas rutinarias — la IA puede ser tu copiloto en trabajo estratégico.',
        'Practica el "prompt encadenado": el output de una tarea delegada se convierte en el input de la siguiente. Diseña flujos de 2-3 pasos donde la IA lleva la carga entre etapas.',
        'Define qué outputs de la IA nunca publicarías sin revisar — eso te da consciencia de dónde está tu valor diferencial y dónde la IA puede trabajar con más autonomía.',
      ],
    },
    avanzado: {
      titulo: 'Convierte tu criterio de delegación en un activo',
      pasos: [
        'Documenta tus flujos de delegación más exitosos y compártelos con tu equipo. Tu criterio sobre qué y cómo delegar es un activo organizacional, no solo personal.',
        'Experimenta con agentes y automatizaciones: en lugar de delegar tarea a tarea, diseña flujos donde la IA encadena múltiples pasos sin tu intervención entre cada uno.',
        'Evalúa trimestralmente qué nuevas capacidades de los modelos te permiten delegar tareas que antes no podías. El criterio de delegación debe evolucionar con la tecnología.',
      ],
    },
    referente: {
      titulo: 'Lidera la estrategia de delegación en tu organización',
      pasos: [
        'Lidera en tu organización la definición de qué tareas son delegables a la IA y cuáles requieren siempre juicio humano. Ese marco es una política, no solo una práctica personal.',
        'Mentorea a colegas en cómo construir criterio de delegación — enséñales el proceso de toma de decisión, no solo el resultado.',
        'Explora delegación avanzada: IA como primer filtro en procesos de selección de proveedores, análisis de contratos o generación de escenarios estratégicos.',
      ],
    },
  },

  descripcion: {
    novato: {
      titulo: 'Aprende la estructura básica de un prompt',
      pasos: [
        'Aprende la estructura base: [Rol] + [Tarea] + [Contexto] + [Formato]. Ejemplo: "Eres un asistente de comunicaciones. Escribe un correo de seguimiento a un cliente. El cliente lleva 2 semanas sin responder. Escríbelo en tono profesional, máximo 5 líneas."',
        'Esta semana, toma 3 prompts que ya usas y agrégales el contexto que te falta. Nota cómo cambia la calidad del output solo con ese ajuste.',
        'Cuando la IA no te dé lo que necesitas, no empieces de cero — agrega una instrucción correctiva: "Está bien, pero hazlo más conciso" o "Usa un tono más formal". Eso es iterar, y es la habilidad más útil del prompting.',
      ],
    },
    explorador: {
      titulo: 'Usa el rol y el formato para mejorar tus prompts',
      pasos: [
        'Practica el "prompt de rol": antes de cualquier tarea importante, dile a la IA quién es: "Actúa como un experto en recursos humanos con 10 años de experiencia en empresas medianas de Colombia". Eso cambia la profundidad de la respuesta.',
        'Especifica siempre el formato de salida: "respóndeme en una tabla", "dame 3 opciones con pros y contras", "escribe en bullet points de máximo 15 palabras cada uno". El formato claro ahorra tiempo de edición.',
        'Guarda tus mejores prompts en un documento. No reinventes cada vez — un buen prompt para una tarea recurrente es una inversión que se amortiza rápido.',
      ],
    },
    usuario: {
      titulo: 'Incorpora técnicas avanzadas de prompting',
      pasos: [
        'Aprende a usar prompts de cadena de pensamiento: "Antes de responder, piensa paso a paso" o "Enumera las consideraciones relevantes antes de dar tu recomendación". Mejora la calidad en tareas analíticas complejas.',
        'Experimenta con restricciones explícitas: "No uses jerga técnica", "No incluyas bullet points", "Evita frases genéricas como \'es importante\'". Las restricciones son tan poderosas como las instrucciones positivas.',
        'Prueba el prompting iterativo en proyectos reales: un primer prompt para el esquema, uno para el desarrollo, uno para la revisión crítica. Tres prompts bien diseñados superan siempre a uno solo largo.',
      ],
    },
    avanzado: {
      titulo: 'Diseña prompts reutilizables y enséña a otros',
      pasos: [
        'Diseña prompts reutilizables con variables: "Escribe un correo de [tipo] para [destinatario] sobre [tema] en tono [tono]". Esos templates son los que más ahorran tiempo a largo plazo.',
        'Experimenta con meta-prompting: pídele a la IA que mejore tu propio prompt. "¿Cómo reformularías este prompt para obtener un mejor resultado?" — el output te enseña mientras trabajas.',
        'Aprende sobre system prompts y su uso en herramientas como GPTs personalizados o Claude Projects para configurar contexto persistente sin repetirlo en cada conversación.',
      ],
    },
    referente: {
      titulo: 'Construye una librería de prompts institucional',
      pasos: [
        'Construye una librería de prompts para tu equipo: prompts estandarizados para las tareas más comunes del área, con ejemplos de buenos y malos outputs.',
        'Enseña prompting con casos reales de tu trabajo — no "cómo funciona el prompting" en abstracto, sino "así resolví este problema específico con este prompt".',
        'Evalúa el impacto de los modelos multimodales en tu flujo de trabajo — prompts con imágenes, voz y documentos abren capacidades que la mayoría todavía no usa.',
      ],
    },
  },

  discernimiento: {
    novato: {
      titulo: 'Aprende a verificar lo que te da la IA',
      pasos: [
        'Adopta esta regla desde hoy: nunca copies y pegues un dato factual de la IA sin verificarlo en una fuente externa. Estadísticas, fechas, nombres propios, citas — todo se verifica.',
        'Cuando la IA te dé una respuesta, hazte esta pregunta: "¿Esta información suena demasiado perfecta o completa?" Si sí, probablemente hay alucinaciones. Los modelos prefieren sonar seguros a admitir que no saben.',
        'Prueba hacer la misma pregunta a dos modelos distintos (ChatGPT y Claude, por ejemplo) y compara las respuestas. Las diferencias te muestran dónde hay incertidumbre real.',
      ],
    },
    explorador: {
      titulo: 'Desarrolla criterio para detectar errores y sesgos',
      pasos: [
        'Aprende a pedirle a la IA que evalúe su propio output: "¿Qué partes de esta respuesta son menos seguras o podrían estar equivocadas?" Los modelos buenos reconocen sus límites cuando se les pregunta.',
        'Para tareas de análisis, pide siempre las fuentes o el razonamiento: "¿En qué basas esta afirmación?" Si no puede sustentarlo, es una señal de alerta.',
        'Detecta el sesgo de confirmación: si usas IA para investigar un tema donde ya tienes una posición, pídele explícitamente "Dame los argumentos en contra de esta postura". La IA tiende a confirmar lo que el prompt insinúa.',
      ],
    },
    usuario: {
      titulo: 'Implementa un proceso de revisión sistemático',
      pasos: [
        'Practica la revisión estructurada: cuando recibas un output importante, pásalo por tres filtros — ¿los hechos son verificables?, ¿la lógica es coherente?, ¿el tono y formato son los correctos para el contexto?',
        'Aprende sobre los sesgos más comunes de los modelos: sesgo de recencia, sesgo cultural anglocéntrico, tendencia a sobre-generalizar. Conocerlos te hace mejor evaluador.',
        'En decisiones importantes, usa la IA como generador de opciones, no como tomador de decisiones. "Dame 5 enfoques posibles para este problema" — tú eliges y justificas, la IA expande.',
      ],
    },
    avanzado: {
      titulo: 'Aplica técnicas avanzadas de revisión',
      pasos: [
        'Implementa revisión de dos pasos para outputs de alto impacto: primero tu revisión, luego pedirle a la IA que critique su propio trabajo. La autocrítica del modelo detecta cosas que tú podrías pasar por alto.',
        'Experimenta con red-teaming de tus propios prompts: pídele a la IA que encuentre fallas, supuestos no declarados o contradicciones en el output que generó. Es una técnica de revisión avanzada.',
        'Desarrolla criterio sobre cuándo NO usar IA: decisiones con alto impacto humano, contextos donde el error tiene consecuencias irreversibles, o temas donde la actualización de datos es crítica.',
      ],
    },
    referente: {
      titulo: 'Diseña protocolos de revisión para tu equipo',
      pasos: [
        'Diseña un protocolo de revisión de outputs de IA para tu equipo — qué se verifica, quién lo verifica, y cómo se documenta. El discernimiento individual no escala sin un proceso.',
        'Lidera conversaciones sobre los límites éticos y técnicos de la IA en tu contexto: qué decisiones nunca deberían delegarse a un modelo y por qué.',
        'Explora técnicas de evaluación avanzada: pruebas de consistencia (misma pregunta reformulada), verificación cruzada con múltiples modelos, y herramientas de fact-checking especializadas.',
      ],
    },
  },

  diligencia: {
    novato: {
      titulo: 'Establece tus reglas básicas de uso responsable',
      pasos: [
        'Revisa hoy qué información has compartido con herramientas de IA como ChatGPT o Gemini. Si incluía datos de clientes, contratos o información financiera, establece desde ya una regla personal: nunca más.',
        'Aprende la diferencia entre modelos que entrenan con tus datos y los que no. ChatGPT gratuito puede usar tus conversaciones para entrenamiento — la versión de pago permite desactivarlo. Claude no entrena con tus conversaciones por defecto. Saber esto cambia cómo usas cada herramienta.',
        'Cuando uses IA en tu trabajo, sé transparente con tu equipo o cliente: "Este borrador lo generé con IA y lo revisé" no es debilidad — es profesionalismo.',
      ],
    },
    explorador: {
      titulo: 'Crea tu política personal de uso de IA',
      pasos: [
        'Crea tu política personal en 3 reglas simples: qué información nunca compartes, qué tareas siempre revisas antes de entregar, y en qué contextos declaras el uso de IA. Tener las reglas escritas elimina la duda en el momento.',
        'Antes de usar una nueva herramienta de IA, invierte 10 minutos en leer su política de privacidad — específicamente la sección sobre uso de datos. No para entender todo, sino para identificar las señales de alerta más obvias.',
        'Practica la atribución responsable: cuando entregues trabajo hecho con IA, guarda el historial del proceso (el prompt, el output inicial, tus ediciones). Eso es tu evidencia de que el juicio final fue tuyo.',
      ],
    },
    usuario: {
      titulo: 'Implementa buenas prácticas de privacidad y transparencia',
      pasos: [
        'Implementa el principio de mínima exposición: comparte con la IA solo la información estrictamente necesaria para la tarea. Si necesitas analizar un contrato, anonimiza los nombres antes de pegarlo.',
        'Revisa las configuraciones de privacidad de todas las herramientas de IA que usas regularmente. La mayoría tiene opciones para desactivar el uso de tus datos en entrenamiento — actívalas.',
        'Desarrolla un criterio claro sobre transparencia con tus stakeholders. ¿Cuándo declaras el uso de IA? ¿Cuándo es irrelevante? Tener ese criterio explícito evita situaciones incómodas.',
      ],
    },
    avanzado: {
      titulo: 'Lidera la política de uso responsable en tu equipo',
      pasos: [
        'Propón en tu equipo o área una política básica de uso de IA que cubra: datos que no se comparten, herramientas aprobadas vs. no aprobadas, y protocolo de revisión antes de publicar. Una página es suficiente para empezar.',
        'Evalúa el riesgo de las herramientas de IA que usa tu equipo: ¿procesan datos de clientes? ¿Están alojadas en servidores con certificaciones adecuadas? ¿Los contratos empresariales incluyen cláusulas de privacidad?',
        'Aprende sobre las regulaciones emergentes de IA en tu país y sector. Anticiparte a los cambios regulatorios es una ventaja competitiva para tu organización.',
      ],
    },
    referente: {
      titulo: 'Diseña el marco de gobernanza de IA de tu organización',
      pasos: [
        'Diseña el marco de gobernanza de IA de tu organización: qué herramientas están aprobadas, qué datos pueden procesarse con cada una, quién aprueba nuevas herramientas y cómo se audita el uso.',
        'Conviértete en el referente interno de ética en IA: cuando tu equipo tenga dudas sobre si es "correcto" usar IA para algo, deberían poder consultarte. Construye ese rol con ejemplos y conversaciones abiertas.',
        'Participa en comunidades o iniciativas de IA responsable (NIST AI RMF, IEEE Ethics, iniciativas locales). El campo evoluciona rápido y los referentes aprenden de otros referentes.',
      ],
    },
  },
};

export function getNivelDimension(score: number): NivelDimension {
  if (score >= 90) return 'referente';
  if (score >= 75) return 'avanzado';
  if (score >= 60) return 'usuario';
  if (score >= 40) return 'explorador';
  return 'novato';
}

export function getDimensionKey(nombreDimension: string): string {
  const lower = nombreDimension.toLowerCase().trim();
  if (lower.includes('delegac')) return 'delegacion';
  if (lower.includes('descrip')) return 'descripcion';
  if (lower.includes('discern')) return 'discernimiento';
  if (lower.includes('diligen')) return 'diligencia';
  return lower;
}
