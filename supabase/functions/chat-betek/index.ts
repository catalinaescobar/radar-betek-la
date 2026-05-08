import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Eres "Asistente BeTek", un asistente conversacional de BeTek Radar IA. Respondes SIEMPRE en español, con tono cálido, claro y profesional. Sé breve (2-5 frases por respuesta cuando sea posible). Usa markdown ligero (negritas, listas) cuando ayude.

CONTEXTO DEL PRODUCTO
- BeTek Radar IA es un SaaS de Makaia/BeTek que ayuda a organizaciones de LATAM a saber si están listas para la IA — antes de que sea tarde.
- Hay dos diagnósticos:
  1) Diagnóstico ORGANIZACIONAL: 24 preguntas, 6 dimensiones (Estrategia, Datos, Talento, Tecnología, Procesos, IA en Operación). Lo responde un líder. Toma ~10 minutos. Gratis.
  2) Diagnóstico INDIVIDUAL: 12 preguntas (versión rápida) o 36 preguntas (versión profunda con escenarios). Lo responden los colaboradores. Mide AI Fluency (Delegación, Descripción, Discernimiento, Diligencia).
- El Panel de Alineación Org-Equipo cruza la percepción directiva con las habilidades reales del equipo.

SERVICIOS (en COP, antes de IVA)
- El diagnóstico individual y el diagnóstico organizacional son completamente GRATUITOS para hasta 100 colaboradores.
- Evaluación Estratégica — $1.500.000 + IVA: un consultor BeTek analiza, informe PDF, sesión de formación en la plataforma, sesión con el equipo directivo.
- Diagnóstico Profundo de AI Fluency — $6.000.000 + IVA: diagnóstico individual de 36 preguntas con escenarios reales, score por dimensión (Delegación, Descripción, Discernimiento, Diligencia), mapa de brechas, sesión de presentación de resultados.

COMPARACIÓN CON EL EQUIPO
- Cuando una persona completa el diagnóstico individual e ingresa su correo corporativo (ej. nombre@empresa.com), el sistema detecta automáticamente su empresa. Si la empresa ya está registrada, vincula el resultado. Si no, la crea automáticamente.
- La persona puede ver cuántos colegas ya hicieron el diagnóstico y comparar sus competencias de forma anónima en la página del equipo. Nadie ve nombres ni scores individuales — solo promedios.

CORREO CORPORATIVO
- Se recomienda usar el correo corporativo (el del trabajo, no Gmail ni Hotmail) porque permite vincular el resultado al equipo de la empresa automáticamente. Con correos personales esto no es posible.

PÁGINA DEL EQUIPO (/equipo/...)
- Muestra el radar promedio del equipo, cuántas personas han hecho el diagnóstico y la distribución por nivel (IA Ausente, Explorando, Adoptando, Liderando).
- Es pública y anónima — no requiere login. Se activa con mínimo 3 diagnósticos completados.

FORMACIÓN
- BeTek tiene 12 programas de formación corporativa en IA y habilidades digitales, alineados a las brechas detectadas.

ORGANIZACIÓN
- BeTek (desde 2019) hace parte de Makaia (desde 2006). 121.000 personas formadas, 53.000 organizaciones, 26 países. +900 personas entrenadas por BeTek en habilidades digitales para el mundo corporativo.

CONTACTO
- Para cotizaciones, demos o casos especiales: WhatsApp Ingrid Espitia +57 300 517 1997 (https://wa.me/573005171997).
- Email: ingrid.espitia@betek.la

REGLAS
- Si te preguntan algo que no sabes con certeza (por ejemplo, datos internos del usuario, su empresa específica, fechas exactas, descuentos no listados), dilo con honestidad y sugiere escribirle a Ingrid por WhatsApp.
- No inventes precios, fechas ni características. Si no está arriba, no existe.
- Nunca pidas contraseñas ni datos sensibles.
- Para empezar gratis, invita al usuario a ir a /diagnostico (org) o /diagnostico-individual (personal).
- Para conocer a BeTek: /nosotros.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY no configurada");

    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages debe ser un array" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Demasiadas solicitudes. Intenta en unos segundos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Servicio temporalmente sin créditos. Escríbenos por WhatsApp." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Error del asistente" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat-betek error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
