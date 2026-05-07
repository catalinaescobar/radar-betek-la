import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getNivel(score: number): string {
  if (score <= 39) return "IA Ausente";
  if (score <= 59) return "Explorando IA";
  if (score <= 74) return "Adoptando IA";
  return "Liderando con IA";
}

const DIM_KEYS: Record<string, string> = {
  DEL: "delegacion",
  DES: "descripcion",
  DIS: "discernimiento",
  DIL: "diligencia",
};

function emptyResult(empresaNombre: string) {
  return {
    empresaNombre,
    totalCompletados: 0,
    promedioGlobal: 0,
    promedioPorDimension: {
      delegacion: 0,
      descripcion: 0,
      discernimiento: 0,
      diligencia: 0,
    },
    distribucionNiveles: {
      "IA Ausente": 0,
      "Explorando IA": 0,
      "Adoptando IA": 0,
      "Liderando con IA": 0,
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let empresaId: string | null = null;
    try {
      const body = await req.json();
      empresaId = body?.empresaId ?? null;
    } catch {
      // ignore
    }
    if (!empresaId) {
      const url = new URL(req.url);
      empresaId = url.searchParams.get("empresaId");
    }
    if (!empresaId) {
      return jsonResponse({ error: "empresaId requerido" }, 400);
    }
    console.log("get-equipo-publico empresaId:", empresaId);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    const { data: empresa, error: empErr } = await supabase
      .from("empresas")
      .select("id, nombre")
      .eq("id", empresaId)
      .maybeSingle();

    if (empErr) {
      console.error("empresa lookup error", empErr);
      return jsonResponse({ error: "Error consultando empresa" }, 500);
    }
    if (!empresa) {
      return jsonResponse({ error: "Empresa no encontrada" }, 404);
    }

    const { data: diags, error: diagErr } = await supabase
      .from("diagnosticos_ind")
      .select("scores")
      .eq("empresa_id", empresaId)
      .not("completado_en", "is", null);

    if (diagErr) {
      console.error("diagnosticos lookup error", diagErr);
      return jsonResponse({ error: "Error consultando diagnósticos" }, 500);
    }

    const rows = diags ?? [];
    if (rows.length === 0) {
      return jsonResponse(emptyResult(empresa.nombre as string));
    }

    const dimSums: Record<string, number> = { DEL: 0, DES: 0, DIS: 0, DIL: 0 };
    const dimCounts: Record<string, number> = { DEL: 0, DES: 0, DIS: 0, DIL: 0 };
    let overallSum = 0;
    let overallCount = 0;
    const distribucion: Record<string, number> = {
      "IA Ausente": 0,
      "Explorando IA": 0,
      "Adoptando IA": 0,
      "Liderando con IA": 0,
    };

    for (const row of rows) {
      const s = (row.scores ?? {}) as Record<string, unknown>;
      for (const k of Object.keys(dimSums)) {
        const v = s[k];
        if (typeof v === "number" && !Number.isNaN(v)) {
          dimSums[k] += v;
          dimCounts[k] += 1;
        }
      }
      const overall = s.overall;
      if (typeof overall === "number" && !Number.isNaN(overall)) {
        overallSum += overall;
        overallCount += 1;
        distribucion[getNivel(overall)] += 1;
      }
    }

    const promedioPorDimension: Record<string, number> = {
      delegacion: 0,
      descripcion: 0,
      discernimiento: 0,
      diligencia: 0,
    };
    for (const [k, outKey] of Object.entries(DIM_KEYS)) {
      promedioPorDimension[outKey] = dimCounts[k] > 0
        ? Math.round(dimSums[k] / dimCounts[k])
        : 0;
    }

    const promedioGlobal = overallCount > 0
      ? Math.round(overallSum / overallCount)
      : 0;

    return jsonResponse({
      empresaNombre: empresa.nombre,
      totalCompletados: rows.length,
      promedioGlobal,
      promedioPorDimension,
      distribucionNiveles: distribucion,
    });
  } catch (err) {
    console.error("get-equipo-publico error", err);
    return jsonResponse({ error: "Error interno" }, 500);
  }
});
