import { useState, useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PolicyNotice } from '@/components/AppFooter';
import { Logo } from '@/components/Logo';
import { PREGUNTAS, DIMENSIONES, calcularScores, getNivelColor, getNivelOrg } from '@/data/diagnostico-preguntas';
import { getProgramasRecomendados } from '@/data/programas';
import { ScoreRing } from '@/components/ScoreRing';
import { RadarChart } from '@/components/RadarChart';
import { DimensionCard } from '@/components/DimensionCard';
import { InsightItem } from '@/components/InsightItem';
import { Cotizador } from '@/components/Cotizador';
import { ProgramCard } from '@/components/ProgramCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { safeErrorMessage, logError } from '@/lib/safe-error';
import { useToast } from '@/hooks/use-toast';
import { trackGA, markDiagnosticoStart, getElapsedSeconds } from '@/lib/gtag';

type Phase = 'intro' | 'gate' | 'diagnostico' | 'contacto' | 'resultado';

const DIMS_ORDER = ['I', 'L', 'C', 'D', 'T', 'F'];
const TOTAL_STEPS = PREGUNTAS.length + 1;

function renderContexto(ctx: string) {
  // Bold text wrapped in ** **
  const parts = ctx.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="text-foreground font-bold">{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

export default function DiagnosticoPage() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [contacto, setContacto] = useState({
    nombre: '', correo: '', empresa: '',
  });
  const [numEmpleados, setNumEmpleados] = useState<string>('');
  const [aceptaPolitica, setAceptaPolitica] = useState(false);
  const [scores, setScores] = useState<ReturnType<typeof calcularScores> | null>(null);
  const [saving, setSaving] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authUserData, setAuthUserData] = useState<{ nombre: string; correo: string; empresa: string; empresaId: string | null } | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const diagCompletadoRef = useRef(false);
  const leadOrgIdRef = useRef<string | null>(null);
  const emailCapturedRef = useRef(false);

  // GA4: track step advancement
  useEffect(() => {
    if (phase === 'diagnostico') {
      const pasoNumero = currentQ + 1;
      const preguntaActual = PREGUNTAS[currentQ];
      trackGA('diagnostico_paso', {
        paso_numero: pasoNumero,
        paso_nombre: preguntaActual?.id || `pregunta_${pasoNumero}`,
        total_pasos: PREGUNTAS.length + 1, // +1 for contacto/email step
      });
    } else if (phase === 'contacto') {
      trackGA('diagnostico_paso', {
        paso_numero: PREGUNTAS.length + 1,
        paso_nombre: 'email',
        total_pasos: PREGUNTAS.length + 1,
      });
    } else if (phase === 'resultado') {
      trackGA('reporte_visualizado', {
        tiempo_hasta_resultado_segundos: getElapsedSeconds(),
      });
      diagCompletadoRef.current = true;
    }
  }, [phase, currentQ]);

  // GA4: track abandonment if user closes tab before completing
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (diagCompletadoRef.current) return;
      if (phase !== 'diagnostico' && phase !== 'contacto') return;
      trackGA('diagnostico_abandonado', {
        ultimo_paso_visto: phase === 'contacto' ? PREGUNTAS.length + 1 : currentQ + 1,
        tiempo_en_sitio_segundos: getElapsedSeconds(),
        transport_type: 'beacon',
      });
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase, currentQ]);


  // Check auth state and load profile data
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setIsAuthenticated(true);
        const { data: perfil } = await supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single();
        let empresaNombre = '';
        let empresaId: string | null = null;
        if (perfil?.empresa_id) {
          empresaId = perfil.empresa_id;
          const { data: empresa } = await supabase.from('empresas').select('nombre').eq('id', perfil.empresa_id).single();
          empresaNombre = empresa?.nombre || '';
        }
        const userData = {
          nombre: perfil?.nombre || session.user.email || '',
          correo: session.user.email || '',
          empresa: empresaNombre,
          empresaId,
        };
        setAuthUserData(userData);

        // Try restore pending diagnostic saved before signup redirect
        await restorePendingDiagnostic(session.user.id, empresaId, userData);
      }
    };

    const restorePendingDiagnostic = async (
      userId: string,
      empresaId: string | null,
      userContext: { nombre: string; correo: string; empresa: string; empresaId: string | null },
    ) => {
      const TWENTY_FOUR_H = 24 * 60 * 60 * 1000;
      const raw = localStorage.getItem('betek_diagnostico_pendiente');
      if (!raw) return;
      let datos: {
        respuestas?: Record<string, number>;
        resultados?: { dimensiones: Record<string, number>; overall: number; nivel: string };
        scores?: Record<string, number> & { overall?: number };
        nivel?: string;
        timestamp?: number;
      };
      try {
        datos = JSON.parse(raw);
      } catch {
        localStorage.removeItem('betek_diagnostico_pendiente');
        return;
      }
      if (!datos.timestamp || Date.now() - datos.timestamp > TWENTY_FOUR_H) {
        localStorage.removeItem('betek_diagnostico_pendiente');
        return;
      }

      const dimensiones = datos.resultados?.dimensiones
        ?? (datos.scores ? Object.fromEntries(Object.entries(datos.scores).filter(([k]) => k !== 'overall')) as Record<string, number> : null);
      const overall = datos.resultados?.overall ?? datos.scores?.overall;
      const nivel = datos.resultados?.nivel ?? datos.nivel;
      const respuestas = datos.respuestas ?? {};

      if (!dimensiones || overall === undefined || !nivel) {
        localStorage.removeItem('betek_diagnostico_pendiente');
        return;
      }

      // Show results immediately from cache (no red error, no re-do)
      setRespuestas(respuestas);
      setScores({ dimensiones, overall, nivel } as ReturnType<typeof calcularScores>);
      setPhase('resultado');

      // Try to persist to backend in background — re-fetch empresa_id to avoid stale state
      try {
        const { data: perfilFresh } = await supabase
          .from('perfiles')
          .select('empresa_id')
          .eq('id', userId)
          .single();
        const freshEmpresaId = perfilFresh?.empresa_id ?? empresaId;

        if (!freshEmpresaId) {
          toast({
            title: 'No pudimos guardar tu diagnóstico',
            description: 'Tu cuenta aún no tiene empresa vinculada. Configúrala en tu perfil para guardarlo.',
          });
          return;
        }

        const { error } = await supabase.from('diagnosticos_org').insert({
          empresa_id: freshEmpresaId,
          creado_por: userId,
          respuestas,
          scores: { ...dimensiones, overall },
          nivel,
        } as never);
        if (error) {
          logError('Diagnostico.restorePending.insert', error);
          toast({
            title: 'No pudimos guardar tu diagnóstico',
            description: 'Tus resultados están visibles. Intentaremos guardarlos de nuevo más tarde.',
          });
        } else {
          if (userContext.correo) {
            const nivelInfo = getNivelOrg(overall);
            const dimensionesEmail = Object.entries(dimensiones).map(([id, score]) => ({
              id,
              nombre: DIMENSIONES[id]?.nombre ?? id,
              icon: DIMENSIONES[id]?.icon ?? '•',
              score: Math.round(score),
            }));
            const debiles = [...dimensionesEmail]
              .sort((a, b) => a.score - b.score)
              .slice(0, 3)
              .map((d) => {
                let mensaje: string;
                if (d.score < 33) mensaje = 'Brecha crítica — requiere atención prioritaria';
                else if (d.score <= 65) mensaje = 'En desarrollo — hay avances pero aún hay camino por recorrer';
                else mensaje = 'Fortaleza en construcción — mantén el ritmo';
                return { nombre: d.nombre, score: d.score, mensaje };
              });

            await supabase.functions.invoke('send-diagnostico-org-email', {
              body: {
                recipientEmail: userContext.correo,
                idempotencyKey: `diag-org-restored-${userId}-${Date.now()}`,
                templateData: {
                  empresa: userContext.empresa || 'tu organización',
                  emoji: nivelInfo.emoji,
                  nivel: nivelInfo.nivel,
                  scoreGeneral: Math.round(overall),
                  nivelMensaje: nivelInfo.mensaje,
                  dimensiones: dimensionesEmail,
                  debiles,
                  cursosUrl: 'https://radar.betek.la/cursos',
                  whatsappUrl: 'https://wa.me/573003038108?text=' + encodeURIComponent(`Hola BeTek, acabo de completar el diagnóstico organizacional (nivel "${nivelInfo.nivel}"). Me gustaría conversar sobre los siguientes pasos.`),
                  evaluacionUrl: 'https://radar.betek.la/planes',
                },
              },
            });
          }
          localStorage.removeItem('betek_diagnostico_pendiente');
          sessionStorage.removeItem('diagnostico_org_pendiente');
          toast({ title: '¡Diagnóstico guardado!', description: 'Resultados almacenados en tu cuenta.' });
        }
      } catch (e) {
        logError('Diagnostico.restorePending.insert', e);
      }
    };

    checkAuth();
  }, [toast]);

  const pregunta = PREGUNTAS[currentQ];
  const dimActual = pregunta ? DIMENSIONES[pregunta.dimension] : null;
  const progress = ((currentQ + 1) / TOTAL_STEPS) * 100;

  // Which dimensions are completed
  const completedDims = new Set<string>();
  const currentDim = pregunta?.dimension;
  for (const q of PREGUNTAS) {
    if (q.dimension === currentDim) break;
    completedDims.add(q.dimension);
  }

  useEffect(() => {
    return () => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    };
  }, []);

  const goToQuestion = useCallback((idx: number) => {
    setAnimating(true);
    setTimeout(() => {
      setCurrentQ(idx);
      setAnimating(false);
    }, 150);
  }, []);

  const buildResultadosEmailPayload = useCallback((
    recipientEmail: string,
    empresaNombre: string,
    result: ReturnType<typeof calcularScores>,
    idempotencyKey?: string,
  ) => {
    const nivelInfo = getNivelOrg(result.overall);
    const dimensiones = Object.entries(result.dimensiones).map(([id, score]) => ({
      id,
      nombre: DIMENSIONES[id]?.nombre ?? id,
      icon: DIMENSIONES[id]?.icon ?? '•',
      score: Math.round(score),
    }));
    const sorted = [...dimensiones].sort((a, b) => a.score - b.score).slice(0, 3);
    const debiles = sorted.map(d => {
      let mensaje: string;
      if (d.score < 33) mensaje = 'Brecha crítica — requiere atención prioritaria';
      else if (d.score <= 65) mensaje = 'En desarrollo — hay avances pero aún hay camino por recorrer';
      else mensaje = 'Fortaleza en construcción — mantén el ritmo';
      return { nombre: d.nombre, score: d.score, mensaje };
    });

    return {
      templateName: 'diagnostico-org-resultados',
      recipientEmail,
      idempotencyKey: idempotencyKey ?? `diag-org-${recipientEmail.toLowerCase()}-${Math.floor(Date.now() / 1000)}`,
      templateData: {
        empresa: empresaNombre || 'tu organización',
        emoji: nivelInfo.emoji,
        nivel: nivelInfo.nivel,
        scoreGeneral: Math.round(result.overall),
        nivelMensaje: nivelInfo.mensaje,
        dimensiones,
        debiles,
        cursosUrl: 'https://radar.betek.la/cursos',
        whatsappUrl: 'https://wa.me/573003038108?text=' + encodeURIComponent(`Hola BeTek, acabo de completar el diagnóstico organizacional (nivel "${nivelInfo.nivel}"). Me gustaría conversar sobre los siguientes pasos.`),
        evaluacionUrl: 'https://radar.betek.la/planes',
      },
    };
  }, []);

  const sendResultadosEmail = useCallback(async (
    recipientEmail: string,
    empresaNombre: string,
    result: ReturnType<typeof calcularScores>,
    idempotencyKey?: string,
  ) => {
    if (!recipientEmail) return false;

    try {
      const payload = buildResultadosEmailPayload(recipientEmail, empresaNombre, result, idempotencyKey);
      const { error } = await supabase.functions.invoke('send-diagnostico-org-email', {
        body: {
          recipientEmail: payload.recipientEmail,
          idempotencyKey: payload.idempotencyKey,
          templateData: payload.templateData,
        },
      });

      if (error) {
        console.warn('No se pudo enviar email de resultados org:', error);
        return false;
      }

      return true;
    } catch (err) {
      console.warn('No se pudo enviar email de resultados org:', err);
      return false;
    }
  }, [buildResultadosEmailPayload]);

  const finishDiagnostico = useCallback(async (newRespuestas: Record<string, number>) => {
    const result = calcularScores(newRespuestas);
    setScores(result);
    trackGA('diagnostico_completado', {
      nivel: result.nivel,
      score: result.overall,
      total_pasos_completados: PREGUNTAS.length,
      tiempo_total_segundos: getElapsedSeconds(),
    });

    const scoresPayload = { ...result.dimensiones, overall: result.overall };

    if (isAuthenticated && authUserData) {
      // Authenticated: save BEFORE showing results
      setSaving(true);
      let saved = false;
      try {
        const { data: userResp } = await supabase.auth.getUser();
        const userId = userResp.user?.id;

        if (!userId) {
          toast({
            title: 'Sesión expirada',
            description: 'Vuelve a iniciar sesión para guardar tu diagnóstico.',
            variant: 'destructive',
          });
        } else {
          // Re-fetch the freshest empresa_id from perfiles to avoid stale state
          // (the profile might have been linked after this page mounted).
          const { data: perfilFresh } = await supabase
            .from('perfiles')
            .select('empresa_id')
            .eq('id', userId)
            .single();
          const empresaId = perfilFresh?.empresa_id ?? authUserData.empresaId;

          if (!empresaId) {
            toast({
              title: 'Tu cuenta aún no tiene empresa vinculada',
              description: 'Configura tu empresa en Perfil para guardar el diagnóstico. Tus resultados quedarán disponibles para reintentar.',
              variant: 'destructive',
            });
          } else {
            const diagInsert: Record<string, unknown> = {
              empresa_id: empresaId,
              creado_por: userId,
              respuestas: newRespuestas,
              scores: scoresPayload,
              nivel: result.nivel,
            };
            const { data: insertedDiag, error } = await supabase.from('diagnosticos_org').insert(diagInsert as never).select('id').single();
            if (error) {
              logError('Diagnostico.diagnosticos_org.insert', error);
              const isRls = /row-level security|permis/i.test(error.message || '');
              toast({
                title: 'No pudimos guardar tu diagnóstico',
                description: isRls
                  ? 'Tu cuenta no tiene permisos sobre esta empresa. Verifica tu perfil o contacta al admin.'
                  : safeErrorMessage(error),
                variant: 'destructive',
              });
            } else {
              saved = true;
              if (authUserData?.correo) {
                await sendResultadosEmail(
                  authUserData.correo,
                  authUserData.empresa,
                  result,
                  `diag-org-${insertedDiag.id}`,
                );
              }
              toast({ title: '¡Diagnóstico guardado!', description: 'Resultados almacenados en tu cuenta.' });
            }
          }
        }
      } catch (err) {
        console.error('Error catch diagnosticos_org:', err);
      } finally {
        setSaving(false);
      }

      // Backup to sessionStorage if save failed
      if (!saved) {
        sessionStorage.setItem('diagnostico_org_pendiente', JSON.stringify({
          respuestas: newRespuestas,
          scores: scoresPayload,
          nivel: result.nivel,
        }));
      }
      setPhase('resultado');
    } else {
      // Not authenticated: contacto was captured at the start ('gate' phase).
      // Save diagnostico_org + send email directly, skip the legacy 'contacto' step.
      sessionStorage.setItem('diagnostico_org_pendiente', JSON.stringify({
        respuestas: newRespuestas,
        scores: scoresPayload,
        nivel: result.nivel,
      }));
      setSaving(true);
      try {
        const emailPayload = buildResultadosEmailPayload(contacto.correo, contacto.empresa, result);
        const { error: submitError } = await supabase.functions.invoke('submit-diagnostico-org', {
          body: {
            contacto,
            respuestas: newRespuestas,
            scores: scoresPayload,
            nivel: result.nivel,
            templateData: emailPayload.templateData,
          },
        });
        if (submitError) throw submitError;
      } catch (err) {
        console.warn('submit-diagnostico-org (gate flow) failed:', err);
      }
      // Update lead_org with final score/nivel (best-effort)
      if (leadOrgIdRef.current) {
        try {
          await supabase.functions.invoke('lead-org-upsert', {
            body: { id: leadOrgIdRef.current, score: result.overall, nivel: result.nivel },
          });
        } catch (err) {
          console.warn('lead-org-upsert (update) failed:', err);
        }
      }
      setSaving(false);
      setPhase('resultado');
    }
  }, [isAuthenticated, authUserData, toast, sendResultadosEmail, contacto, buildResultadosEmailPayload]);

  const handleAnswer = useCallback((value: number) => {
    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    const newRespuestas = { ...respuestas, [pregunta.id]: value };
    setRespuestas(newRespuestas);

    autoAdvanceRef.current = setTimeout(() => {
      if (currentQ < PREGUNTAS.length - 1) {
        goToQuestion(currentQ + 1);
      } else {
        finishDiagnostico(newRespuestas);
      }
    }, 380);
  }, [respuestas, pregunta, currentQ, goToQuestion, finishDiagnostico]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scores) return;
    trackGA('email_capturado', { paso_donde_se_pidio: PREGUNTAS.length + 1 });
    setSaving(true);

    try {
      const emailPayload = buildResultadosEmailPayload(contacto.correo, contacto.empresa, scores);
      const { error: submitError } = await supabase.functions.invoke('submit-diagnostico-org', {
        body: {
          contacto,
          respuestas,
          scores: { ...scores.dimensiones, overall: scores.overall },
          nivel: scores.nivel,
          templateData: emailPayload.templateData,
        },
      });
      if (submitError) throw submitError;

      toast({
        title: 'Enviamos el detalle de tu diagnóstico al correo que ingresaste',
        description: (
          <div className="space-y-2">
            <p>Revisa tu bandeja de entrada — si no lo ves, revisa también la carpeta de spam.</p>
            <p>Ten en cuenta que este diagnóstico no quedó guardado en la plataforma. Para guardar tu historial, comparar resultados en el tiempo y acceder al Panel de Alineación con tu equipo, crea una cuenta gratuita o inicia sesión.</p>
          </div>
        ),
        duration: 8000,
      });

      setPhase('resultado');
    } catch (err) {
      console.error(err);
      // No error toast — the results banner will inform the user
      setPhase('resultado');
    } finally {
      setSaving(false);
    }
  };

  const generateInsights = () => {
    if (!scores) return [];
    const dims = Object.entries(scores.dimensiones).sort((a, b) => a[1] - b[1]);
    const insights: { type: 'brecha' | 'fortaleza' | 'oportunidad'; text: string }[] = [];
    dims.filter(([, s]) => s < 33).forEach(([d]) => {
      const dim = DIMENSIONES[d];
      insights.push({ type: 'brecha', text: `${dim.nombre} es una brecha crítica con score ${scores.dimensiones[d]}/100. Requiere atención inmediata.` });
    });
    dims.filter(([, s]) => s >= 66).forEach(([d]) => {
      const dim = DIMENSIONES[d];
      insights.push({ type: 'fortaleza', text: `${dim.nombre} es una fortaleza con score ${scores.dimensiones[d]}/100. Mantener y potenciar.` });
    });
    dims.filter(([, s]) => s >= 33 && s < 66).forEach(([d]) => {
      const dim = DIMENSIONES[d];
      insights.push({ type: 'oportunidad', text: `${dim.nombre} tiene oportunidad de mejora (${scores.dimensiones[d]}/100). Un plan de formación puede acelerar el progreso.` });
    });
    return insights;
  };

  // ─── INTRO ───
  if (phase === 'intro') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Inicio</Link>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico empresa</span>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-lg text-center">
            <span className="text-4xl mb-4 block">🏢</span>
            <h1 className="font-heading text-3xl font-extrabold text-foreground mb-4">Diagnóstico de Preparación para la IA</h1>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              Este diagnóstico está diseñado para ser respondido por un líder (CEO, gerente, director de RRHH o CTO) con visión global de la organización.
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              Si eres colaborador y quieres diagnosticar tu preparación personal para la IA,{' '}
              <Link to="/diagnostico-individual" className="text-primary hover:underline">haz clic aquí para el diagnóstico individual →</Link>
            </p>
            <Button size="lg" onClick={() => { markDiagnosticoStart(); trackGA('diagnostico_iniciado', { timestamp_inicio: Date.now() }); setPhase(isAuthenticated ? 'diagnostico' : 'gate'); }} className="px-8">Comenzar diagnóstico_</Button>
            <p className="text-xs text-muted-foreground mt-4">24 preguntas · ~10 minutos</p>
          </div>
        </main>
      </div>
    );
  }

  // ─── GATE (capturar nombre + correo + empresa al inicio, flujo público) ───
  if (phase === 'gate') {
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto.correo.trim());
    const canSubmit =
      contacto.nombre.trim().length > 0 &&
      emailValid &&
      contacto.empresa.trim().length > 0;

    const handleGateSubmit = async () => {
      if (!canSubmit) return;
      setSaving(true);
      const emailClean = contacto.correo.trim().toLowerCase();
      const nombreClean = contacto.nombre.trim();
      const empresaClean = contacto.empresa.trim();
      setContacto({ nombre: nombreClean, correo: emailClean, empresa: empresaClean });
      try {
        const { data, error } = await supabase.functions.invoke('lead-org-upsert', {
          body: {
            email: emailClean,
            nombre: nombreClean,
            nombre_empresa: empresaClean,
            tipo: 'ia',
          },
        });
        if (!error && (data as { id?: string } | null)?.id) {
          leadOrgIdRef.current = (data as { id: string }).id;
        }
      } catch (err) {
        console.warn('lead-org-upsert (insert) failed:', err);
      }
      if (!emailCapturedRef.current) {
        emailCapturedRef.current = true;
        trackGA('email_capturado', { tipo_diagnostico: 'org_ia', paso_donde_se_pidio: 0 });
      }
      setSaving(false);
      setPhase('diagnostico');
    };

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button onClick={() => setPhase('intro')} className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico empresa</span>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full">
            <div className="rounded-2xl border border-border bg-card p-8">
              <div className="text-center mb-6">
                <span className="text-4xl mb-3 block">🏢</span>
                <h1 className="font-heading text-2xl font-extrabold text-foreground mb-2">
                  Antes de comenzar
                </h1>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Cuéntanos quién eres para enviarte tu informe completo al finalizar.
                </p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Nombre *</label>
                  <Input
                    value={contacto.nombre}
                    onChange={e => setContacto(p => ({ ...p, nombre: e.target.value }))}
                    placeholder="Tu nombre"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Correo corporativo *</label>
                  <Input
                    type="email"
                    value={contacto.correo}
                    onChange={e => setContacto(p => ({ ...p, correo: e.target.value }))}
                    onKeyDown={(e) => { if (e.key === 'Enter' && canSubmit) handleGateSubmit(); }}
                    placeholder="tu@empresa.com"
                  />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Empresa *</label>
                  <Input
                    value={contacto.empresa}
                    onChange={e => setContacto(p => ({ ...p, empresa: e.target.value }))}
                    placeholder="Nombre de tu empresa"
                  />
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  🔒 Información confidencial — no hacemos spam ni compartimos sus datos con terceros.
                </p>
                <Button
                  className="w-full"
                  size="lg"
                  disabled={!canSubmit || saving}
                  onClick={handleGateSubmit}
                >
                  {saving ? 'Guardando...' : 'Comenzar diagnóstico_'}
                </Button>
                <p className="text-[11px] text-muted-foreground text-center">
                  Al continuar autorizas a BeTek almacenar tus datos de forma confidencial, conforme a nuestra{' '}
                  <a
                    href="https://beteksolutions-my.sharepoint.com/:b:/g/personal/direccion_betek_la/IQCIhM1fk4ztTJH_BeGFeS3pAVyKV4kHI3G1kQjBXt6BTGA?e=Ph5BYj"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Política de tratamiento de datos
                  </a>.
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ─── DIAGNOSTICO ───
  if (phase === 'diagnostico' && pregunta) {
    const isSelected = respuestas[pregunta.id] !== undefined;

    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <header className="border-b border-border px-6 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button
              onClick={() => currentQ > 0 ? goToQuestion(currentQ - 1) : setPhase('intro')}
              className="text-muted-foreground hover:text-foreground transition-colors text-sm"
            >← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Pregunta {currentQ + 1}/{PREGUNTAS.length}</span>
          </div>
        </header>

        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #6C46EB, #280384)' }}
          />
        </div>

        {/* Dimension pills */}
        <div className="px-6 py-3 border-b border-border/50">
          <div className="max-w-3xl mx-auto">
            {/* Desktop: wrapped flex */}
            <div className="hidden sm:flex flex-wrap gap-2">
              {DIMS_ORDER.map(d => {
                const dim = DIMENSIONES[d];
                const isActive = d === currentDim;
                const isDone = completedDims.has(d);
                return (
                  <span
                    key={d}
                    className="flex items-center gap-1.5 whitespace-nowrap transition-all"
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: 500,
                      ...(isActive
                        ? { backgroundColor: '#6C46EB', color: '#FFFFFF', border: 'none' }
                        : { backgroundColor: '#1E2D45', color: '#A0B0C8', border: '1px solid rgba(255,255,255,0.12)' }),
                    }}
                  >
                    {isDone && <span style={{ color: '#00C98D' }}>✓</span>}
                    <span>{dim.icon}</span>
                    <span>{dim.nombre}</span>
                  </span>
                );
              })}
            </div>
            {/* Mobile: active chip + indicator */}
            <div className="flex sm:hidden items-center justify-between">
              {currentDim && (
                <span
                  className="flex items-center gap-1.5"
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: 500,
                    backgroundColor: '#6C46EB',
                    color: '#FFFFFF',
                  }}
                >
                  <span>{DIMENSIONES[currentDim].icon}</span>
                  <span>{DIMENSIONES[currentDim].nombre}</span>
                </span>
              )}
              <span className="text-xs text-muted-foreground">
                {DIMS_ORDER.indexOf(currentDim || '') + 1} de {DIMS_ORDER.length}
              </span>
            </div>
          </div>
        </div>

        {/* Question area */}
        <main className="flex-1 flex items-start justify-center p-6 pt-8 overflow-y-auto">
          <div
            className={`max-w-2xl w-full transition-all duration-300 ${
              animating ? 'opacity-0 translate-y-3' : 'opacity-100 translate-y-0'
            }`}
          >
            {/* Dimension chip + subdimension */}
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white"
                style={{ backgroundColor: dimActual?.color }}
              >
                {dimActual?.icon} {dimActual?.nombre}
              </span>
              <span className="text-xs text-muted-foreground">· {pregunta.subdimension}</span>
            </div>

            {/* Question text */}
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-foreground mb-5 leading-tight">
              {pregunta.texto}
            </h2>

            {/* Context block */}
            <div className="mb-6 rounded-lg p-4" style={{ backgroundColor: 'rgba(108,70,235,0.07)', borderLeft: '2px solid #6C46EB' }}>
              <div className="flex items-start gap-2">
                <span className="text-sm flex-shrink-0">💡</span>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  {renderContexto(pregunta.contexto)}
                </p>
              </div>
            </div>

            {/* Options */}
            {pregunta.tipo === 'scale' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {pregunta.opciones.map((op, i) => {
                  const selected = respuestas[pregunta.id] === i;
                  return (
                    <button
                      key={i}
                      onClick={() => handleAnswer(i)}
                      className="relative flex flex-col items-center text-center p-4 transition-all"
                      style={{
                        borderRadius: '12px',
                        border: selected ? '2px solid #6C46EB' : '1px solid rgba(255,255,255,0.15)',
                        backgroundColor: selected ? 'rgba(108,70,235,0.15)' : '#1E2D45',
                      }}
                      onMouseEnter={e => {
                        if (!selected) {
                          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,70,235,0.6)';
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(108,70,235,0.08)';
                        }
                      }}
                      onMouseLeave={e => {
                        if (!selected) {
                          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.15)';
                          (e.currentTarget as HTMLElement).style.backgroundColor = '#1E2D45';
                        }
                      }}
                    >
                      {selected && (
                        <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center text-white text-xs">✓</span>
                      )}
                      <span className="text-[28px] mb-2">{op.emoji}</span>
                      <span style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>{op.label}</span>
                      <span style={{ color: '#A0B0C8', fontSize: '13px', lineHeight: '1.4' }}>{op.subtexto}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {pregunta.opciones.map((op, i) => {
                  const selected = respuestas[pregunta.id] === i;
                  return (
                    <button
                      key={i}
                      onClick={() => handleAnswer(i)}
                      className="w-full flex items-center gap-4 text-left group transition-all"
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        border: selected ? '2px solid #6C46EB' : '1px solid rgba(255,255,255,0.15)',
                        backgroundColor: selected ? 'rgba(108,70,235,0.15)' : '#1E2D45',
                      }}
                      onMouseEnter={e => {
                        if (!selected) {
                          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,70,235,0.6)';
                          (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(108,70,235,0.08)';
                          (e.currentTarget as HTMLElement).style.transform = 'translateX(3px)';
                        }
                      }}
                      onMouseLeave={e => {
                        if (!selected) {
                          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.15)';
                          (e.currentTarget as HTMLElement).style.backgroundColor = '#1E2D45';
                          (e.currentTarget as HTMLElement).style.transform = 'translateX(0)';
                        }
                      }}
                    >
                      <span className="w-9 h-9 rounded-full flex items-center justify-center text-lg flex-shrink-0" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                        {op.emoji}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '14px' }}>{op.label}</span>
                        <span style={{ color: '#A0B0C8', fontSize: '13px', marginLeft: '8px' }}>{op.subtexto}</span>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-white text-xs flex-shrink-0">✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
              <button
                onClick={() => currentQ > 0 ? goToQuestion(currentQ - 1) : setPhase('intro')}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >← Atrás</button>
              <Button
                disabled={!isSelected}
                onClick={() => {
                  if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
                  if (currentQ < PREGUNTAS.length - 1) {
                    goToQuestion(currentQ + 1);
                  } else {
                    finishDiagnostico(respuestas);
                  }
                }}
                className={`transition-opacity ${isSelected ? 'opacity-100' : 'opacity-35'}`}
              >
                Siguiente ›
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ─── CONTACTO (FORM — only for unauthenticated) ───
  if (phase === 'contacto') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button onClick={() => { setPhase('diagnostico'); setCurrentQ(PREGUNTAS.length - 1); }} className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Paso {TOTAL_STEPS}/{TOTAL_STEPS}</span>
          </div>
        </header>
        <div className="h-1 bg-muted"><div className="h-full w-full" style={{ background: 'linear-gradient(90deg, #6C46EB, #280384)' }} /></div>

        <main className="flex-1 flex items-start justify-center p-6 pt-10 overflow-y-auto">
          <div className="max-w-lg w-full">
            <h2 className="font-heading text-2xl font-extrabold text-foreground mb-2 text-center">
              Último paso — ¿a quién enviamos el diagnóstico?
            </h2>
            <div className="mb-6 rounded-lg p-4 text-center" style={{ backgroundColor: 'rgba(108,70,235,0.07)', borderLeft: '2px solid #6C46EB' }}>
              <p className="text-[13px] text-muted-foreground">
                💡 Su informe incluye puntaje por dimensión, gráfica de madurez, pasos a seguir, programas BeTek recomendados y cotizador de inversión orientativo.
              </p>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Nombre *</label>
                <Input required value={contacto.nombre} onChange={e => setContacto(p => ({ ...p, nombre: e.target.value }))} placeholder="Tu nombre" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Correo corporativo *</label>
                <Input required type="email" value={contacto.correo} onChange={e => setContacto(p => ({ ...p, correo: e.target.value }))} placeholder="tu@empresa.com" />
                <p className="text-xs text-muted-foreground mt-1">
                  📩 A este correo enviaremos tu informe completo con resultados y recomendaciones.
                </p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Empresa *</label>
                <Input required value={contacto.empresa} onChange={e => setContacto(p => ({ ...p, empresa: e.target.value }))} placeholder="Nombre de tu empresa" />
              </div>

              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                🔒 Información confidencial — no hacemos spam ni compartimos sus datos con terceros.
              </p>

              <Button type="submit" className="w-full" size="lg" disabled={saving}>
                {saving ? 'Generando...' : 'Revelar mi radar ›'}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3">
                Al continuar autorizas a BeTek almacenar tus resultados de forma confidencial para fines estadísticos, conforme a nuestra{' '}
                <a
                  href="https://beteksolutions-my.sharepoint.com/:b:/g/personal/direccion_betek_la/IQCIhM1fk4ztTJH_BeGFeS3pAVyKV4kHI3G1kQjBXt6BTGA?e=Ph5BYj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Política de tratamiento de datos
                </a>
              </p>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // ─── RESULTADO ───
  if (phase === 'resultado' && scores) {
    const insights = generateInsights();
    const recomendados = getProgramasRecomendados(scores.dimensiones);
    const empresaNombre = isAuthenticated ? authUserData?.empresa : contacto.empresa;

    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Logo size="md" linkTo="/" />
            {isAuthenticated ? (
              <Button variant="outline" size="sm" onClick={() => navigate('/dashboard')}>Ir a mi dashboard</Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => navigate('/registro', { state: { nombre: contacto.nombre, correo: contacto.correo } })}>Crear cuenta gratis</Button>
            )}
          </div>
        </header>
        <main className="max-w-5xl mx-auto p-6 space-y-8">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-extrabold text-foreground mb-2">Índice de Preparación para la IA</h2>
            <p className="text-muted-foreground mb-8">{empresaNombre}</p>
            <div className="relative inline-flex"><ScoreRing score={scores.overall} size={200} strokeWidth={12} /></div>
            {(() => {
              const nivelInfo = getNivelOrg(scores.overall);
              return (
                <div className="mt-4">
                  <span className="text-2xl mr-2">{nivelInfo.emoji}</span>
                  <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold bg-${getNivelColor(scores.nivel)}/20 ${nivelInfo.color}`}>
                    {nivelInfo.nivel}
                  </span>
                  <p className="text-muted-foreground mt-2 max-w-lg mx-auto text-sm">{nivelInfo.mensaje}</p>
                </div>
              );
            })()}
          </div>

          {/* Conversion banner for unauthenticated users */}
          {!isAuthenticated && (
            <div className="rounded-xl p-6" style={{ backgroundColor: 'rgba(108,70,235,0.10)', borderLeft: '3px solid #6C46EB', borderRadius: '12px' }}>
              <h3 className="font-heading text-lg font-bold text-foreground mb-2 flex items-center gap-2">
                📋 Tu resultado no está guardado
              </h3>
              <p className="text-muted-foreground text-sm mb-4">
                Enviamos tus resultados al correo que ingresaste — revisa tu bandeja de entrada. Si quieres guardarlos en la plataforma, compararlos en el tiempo e invitar a tu equipo a diagnosticarse, crea una cuenta gratuita.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <Button
                  size="lg"
                  onClick={() => {
                    const payload = {
                      respuestas,
                      resultados: {
                        dimensiones: scores.dimensiones,
                        overall: scores.overall,
                        nivel: scores.nivel,
                      },
                      scores: { ...scores.dimensiones, overall: scores.overall },
                      nivel: scores.nivel,
                      empresa: contacto.empresa,
                      timestamp: Date.now(),
                    };
                    // Persist in BOTH stores: sessionStorage for same-tab flow,
                    // localStorage with timestamp survives auth redirects (24h TTL).
                    sessionStorage.setItem('diagnostico_org_pendiente', JSON.stringify(payload));
                    localStorage.setItem('betek_diagnostico_pendiente', JSON.stringify(payload));
                    navigate('/registro', { state: { nombre: contacto.nombre, correo: contacto.correo } });
                  }}
                  style={{ backgroundColor: '#6C46EB' }}
                >
                  Crear cuenta gratis ›
                </Button>
                <button
                  onClick={() => navigate('/login')}
                  className="text-sm transition-colors hover:text-foreground"
                  style={{ color: '#A0B0C8' }}
                >
                  Ya tengo cuenta — iniciar sesión
                </button>
              </div>
            </div>
          )}

          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Radar de Preparación para la IA</h3>
            <RadarChart scores={scores.dimensiones} />
          </div>

          {(() => {
            const nivelActual = getNivelOrg(scores.overall).nivel;
            const mensajes: Record<string, string> = {
              'IA Ausente': 'Tu organización está en el punto de partida. Antes de adoptar herramientas, el trabajo está en construir las condiciones: liderazgo comprometido, cultura que tolere el error y equipos con criterio básico para usar IA.\n\nNuestros cursos te dan ese punto de partida estructurado, y podemos diseñar contigo un plan de arranque realista.',
              'IA Explorando': 'Hay iniciativas, pero están desconectadas entre sí. El siguiente paso es pasar del ensayo al sistema: una hoja de ruta que conecte el liderazgo, el talento y la operación en torno a la IA.\n\nEn nuestros cursos encuentras el marco para hacerlo, y podemos ayudarte a priorizar según tus resultados específicos.',
              'IA Adoptando': 'Tienes bases sólidas. Lo que frena el siguiente salto no es la tecnología — son las brechas de talento: equipos que aún no saben aprovechar las condiciones que la organización ya creó.\n\nNuestros cursos están diseñados exactamente para cerrar esa brecha, y podemos diseñar un plan según las dimensiones más débiles de tu diagnóstico.',
              'IA Liderando': 'Tu organización está entre las más preparadas del mercado. El reto ahora es mantenerse en la frontera: escalar lo que funciona, anticipar lo que viene y asegurarte de que el equipo crece al mismo ritmo que la estrategia.\n\nConéctate con BeTek para explorar programas avanzados y alianzas estratégicas.',
            };
            const mensaje = mensajes[nivelActual] ?? mensajes['IA Explorando'];
            const waUrl = 'https://wa.me/573003038108?text=' + encodeURIComponent(`Hola BeTek, acabo de hacer el diagnóstico organizacional y mi nivel es "${nivelActual}". Me gustaría conversar sobre los siguientes pasos.`);
            return (
              <div className="rounded-xl p-6 border border-border" style={{ backgroundColor: 'rgba(108,70,235,0.08)' }}>
                <h3 className="font-heading text-xl font-bold text-foreground mb-3">¿Qué sigue para tu organización?</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line mb-5">{mensaje}</p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    onClick={() => window.open('https://radar.betek.la/cursos', '_blank')}
                    style={{ backgroundColor: '#6C46EB' }}
                  >
                    Ver cursos_
                  </Button>
                  <Button
                    onClick={() => window.open('/planes#evaluacion-estrategica', '_blank')}
                    style={{ backgroundColor: '#6C46EB' }}
                  >
                    Conoce nuestra Evaluación Estratégica_
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => window.open(waUrl, '_blank')}
                  >
                    Hablar con BeTek_
                  </Button>
                </div>
              </div>
            );
          })()}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(DIMENSIONES).map(([key, dim]) => (
              <DimensionCard key={key} icon={dim.icon} nombre={dim.nombre} score={scores.dimensiones[key]} accentColor={dim.color} />
            ))}
          </div>
          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Insights clave</h3>
            <div className="space-y-4">{insights.map((ins, i) => <InsightItem key={i} type={ins.type} text={ins.text} />)}</div>
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Programas BeTek recomendados</h3>
            <div className="grid gap-3 sm:grid-cols-2">{recomendados.map(p => <ProgramCard key={p.id} programa={p} />)}</div>
          </div>
          <div className="rounded-lg bg-card p-6 border border-border"><Cotizador programasRecomendados={recomendados} /></div>

        </main>
      </div>
    );
  }

  return null;
}
