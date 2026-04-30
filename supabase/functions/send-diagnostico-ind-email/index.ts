// Public-facing wrapper for sending individual-diagnostic result emails.
// Callable from the browser (anon or authenticated). Forwards to the locked
// send-transactional-email function using EMAIL_FUNCTION_SECRET.
// Template name is enforced server-side.
// Also records a lead in `leads_individuales` for admin follow-up.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const emailSecret = Deno.env.get('EMAIL_FUNCTION_SECRET')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !emailSecret) {
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let body: unknown
  try { body = await req.json() } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  if (!isRecord(body)) {
    return new Response(JSON.stringify({ error: 'Invalid body' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const recipientEmail = typeof body.recipientEmail === 'string' ? body.recipientEmail.trim() : ''
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : ''
  const templateData = isRecord(body.templateData) ? body.templateData : null

  if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    return new Response(JSON.stringify({ error: 'recipientEmail inválido' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  if (!idempotencyKey || !templateData) {
    return new Response(JSON.stringify({ error: 'Faltan campos requeridos' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Record lead (best-effort, non-blocking failure)
  if (serviceRoleKey) {
    try {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      const nombre = typeof templateData.nombre === 'string' ? templateData.nombre.trim() : ''
      const scoreRaw = templateData.scoreGeneral
      const score = typeof scoreRaw === 'number' && Number.isFinite(scoreRaw)
        ? Math.round(scoreRaw)
        : null
      const nivel = typeof templateData.nivel === 'string' ? templateData.nivel : null
      await admin.from('leads_individuales').insert({
        nombre: nombre || 'Sin nombre',
        email: recipientEmail.toLowerCase(),
        score,
        nivel,
      })
    } catch (err) {
      console.warn('No se pudo registrar lead_individual:', err)
    }
  }

  const resp = await fetch(`${supabaseUrl}/functions/v1/send-transactional-email`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${emailSecret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      templateName: 'diagnostico-individual-resultados',
      recipientEmail,
      idempotencyKey,
      templateData,
    }),
  })

  const text = await resp.text()
  return new Response(text, {
    status: resp.status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
