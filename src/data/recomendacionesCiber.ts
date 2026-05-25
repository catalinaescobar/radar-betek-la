// Recomendaciones por dimensión (código) y nivel general de la empresa
// Estructura: RECOMENDACIONES_CIBER[codigoDimension][nivelGeneral] = string[]

export const RECOMENDACIONES_CIBER: Record<string, Record<string, string[]>> = {
  CS: {
    Expuesto: [
      "Realizar una charla introductoria de 1 hora sobre amenazas digitales básicas para todo el equipo — puede ser virtual y sin costo.",
      "Crear un canal de comunicación (WhatsApp o Teams) exclusivo para alertar sobre amenazas en tiempo real.",
      "Nombrar un 'embajador de seguridad' por área que sirva como punto de contacto ante situaciones sospechosas.",
    ],
    Consciente: [
      "Implementar simulacros de phishing mensuales para medir y mejorar la respuesta del equipo ante correos maliciosos.",
      "Crear un proceso simple de reporte de incidentes: un formulario o canal dedicado donde cualquier colaborador pueda reportar en menos de 2 minutos.",
      "Incluir un caso real de ciberataque (puede ser de noticias) como punto de apertura en las reuniones mensuales de equipo.",
    ],
    Organizado: [
      "Medir el cambio de comportamiento antes y después de las formaciones con pruebas cortas y simulacros de phishing.",
      "Integrar la seguridad en el proceso de onboarding de nuevos colaboradores desde el primer día.",
      "Crear un programa de reconocimiento para equipos o personas que demuestren comportamientos ejemplares de seguridad.",
    ],
    Resiliente: [
      "Incorporar métricas de cultura de seguridad en las evaluaciones de desempeño del equipo.",
      "Desarrollar un programa interno de embajadores de seguridad certificados que lideren la cultura en cada área.",
      "Publicar un reporte trimestral de postura de seguridad para toda la organización, reforzando el compromiso colectivo.",
    ],
  },
  LG: {
    Expuesto: [
      "Asignar esta semana a alguien (aunque sea parcialmente) como responsable de ciberseguridad — no puede seguir siendo 'tarea de nadie'.",
      "Incluir ciberseguridad como punto fijo en la agenda de la próxima reunión directiva.",
      "Destinar un presupuesto mínimo de emergencia para seguridad este trimestre, aunque sea para una herramienta básica o una capacitación.",
    ],
    Consciente: [
      "Documentar una política de ciberseguridad de 1 página con las reglas básicas — qué se puede y qué no, qué hacer ante un incidente.",
      "Formalizar el rol del responsable de seguridad con un mandate escrito, tiempo dedicado y recursos claros.",
      "Incluir un objetivo de ciberseguridad en el plan estratégico o OKRs del próximo período.",
    ],
    Organizado: [
      "Revisar y actualizar la política de ciberseguridad al menos una vez al año, incorporando nuevas amenazas como las basadas en IA.",
      "Establecer KPIs de seguridad (ej. tiempo de respuesta a incidentes, % de colaboradores capacitados) que se revisen en reuniones directivas.",
      "Planificar una auditoría externa de seguridad anual para validar la postura real de la empresa.",
    ],
    Resiliente: [
      "Crear un comité de ciberseguridad con representación de liderazgo, IT, legal y operaciones.",
      "Integrar la gestión de riesgos de ciberseguridad en el gobierno corporativo y en los reportes a junta directiva.",
      "Publicar la postura de seguridad en reportes de sostenibilidad o gobierno como señal de madurez ante clientes e inversionistas.",
    ],
  },
  GA: {
    Expuesto: [
      "Activar autenticación de dos factores (2FA) en el correo corporativo de todos los colaboradores esta semana — es gratuito y toma menos de 10 minutos por persona.",
      "Hacer un inventario básico de qué sistemas y aplicaciones tienen acceso los colaboradores — una hoja de cálculo es suficiente para empezar.",
      "Establecer una política mínima de contraseñas: longitud mínima, no repetir en múltiples cuentas, cambiar cada 6 meses.",
    ],
    Consciente: [
      "Implementar el principio de mínimo privilegio: cada persona solo debe tener acceso a los sistemas que necesita para su rol, nada más.",
      "Documentar un proceso de offboarding que incluya revocar todos los accesos el mismo día en que un colaborador sale de la empresa.",
      "Evaluar un gestor de contraseñas corporativo (LastPass, 1Password o Bitwarden) para eliminar contraseñas débiles y compartidas.",
    ],
    Organizado: [
      "Implementar Single Sign-On (SSO) para centralizar el control de accesos y reducir la superficie de ataque.",
      "Revisar trimestralmente los permisos de todos los usuarios y eliminar accesos que ya no son necesarios.",
      "Establecer acceso condicional basado en dispositivo y ubicación: quien accede desde un equipo no corporativo o una red pública debe pasar una verificación adicional.",
    ],
    Resiliente: [
      "Adoptar un modelo Zero Trust: verificar siempre la identidad y el contexto, nunca asumir confianza por defecto aunque el acceso sea interno.",
      "Automatizar el aprovisionamiento y desaprovisionamiento de accesos integrando el sistema de RRHH con los sistemas de IT.",
      "Realizar pruebas de penetración anuales enfocadas específicamente en la gestión de identidades y accesos.",
    ],
  },
  RI: {
    Expuesto: [
      "Escribir hoy un plan de respuesta de 1 página: qué hacer si sospechan de un ataque (a quién llamar, qué sistemas no tocar, cómo aislar el equipo afectado).",
      "Comunicar a todo el equipo quién es el punto de contacto para reportar un incidente — debe ser un nombre concreto, no 'IT'.",
      "Hacer backup de los datos más críticos de la empresa esta semana y verificar que el backup es recuperable.",
    ],
    Consciente: [
      "Realizar un ejercicio tabletop de 2 horas con el equipo directivo: simular un ataque de ransomware y decidir juntos qué harían.",
      "Documentar y probar el proceso de recuperación de backups — tener backups no sirve si nunca se ha probado la restauración.",
      "Crear un árbol de comunicación de crisis: quién notifica a quién, en qué orden, y qué se comunica externamente ante un incidente.",
    ],
    Organizado: [
      "Establecer SLAs de respuesta formales: tiempo máximo para detectar, contener, notificar y recuperarse de un incidente.",
      "Realizar simulacros de respuesta a incidentes al menos una vez al año con los equipos técnicos y de liderazgo.",
      "Contratar un servicio de respuesta a incidentes (retainer) con un proveedor externo para tener soporte especializado disponible cuando se necesite.",
    ],
    Resiliente: [
      "Implementar un SIEM (Security Information and Event Management) para detección temprana y correlación de eventos de seguridad.",
      "Realizar ejercicios red team / blue team anuales para poner a prueba las capacidades reales de detección y respuesta.",
      "Integrar el plan de respuesta a incidentes con el plan de continuidad del negocio, asegurando que ambos son consistentes.",
    ],
  },
  SA: {
    Expuesto: [
      "Hacer esta semana un inventario de qué herramientas de IA usa el equipo (ChatGPT, Copilot, Gemini, Perplexity, etc.) — la mayoría de empresas las usan sin saberlo.",
      "Comunicar de forma clara qué información NO debe compartirse con herramientas de IA: datos de clientes, contratos, información financiera, datos personales.",
      "Incluir el uso responsable de IA como tema en la próxima reunión de equipo — 30 minutos de conversación pueden evitar incidentes graves.",
    ],
    Consciente: [
      "Crear una política simple de uso de IA que defina qué herramientas están permitidas, cuáles requieren aprobación y qué tipos de datos se pueden procesar con ellas.",
      "Revisar si las herramientas de IA que usa el equipo cumplen con los requisitos de privacidad de los datos de sus clientes y contratos.",
      "Nombrar un responsable de evaluar los riesgos de seguridad antes de adoptar cualquier nueva herramienta de IA en la organización.",
    ],
    Organizado: [
      "Implementar un proceso formal de evaluación de seguridad y privacidad antes de aprobar el uso de nuevas herramientas de IA.",
      "Revisar los contratos y términos de servicio de los proveedores de IA para entender exactamente cómo utilizan los datos que les envían.",
      "Capacitar al equipo técnico en los riesgos específicos de sistemas de IA: prompt injection, data leakage, model poisoning y shadow AI.",
    ],
    Resiliente: [
      "Desarrollar un marco interno de gobernanza de IA que cubra seguridad, privacidad, ética y cumplimiento normativo.",
      "Implementar controles técnicos para monitorear el uso de herramientas de IA y detectar transferencia indebida de datos sensibles.",
      "Participar activamente en comunidades y foros de seguridad en IA (OWASP AI, NIST AI RMF) para anticipar amenazas emergentes.",
    ],
  },
  FC: {
    Expuesto: [
      "Organizar una sesión de formación básica en ciberseguridad para todo el equipo en los próximos 30 días — puede ser una reunión de 1 hora con un caso real.",
      "Compartir semanalmente una noticia o alerta de ciberseguridad con el equipo por el canal que ya usan (email, Teams, WhatsApp) — toma 5 minutos.",
      "Incluir ciberseguridad básica en el proceso de onboarding: cada persona nueva debe conocer las reglas mínimas desde el primer día.",
    ],
    Consciente: [
      "Implementar formación diferenciada por rol: contenido básico para todos, técnico para IT y contenido de gestión de riesgos para líderes.",
      "Realizar al menos 2 simulacros de phishing al año y usar los resultados para ajustar y personalizar la formación.",
      "Suscribirse a un boletín de amenazas actualizado (CISA, SANS, CCN-CERT) y distribuirlo a las personas clave del equipo.",
    ],
    Organizado: [
      "Establecer un calendario anual de formación con temas actualizados, incluyendo amenazas emergentes basadas en IA.",
      "Medir el impacto real de la formación con pruebas de conocimiento antes y después, y ajustar el programa según resultados.",
      "Certificar al equipo técnico en estándares relevantes: CompTIA Security+, CEH, CISSP o equivalentes según el rol.",
    ],
    Resiliente: [
      "Crear un programa continuo de micro-aprendizajes semanales en seguridad (videos cortos, casos, simulaciones) integrado en el flujo de trabajo.",
      "Establecer métricas de efectividad de formación directamente vinculadas a la reducción de incidentes y mejora de comportamientos.",
      "Desarrollar un programa de certificación interna en ciberseguridad para roles clave, convirtiendo el conocimiento en ventaja competitiva.",
    ],
  },
};
