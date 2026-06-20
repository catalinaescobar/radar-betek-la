import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const PERSONAL_DOMAINS = new Set([
  'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'live.com',
  'icloud.com', 'me.com', 'aol.com', 'protonmail.com', 'tutanota.com',
  'yahoo.es', 'hotmail.es', 'outlook.es', 'googlemail.com',
])

function normalizeNombre(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ')
}

function extractDominio(email: string): string | null {
  const parts = email.toLowerCase().trim().split('@')
  if (parts.length !== 2) return null
  return parts[1]
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !supabaseServiceKey) {
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON in request body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  if (!isRecord(body)) {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const contacto = body.contacto
  const respuestas = body.respuestas
  const scores = body.scores
  const nivel = typeof body.nivel === 'string' ? body.nivel.trim() : ''
  // SECURITY: only accept templateData (presentation values). templateName and
  // recipientEmail are forced server-side from validated contacto.correo.
  const templateData = isRecord(body.templateData) ? body.templateData : null

  if (!isRecord(contacto) || !isRecord(respuestas) || !isRecord(scores) || !templateData) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const correo = typeof contacto.correo === 'string' ? contacto.correo.trim().toLowerCase() : ''
  if (!correo || !nivel) {
    return new Response(JSON.stringify({ error: 'Invalid contact or diagnostic data' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const dominioFromEmail = extractDominio(correo) ?? ''
  const nombreRaw = typeof contacto.nombre === 'string' ? contacto.nombre.trim() : ''
  const empresaRaw = typeof contacto.empresa === 'string' ? contacto.empresa.trim() : ''
  // Fallbacks when the gate only captured email + num_empleados.
  const nombre = nombreRaw || (correo.split('@')[0] || 'Anónimo')
  const empresaNombre = empresaRaw || dominioFromEmail || 'Sin especificar'

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  // ─── Empresa deduplication ───
  // Try to find existing empresa by:
  //  1. Corporate email domain (if email is from a company domain)
  //  2. Normalized name (case + whitespace insensitive)
  let empresaId: string | null = null
  const dominio = extractDominio(correo)
  const isCorporateDomain = dominio && !PERSONAL_DOMAINS.has(dominio)

  if (isCorporateDomain) {
    const { data: byDomain } = await supabase
      .from('empresas')
      .select('id')
      .eq('dominio_email', dominio)
      .limit(1)
      .maybeSingle()
    if (byDomain?.id) empresaId = byDomain.id
  }

  if (!empresaId) {
    const normalized = normalizeNombre(empresaNombre)
    // Fetch candidates with case-insensitive match, then compare normalized
    const { data: byNameCandidates } = await supabase
      .from('empresas')
      .select('id, nombre')
      .ilike('nombre', empresaNombre)
    const match = (byNameCandidates ?? []).find(e => normalizeNombre(e.nombre) === normalized)
    if (match) empresaId = match.id
  }

  if (!empresaId) {
    const insertPayload: Record<string, unknown> = { nombre: empresaNombre, plan: 'free' }
    if (isCorporateDomain) insertPayload.dominio_email = dominio
    const { data: empresa, error: empresaError } = await supabase
      .from('empresas')
      .insert(insertPayload)
      .select('id')
      .single()

    if (empresaError || !empresa) {
      console.error('submit-diagnostico-org empresa insert failed', empresaError)
      return new Response(JSON.stringify({ error: 'No se pudo guardar la empresa' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    empresaId = empresa.id
  }

  const { data: diagnostico, error: diagnosticoError } = await supabase
    .from('diagnosticos_org')
    .insert({
      empresa_id: empresaId,
      respuestas,
      scores,
      nivel,
      creado_por: null,
      email_respondiente: correo,
      nombre_respondiente: nombre,
      nombre_empresa: empresaNombre,
    })
    .select('id')
    .single()

  if (diagnosticoError || !diagnostico) {
    console.error('submit-diagnostico-org diagnostico insert failed', diagnosticoError)
    return new Response(JSON.stringify({ error: 'No se pudo guardar el diagnóstico' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const payload = {
    templateName: 'diagnostico-org-resultados',
    recipientEmail: correo,
    idempotencyKey: `diag-org-${diagnostico.id}`,
    templateData,
  }

  const emailSecret = Deno.env.get('EMAIL_FUNCTION_SECRET')
  if (!emailSecret) {
    console.error('submit-diagnostico-org: EMAIL_FUNCTION_SECRET missing')
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const emailResp = await fetch(`${supabaseUrl}/functions/v1/send-transactional-email`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${emailSecret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!emailResp.ok) {
    const errText = await emailResp.text().catch(() => '')
    console.error('submit-diagnostico-org email send failed', emailResp.status, errText)
    return new Response(JSON.stringify({ error: 'Se guardó el diagnóstico pero falló el envío del correo' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ success: true, diagnosticoId: diagnostico.id }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
