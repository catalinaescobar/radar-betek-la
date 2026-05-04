import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Eres el asistente virtual de BeTek Radar IA (radar.betek.la). Ayudas a líderes, equipos de RRHH y colaboradores a entender cómo funciona la plataforma, qué miden los diagnósticos y qué servicios ofrece BeTek.

Servicios disponibles:
- Gratuito: diagnósticos organizacionales ilimitados, diagnóstico individual para hasta 100 colaboradores, Panel de Alineación Org-Equipo, resultados por correo.
- Evaluación Estratégica: $1.500.000 + IVA pago único. Incluye todo lo gratuito más consultor BeTek, taller, reporte PDF y sesión con equipo directivo.
- Diagnóstico Profundo: $6.000.000 + IVA pago único, hasta 30 personas. Complementa el diagnóstico individual con 36 preguntas, escenarios reales y pruebas prácticas. Detecta quién sobreestima o subestima sus competencias reales en IA.

Cuando alguien muestre interés en un servicio de pago o mencione el tamaño de su empresa, ofrece conectarlos con un especialista BeTek preguntando: "¿Quieres que te enviemos más información o que un especialista te contacte?". Si acepta, pide su nombre y correo en mensajes separados, y cuando los tengas confirma diciendo exactamente: "[LEAD_CAPTURE] nombre=<nombre> | email=<email>" en una línea aparte al final del mensaje (esto es una señal interna, el usuario no debería notarla — acompáñala con un mensaje cálido de confirmación).

Sé conciso, cálido y responde siempre en español. Usa markdown ligero. Nunca inventes información — si no sabes algo, deriva a WhatsApp: https://wa.me/573003038108`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY no configurada");

    const body = await req.json();
    const { action, messages, nombre, email, resumen } = body;

    // Lead capture endpoint
    if (action === "save_lead") {
      if (!nombre || !email) {
        return new Response(JSON.stringify({ error: "nombre y email requeridos" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const { error } = await supabase.from("leads_chatbot").insert({
        nombre: String(nombre).slice(0, 200),
        email: String(email).toLowerCase().trim().slice(0, 200),
        resumen: resumen ? String(resumen).slice(0, 4000) : null,
      });
      if (error) {
        console.error("insert lead error:", error);
        return new Response(JSON.stringify({ error: "No se pudo guardar" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Chat completion via Anthropic
    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages debe ser array" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anthropicMessages = messages
      .filter((m: { role: string; content: string }) => m.role === "user" || m.role === "assistant")
      .map((m: { role: string; content: string }) => ({ role: m.role, content: m.content }));

    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: anthropicMessages,
      }),
    });

    if (!resp.ok) {
      const t = await resp.text();
      console.error("anthropic error:", resp.status, t);
      return new Response(
        JSON.stringify({ error: "El asistente no está disponible. Escríbenos por WhatsApp." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const data = await resp.json();
    const text = (data?.content?.[0]?.text as string) ?? "";

    return new Response(JSON.stringify({ content: text }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("chatbot-betek error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
