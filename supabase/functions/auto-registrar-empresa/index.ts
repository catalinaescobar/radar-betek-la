import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function deriveNombre(dominio: string): string {
  const base = dominio.split(".")[0] ?? "";
  const words = base.split("-").filter(Boolean);
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => null);
    const dominioRaw = body?.dominio;
    const empresaIdIn: string | null = typeof body?.empresaId === "string" && body.empresaId.trim() ? body.empresaId.trim() : null;
    let diagId: string | null = body?.diagId ?? null;
    const scoresIn = body?.scores ?? null;
    const emailIn: string | null = body?.email ?? null;
    const nombreIn: string | null = body?.nombre ?? null;
    const completadoEnIn: string | null = body?.completadoEn ?? null;
    const origenIn: string | null = typeof body?.origen === "string" && body.origen.trim() ? body.origen.trim() : null;

    if (!empresaIdIn && (!dominioRaw || typeof dominioRaw !== "string" || !dominioRaw.trim())) {
      return jsonResponse({ error: "empresaId o dominio requerido" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    let empresaId: string;
    let empresaNombre: string;
    let isNew = false;

    if (empresaIdIn) {
      // Direct empresaId path: skip domain lookup
      const { data: emp, error: empErr } = await supabase
        .from("empresas")
        .select("id, nombre")
        .eq("id", empresaIdIn)
        .maybeSingle();
      if (empErr || !emp) {
        console.error("select empresa by id error", empErr);
        return jsonResponse({ error: "Empresa no encontrada" }, 404);
      }
      empresaId = emp.id as string;
      empresaNombre = (emp.nombre as string) ?? "";
    } else {
      const dominio = (dominioRaw as string).trim().toLowerCase();
      const nombreDerivado = deriveNombre(dominio);

      const { data: existing, error: selErr } = await supabase
        .from("empresas")
        .select("id, nombre")
        .eq("dominio_email", dominio)
        .maybeSingle();

      if (selErr) {
        console.error("select empresas error", selErr);
        return jsonResponse({ error: "Error consultando empresas" }, 500);
      }

      if (existing) {
        empresaId = existing.id as string;
        empresaNombre = (existing.nombre as string) ?? nombreDerivado;
      } else {
        const { data: upserted, error: upErr } = await supabase
          .from("empresas")
          .upsert(
            { nombre: nombreDerivado, dominio_email: dominio },
            { onConflict: "dominio_email" },
          )
          .select("id, nombre")
          .single();

        if (upErr || !upserted) {
          console.error("upsert empresa error", upErr);
          return jsonResponse({ error: "Error creando empresa" }, 500);
        }

        empresaId = upserted.id as string;
        empresaNombre = (upserted.nombre as string) ?? nombreDerivado;
        isNew = true;
      }
    }

    // Link diagnostic if diagId provided
    if (diagId && typeof diagId === "string" && diagId.trim()) {
      const { error: updErr } = await supabase
        .from("diagnosticos_ind")
        .update({ empresa_id: empresaId, origen: origenIn || 'dominio' })
        .eq("id", diagId.trim())
        .is("empresa_id", null);

      if (updErr) {
        console.error("update diagnosticos_ind error", updErr);
      }
    }

    // Create new diagnostico_ind if scores provided and no diagId
    if (!diagId && scoresIn && typeof scoresIn === "object") {
      const s = scoresIn as Record<string, unknown>;
      const dimVals = ["DEL", "DES", "DIS", "DIL"]
        .map((k) => (typeof s[k] === "number" ? (s[k] as number) : null))
        .filter((v): v is number => v !== null);
      const overall = typeof s.overall === "number"
        ? (s.overall as number)
        : (dimVals.length > 0
          ? Math.round(dimVals.reduce((a, b) => a + b, 0) / dimVals.length)
          : 0);

      const scoresToStore = {
        DEL: s.DEL ?? null,
        DES: s.DES ?? null,
        DIS: s.DIS ?? null,
        DIL: s.DIL ?? null,
        overall,
      };

      const { data: inserted, error: insErr } = await supabase
        .from("diagnosticos_ind")
        .insert({
          empresa_id: empresaId,
          scores: scoresToStore,
          email: emailIn?.trim() || null,
          nombre: nombreIn?.trim() || null,
          completado_en: completadoEnIn ?? new Date().toISOString(),
          origen: origenIn || 'dominio',
        })
        .select("id")
        .single();

      if (insErr) {
        console.error("insert diagnostico_ind error", insErr);
      } else if (inserted) {
        diagId = (inserted as { id: string }).id;
      }
    }

    // Count completed diagnostics
    const { count, error: cntErr } = await supabase
      .from("diagnosticos_ind")
      .select("id", { count: "exact", head: true })
      .eq("empresa_id", empresaId)
      .not("completado_en", "is", null);

    if (cntErr) {
      console.error("count diagnosticos error", cntErr);
    }

    return jsonResponse({
      empresaId,
      empresaNombre,
      totalCompletados: count ?? 0,
      isNew,
      diagId,
    });
  } catch (err) {
    console.error("auto-registrar-empresa error", err);
    return jsonResponse({ error: "Error interno" }, 500);
  }
});
