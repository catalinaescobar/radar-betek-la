// Server-side linker for diagnosticos_ind → empresa by email domain.
// Replaces the previous public UPDATE policy. Runs with service_role.
// Public function (no JWT required) — accepts only a diagnostico_id and
// reads the email from the row to determine the empresa to link.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const PERSONAL_DOMAINS = new Set([
  "gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "live.com",
  "icloud.com", "me.com", "aol.com", "protonmail.com", "tutanota.com",
  "yahoo.es", "hotmail.es", "outlook.es", "googlemail.com",
]);

function extractDomain(email: string): string | null {
  const parts = email.toLowerCase().trim().split("@");
  if (parts.length !== 2 || !parts[1]) return null;
  return parts[1];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: Record<string, unknown> | null = null;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const diagnosticoId = typeof body?.diagnostico_id === "string" ? body.diagnostico_id.trim() : "";
  if (!diagnosticoId || !UUID_RE.test(diagnosticoId)) {
    return json({ error: "diagnostico_id inválido" }, 400);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  // Read email server-side — never trust client
  const { data: diag, error: diagErr } = await supabase
    .from("diagnosticos_ind")
    .select("id, email, empresa_id")
    .eq("id", diagnosticoId)
    .maybeSingle();

  if (diagErr) {
    console.error("read diagnostico failed", diagErr);
    return json({ error: "Error consultando diagnóstico" }, 500);
  }
  if (!diag) return json({ error: "Diagnóstico no encontrado" }, 404);
  if (diag.empresa_id) return json({ linked: false, reason: "already_linked" });
  if (!diag.email) return json({ linked: false, reason: "no_email" });

  const dominio = extractDomain(diag.email);
  if (!dominio || PERSONAL_DOMAINS.has(dominio)) {
    return json({ linked: false, reason: "personal_or_invalid_domain" });
  }

  const { data: empresa, error: empErr } = await supabase
    .from("empresas")
    .select("id, nombre")
    .eq("dominio_email", dominio)
    .maybeSingle();

  if (empErr) {
    console.error("read empresa failed", empErr);
    return json({ error: "Error consultando empresa" }, 500);
  }
  if (!empresa) return json({ linked: false, reason: "no_matching_empresa" });

  const { error: updErr } = await supabase
    .from("diagnosticos_ind")
    .update({ empresa_id: empresa.id })
    .eq("id", diagnosticoId)
    .is("empresa_id", null);

  if (updErr) {
    console.error("update diagnostico failed", updErr);
    return json({ error: "No se pudo vincular" }, 500);
  }

  return json({ linked: true, empresaId: empresa.id, empresaNombre: empresa.nombre });
});
