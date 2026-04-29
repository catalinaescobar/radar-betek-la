import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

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
  const emailPayload = body.emailPayload

  if (!isRecord(contacto) || !isRecord(respuestas) || !isRecord(scores) || !isRecord(emailPayload)) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const nombre = typeof contacto.nombre === 'string' ? contacto.nombre.trim() : ''
  const correo = typeof contacto.correo === 'string' ? contacto.correo.trim().toLowerCase() : ''
  const empresaNombre = typeof contacto.empresa === 'string' ? contacto.empresa.trim() : ''

  if (!nombre || !correo || !empresaNombre || !nivel) {
    return new Response(JSON.stringify({ error: 'Invalid contact or diagnostic data' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  const { data: empresa, error: empresaError } = await supabase
    .from('empresas')
    .insert({ nombre: empresaNombre, plan: 'free' })
    .select('id')
    .single()

  if (empresaError || !empresa) {
    console.error('submit-diagnostico-org empresa insert failed', empresaError)
    return new Response(JSON.stringify({ error: 'No se pudo guardar la empresa' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const { data: diagnostico, error: diagnosticoError } = await supabase
    .from('diagnosticos_org')
    .insert({
      empresa_id: empresa.id,
      respuestas,
      scores,
      nivel,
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
    ...emailPayload,
    idempotencyKey: `diag-org-${diagnostico.id}`,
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