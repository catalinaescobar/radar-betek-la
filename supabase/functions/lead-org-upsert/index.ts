// Public endpoint to insert/update a `leads_org` row from the browser.
// Uses service_role so it bypasses RLS (which blocks all client INSERTs).
// - POST { email, tipo, nombre?, nombre_empresa?, cargo? } → INSERT, returns { id }
// - POST { id, score?, nivel?, ... }                       → UPDATE existing row, returns { id }

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Server misconfigured' }), {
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

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const id = typeof body.id === 'string' && body.id.length > 0 ? body.id : null
  const emailRaw = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : null
  const nombreEmpresa = typeof body.nombre_empresa === 'string' ? body.nombre_empresa.trim() : null
  const cargo = typeof body.cargo === 'string' ? body.cargo.trim() : null
  const tipoRaw = typeof body.tipo === 'string' ? body.tipo.trim().toLowerCase() : ''
  const tipo = tipoRaw === 'ia' || tipoRaw === 'ciber' ? tipoRaw : null
  const nivel = typeof body.nivel === 'string' ? body.nivel : null
  const score = typeof body.score === 'number' && Number.isFinite(body.score)
    ? Math.round(body.score)
    : null
  const numEmpleados = typeof body.num_empleados === 'number' && Number.isFinite(body.num_empleados)
    ? Math.max(0, Math.round(body.num_empleados))
    : null

  try {
    if (id) {
      const patch: Record<string, unknown> = {}
      if (nombre) patch.nombre = nombre
      if (nombreEmpresa) patch.nombre_empresa = nombreEmpresa
      if (cargo) patch.cargo = cargo
      if (nivel) patch.nivel = nivel
      if (score !== null) patch.score = score
      if (numEmpleados !== null) patch.num_empleados = numEmpleados
      if (emailRaw && EMAIL_RE.test(emailRaw)) patch.email = emailRaw
      if (Object.keys(patch).length === 0) {
        return new Response(JSON.stringify({ id }), {
          status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      const { error } = await admin.from('leads_org').update(patch).eq('id', id)
      if (error) throw error
      return new Response(JSON.stringify({ id }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // INSERT branch
    if (!emailRaw || !EMAIL_RE.test(emailRaw)) {
      return new Response(JSON.stringify({ error: 'Email inválido' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    if (!tipo) {
      return new Response(JSON.stringify({ error: 'Tipo inválido (ia|ciber)' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const { data, error } = await admin
      .from('leads_org')
      .insert({ email: emailRaw, nombre, nombre_empresa: nombreEmpresa, cargo, tipo, score, nivel, num_empleados: numEmpleados })
      .select('id')
      .single()
    if (error) throw error
    return new Response(JSON.stringify({ id: (data as { id: string }).id }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('lead-org-upsert error:', err)
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
