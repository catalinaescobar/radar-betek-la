import { useState, useMemo, useEffect } from 'react';
import { trackEvento } from '@/lib/tracking';
import { Link, useSearchParams, useParams } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { PROGRAMAS } from '@/data/programas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScoreRing } from '@/components/ScoreRing';
import { Radar, RadarChart as RechartsRadar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';
import {
  TipoRol,
  ROLES_INFO,
  DIMENSIONES_IND,
  getPreguntasParaRol,
  calcularScoresInd,
  getNivelInd,
  detectarAlertas,
  evaluarPrompt,
  PROMPT_CRITERIOS_LABELS,
  PROMPT_NIVELES,
  getPromptNivelLabel,
} from '@/data/diagnostico-individual';
import type { PromptEvaluation } from '@/data/diagnostico-individual';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

function RadarChartInd({ data }: { data: { dimension: string; label: string; value: number }[] }) {
  const dimLabels: Record<string, string> = {
    HDB: 'Habilidades Digitales',
    DIA: 'Datos & IA',
    ADP: 'Adaptabilidad',
    LID: 'Liderazgo Digital',
    TEC: 'Habilidades Técnicas',
  };
  const chartData = data.map(d => ({ dimension: dimLabels[d.dimension] || d.label, score: d.value, fullMark: 100 }));
  return (
    <ResponsiveContainer width="100%" height={340}>
      <RechartsRadar cx="50%" cy="50%" outerRadius="60%" data={chartData}>
        <PolarGrid stroke="hsl(217, 35%, 15%)" />
        <PolarAngleAxis dataKey="dimension" tick={{ fill: '#A0B0C8', fontSize: 11, fontFamily: 'DM Sans' }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
        <Radar name="Score" dataKey="score" stroke="hsl(255, 82%, 60%)" fill="hsl(255, 82%, 60%)" fillOpacity={0.25} strokeWidth={2} />
        <Tooltip contentStyle={{ backgroundColor: 'hsl(216, 40%, 7%)', border: '1px solid hsl(255, 82%, 60%, 0.2)', borderRadius: '8px', color: '#fff', fontFamily: 'DM Sans' }} />
      </RechartsRadar>
    </ResponsiveContainer>
  );
}

type ReferidoState = 'idle' | 'form' | 'sending' | 'sent';

interface QueSigueSectionProps {
  linkInput: string;
  setLinkInput: (v: string) => void;
  linkError: string;
  setLinkError: (v: string) => void;
  linkSaving: boolean;
  handleLinkSubmit: () => void;
  getWhatsAppUrl: () => string;
  getMailtoUrl: () => string;
  resultados: { scores: ReturnType<typeof calcularScoresInd>; nivel: ReturnType<typeof getNivelInd>; alertas: any[] } | null;
  rol: TipoRol | null;
  respuestas: Record<string, number>;
}

function QueSigueSection({
  linkInput, setLinkInput, linkError, setLinkError, linkSaving, handleLinkSubmit,
  getWhatsAppUrl, getMailtoUrl, resultados, rol, respuestas,
}: QueSigueSectionProps) {
  const [referidoState, setReferidoState] = useState<ReferidoState>('idle');
  const [referidoEmail, setReferidoEmail] = useState('');
  const [formData, setFormData] = useState({
    nombre: '', empresa: '', contacto_nombre: '', email: '', whatsapp: '',
  });
  const { toast } = useToast();

  const activeDims = rol ? DIMENSIONES_IND.filter(d => d.roles.includes(rol)) : [];
  const weakestDim = activeDims.length > 0 && resultados
    ? activeDims.reduce((min, d) => {
        const score = resultados.scores.dimensiones[d.id] ?? 100;
        const minScore = resultados.scores.dimensiones[min.id] ?? 100;
        return score < minScore ? d : min;
      }, activeDims[0])
    : null;

  const handleReferidoSubmit = async () => {
    if (!formData.nombre.trim() || !formData.empresa.trim() || !formData.email.trim()) {
      toast({ title: 'Completa los campos obligatorios', variant: 'destructive' });
      return;
    }
    setReferidoState('sending');
    try {
      await supabase.from('referidos' as any).insert([{
        nombre_colaborador: formData.nombre.trim(),
        nombre_empresa: formData.empresa.trim(),
        contacto_nombre: formData.contacto_nombre.trim() || null,
        contacto_email: formData.email.trim(),
        contacto_whatsapp: formData.whatsapp.trim() || null,
        score_colaborador: resultados?.scores.overall ?? null,
        nivel_colaborador: resultados?.nivel.nivel ?? null,
        tipo_rol: rol,
        scores_dimensiones: resultados?.scores.dimensiones ?? null,
      }]);
      setReferidoEmail(formData.email.trim());
      setReferidoState('sent');
      trackEvento('referido_enviado', { metadata: { empresa: formData.empresa } });
    } catch {
      toast({ title: 'Error al enviar', description: 'Intenta de nuevo.', variant: 'destructive' });
      setReferidoState('form');
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-8">
      <h3 className="font-heading text-xl font-bold text-foreground mb-2">
        Tu diagnóstico está listo — pero no está guardado
      </h3>
      <p className="text-muted-foreground mb-6 leading-relaxed">
        Si cierras esta pestaña, tu resultado desaparece. Para guardarlo, compararte con tu equipo y recibir un plan de formación personalizado en IA, tu empresa necesita tener una cuenta en BeTek Radar IA.
      </p>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Left: Enter link */}
        <div className="rounded-lg border border-border bg-background p-5">
          <h4 className="font-heading font-bold text-foreground mb-2">¿Ya tienes el link de tu empresa?</h4>
          <p className="text-sm text-muted-foreground mb-3">Pégalo aquí para guardar tu resultado automáticamente.</p>
          <div className="space-y-3">
            <Input
              placeholder="Pega tu link o token aquí"
              value={linkInput}
              onChange={e => { setLinkInput(e.target.value); setLinkError(''); }}
            />
            {linkError && <p className="text-xs text-destructive">{linkError}</p>}
            <Button className="w-full" onClick={handleLinkSubmit} disabled={!linkInput.trim() || linkSaving}>
              {linkSaving ? 'Verificando...' : 'Ingresar link ›'}
            </Button>
          </div>
        </div>

        {/* Right: Two options */}
        <div className="rounded-lg border border-border bg-background p-5">
          <h4 className="font-heading font-bold text-foreground mb-4">¿Tu empresa aún no tiene cuenta en BeTek Radar IA?</h4>

          {referidoState === 'idle' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                  Te abrimos un mensaje listo para enviar a tu área de RRHH o a quien toma decisiones de formación.
                </p>
                <div className="space-y-2">
                  <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => window.open(getWhatsAppUrl(), '_blank')}>
                    📱 WhatsApp ›
                  </Button>
                  <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => window.open(getMailtoUrl(), '_blank')}>
                    ✉️ Correo ›
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">Avisar a mi RRHH</p>
              </div>
              <div className="text-center border-l border-border pl-3">
                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                  Déjanos el contacto de tu empresa y un especialista BeTek los llamará con tu resultado.
                </p>
                <Button size="sm" className="w-full text-xs" onClick={() => setReferidoState('form')}>
                  Que BeTek los contacte ›
                </Button>
                <p className="text-[10px] text-muted-foreground mt-2">Un especialista los llama</p>
              </div>
            </div>
          )}

          {referidoState === 'form' && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground mb-2">Cuéntanos sobre tu empresa</p>
              <div>
                <label className="text-xs text-muted-foreground">Tu nombre *</label>
                <Input value={formData.nombre} onChange={e => setFormData(p => ({ ...p, nombre: e.target.value }))} placeholder="Tu nombre" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Nombre de la empresa *</label>
                <Input value={formData.empresa} onChange={e => setFormData(p => ({ ...p, empresa: e.target.value }))} placeholder="Nombre de la empresa" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">¿Quién toma decisiones de formación?</label>
                <Input value={formData.contacto_nombre} onChange={e => setFormData(p => ({ ...p, contacto_nombre: e.target.value }))} placeholder="Nombre del contacto (opcional)" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Correo de contacto de RRHH o ese líder *</label>
                <Input type="email" value={formData.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} placeholder="correo@empresa.com" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">WhatsApp de contacto (opcional)</label>
                <Input value={formData.whatsapp} onChange={e => setFormData(p => ({ ...p, whatsapp: e.target.value }))} placeholder="+57 300 ..." />
              </div>
              <Button className="w-full" onClick={handleReferidoSubmit} disabled={!formData.nombre.trim() || !formData.empresa.trim() || !formData.email.trim()}>
                Enviar — que los contacten ›
              </Button>
              <p className="text-[10px] text-muted-foreground text-center">🔒 Solo usamos esta información para contactar a tu empresa. No hacemos spam.</p>
              <button className="text-xs text-muted-foreground hover:text-foreground text-center w-full" onClick={() => setReferidoState('idle')}>← Volver</button>
            </div>
          )}

          {referidoState === 'sending' && (
            <div className="text-center py-6">
              <p className="text-sm text-muted-foreground">Enviando...</p>
            </div>
          )}

          {referidoState === 'sent' && (
            <div className="text-center py-4 space-y-3">
              <span className="text-3xl block">✅</span>
              <h4 className="font-heading font-bold text-foreground">¡Listo! Le avisamos a tu empresa.</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Un especialista BeTek contactará a <span className="text-foreground font-medium">{referidoEmail}</span> en las próximas 24 horas con tu resultado y una propuesta para diagnosticar a todo el equipo.
              </p>
              <p className="text-xs text-muted-foreground mt-3">Mientras tanto, puedes compartir también este resultado directamente con tu RRHH:</p>
              <div className="flex gap-2 justify-center">
                <Button variant="outline" size="sm" onClick={() => window.open(getWhatsAppUrl(), '_blank')}>
                  📱 WhatsApp
                </Button>
                <Button variant="outline" size="sm" onClick={() => window.open(getMailtoUrl(), '_blank')}>
                  ✉️ Correo
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type Phase = 'intro' | 'identity' | 'rol' | 'preguntas' | 'resultado';

export default function DiagnosticoIndividualPage() {
  const [searchParams] = useSearchParams();
  const { companyToken } = useParams<{ companyToken?: string }>();
  const token = searchParams.get('token') || companyToken || null;
  const [phase, setPhase] = useState<Phase>(() => {
    // Check sessionStorage for saved results on mount
    const saved = sessionStorage.getItem('diagnostico_individual');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Only restore if less than 24 hours old
        if (parsed.timestamp && Date.now() - parsed.timestamp < 24 * 60 * 60 * 1000) {
          return 'resultado';
        } else {
          sessionStorage.removeItem('diagnostico_individual');
        }
      } catch { /* ignore */ }
    }
    return 'intro';
  });
  const [rol, setRol] = useState<TipoRol | null>(() => {
    const saved = sessionStorage.getItem('diagnostico_individual');
    if (saved) { try { const p = JSON.parse(saved); if (p.timestamp && Date.now() - p.timestamp < 24*60*60*1000) return p.tipo_rol; } catch {} }
    return null;
  });
  const [currentQ, setCurrentQ] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>(() => {
    const saved = sessionStorage.getItem('diagnostico_individual');
    if (saved) { try { const p = JSON.parse(saved); if (p.timestamp && Date.now() - p.timestamp < 24*60*60*1000) return p.respuestas || {}; } catch {} }
    return {};
  });
  const [saving, setSaving] = useState(false);
  const [savedToCompany, setSavedToCompany] = useState(false);
  const [tokenEmpresaId, setTokenEmpresaId] = useState<string | null>(null);
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkSaving, setLinkSaving] = useState(false);
  // Prompt question state
  const [promptText, setPromptText] = useState('');
  const [promptEval, setPromptEval] = useState<PromptEvaluation | null>(null);
  const [promptAttempts, setPromptAttempts] = useState(0);
  const [promptData, setPromptData] = useState<{ texto: string; score: number; intentos: number; criterios: Record<string, number> } | null>(null);
  const { toast } = useToast();

  const [tokenError, setTokenError] = useState<string | null>(null);
  const [introLinkInput, setIntroLinkInput] = useState('');
  const [identityData, setIdentityData] = useState({ nombre: '', email: '', area: '' });
  const [identityError, setIdentityError] = useState('');
  const [identityChecking, setIdentityChecking] = useState(false);
  const [existingDiag, setExistingDiag] = useState<{ hasExisting: boolean; completed: boolean; email: string; diagId?: string } | null>(null);
  const [empresaNombre, setEmpresaNombre] = useState<string | null>(null);
  const [createdInvitacionId, setCreatedInvitacionId] = useState<string | null>(null);
  // Validate token on mount — supports invitation tokens and empresa_id as shareable link
  useEffect(() => {
    if (!token) return;
    const validateToken = async () => {
      // First try as invitation token
      const { data: invData } = await supabase
        .from('invitaciones')
        .select('empresa_id, expira_en, usada')
        .eq('token', token)
        .maybeSingle();
      if (invData) {
        if (invData.usada) {
          setTokenError('Este link ya fue utilizado. Pide uno nuevo a tu empresa.');
          return;
        }
        if (invData.expira_en && new Date(invData.expira_en) < new Date()) {
          setTokenError('Este link ha expirado. Pide uno nuevo a tu empresa.');
          return;
        }
        if (invData.empresa_id) {
          setTokenEmpresaId(invData.empresa_id);
          // Fetch empresa name
          const { data: emp } = await supabase.from('empresas').select('nombre').eq('id', invData.empresa_id).maybeSingle();
          if (emp?.nombre) setEmpresaNombre(emp.nombre);
          return;
        }
      }
      // Then try as empresa_id directly (shareable company link)
      const { data: empData } = await supabase
        .from('empresas')
        .select('id, nombre')
        .eq('id', token)
        .maybeSingle();
      if (empData?.id) {
        setTokenEmpresaId(empData.id);
        if (empData.nombre) setEmpresaNombre(empData.nombre);
      } else {
        setTokenError('Este link no es válido o ya expiró. Pide uno nuevo a tu empresa.');
      }
    };
    validateToken();
  }, [token]);

  const hasToken = !!token && !!tokenEmpresaId;

  const preguntas = useMemo(() => (rol ? getPreguntasParaRol(rol) : []), [rol]);

  const resultados = useMemo(() => {
    if (!rol || Object.keys(respuestas).length < preguntas.length) return null;
    const scores = calcularScoresInd(respuestas, rol);
    const nivel = getNivelInd(scores.overall);
    const alertas = detectarAlertas(respuestas, rol);
    return { scores, nivel, alertas };
  }, [respuestas, rol, preguntas.length]);

  const handleSelectRol = (r: TipoRol) => {
    setRol(r);
    setRespuestas({});
    setCurrentQ(0);
    setPhase('preguntas');
    setPromptText('');
    setPromptEval(null);
    setPromptAttempts(0);
    setPromptData(null);
    // Clear saved result when starting a new diagnostic
    sessionStorage.removeItem('diagnostico_individual');
  };

  const handleAnswer = (value: number) => {
    const pregunta = preguntas[currentQ];
    const newResp = { ...respuestas, [pregunta.id]: value };
    setRespuestas(newResp);

    if (currentQ < preguntas.length - 1) {
      setTimeout(() => setCurrentQ(c => c + 1), 300);
    } else {
      handleFinish(newResp);
    }
  };

  const handlePromptEvaluate = () => {
    const evaluation = evaluarPrompt(promptText);
    setPromptEval(evaluation);
    setPromptAttempts(a => a + 1);
    // Store last evaluation as the score
    const pd = {
      texto: promptText,
      score: evaluation.score,
      intentos: promptAttempts + 1,
      criterios: {
        longitud: evaluation.criterios.c1,
        contexto: evaluation.criterios.c2,
        formato: evaluation.criterios.c3,
        tono: evaluation.criterios.c4,
        datos: evaluation.criterios.c5,
      },
    };
    setPromptData(pd);
  };

  const handlePromptContinue = () => {
    // Save prompt score as DIA-P response
    const pregunta = preguntas[currentQ];
    const newResp = { ...respuestas, [pregunta.id]: promptData?.score ?? 0 };
    setRespuestas(newResp);
    setPromptEval(null);

    if (currentQ < preguntas.length - 1) {
      setCurrentQ(c => c + 1);
    } else {
      handleFinish(newResp);
    }
  };

  const handlePromptRetry = () => {
    setPromptEval(null);
  };

  const saveToSupabase = async (finalResp: Record<string, number>, empresaId: string) => {
    if (!rol) return false;
    const scores = calcularScoresInd(finalResp, rol);
    const respData: Record<string, any> = { ...finalResp };
    if (promptData) {
      respData['DIA_prompt'] = {
        texto: promptData.texto,
        intentos: promptData.intentos,
        criterios: promptData.criterios,
      };
    }
    try {
      const { error } = await supabase.from('diagnosticos_ind').insert([{
        empresa_id: empresaId,
        respuestas: JSON.parse(JSON.stringify(respData)),
        scores: JSON.parse(JSON.stringify({ ...scores.dimensiones, overall: scores.overall, tipo_rol: rol })),
        area: identityData.area.trim() || ROLES_INFO[rol].titulo,
        completado_en: new Date().toISOString(),
      } as any]);
      
      if (error) {
        console.error('Error guardando diagnóstico:', error);
        console.error('Código de error:', error.code, 'Mensaje:', error.message, 'Detalles:', error.details, 'Hint:', error.hint);
        console.log('Datos que se intentaron guardar:', {
          empresa_id: empresaId,
          area: identityData.area.trim() || ROLES_INFO[rol].titulo,
          tipo_rol: rol,
          completado_en: new Date().toISOString(),
          createdInvitacionId,
          token,
        });
        toast({ title: 'Error al guardar', description: `Tu resultado se muestra pero no se pudo guardar: ${error.message}`, variant: 'destructive', duration: 10000 });
        return false;
      }

      // Update the invitation as used
      if (createdInvitacionId) {
        await supabase.from('invitaciones').update({
          usada: true,
          nombre: identityData.nombre.trim() || null,
        } as never).eq('id', createdInvitacionId);
      } else if (token) {
        await supabase.from('invitaciones').update({ usada: true } as never).eq('token', token);
      }
      return true;
    } catch (err) {
      console.error('Error saving diagnostico:', err);
      toast({ title: 'Error al guardar', description: 'Tu resultado se muestra pero no se pudo guardar.', variant: 'destructive', duration: 8000 });
      return false;
    }
  };

  const handleFinish = async (finalResp: Record<string, number>) => {
    setSaving(true);
    // Save BEFORE showing results so data is persisted even if user closes tab
    let savedOk = false;
    if (hasToken && tokenEmpresaId) {
      const saved = await saveToSupabase(finalResp, tokenEmpresaId);
      setSavedToCompany(saved);
      savedOk = saved;
    }
    setSaving(false);
    setPhase('resultado');

    // Save result to sessionStorage for persistence on back-navigation
    if (rol) {
      const scores = calcularScoresInd(finalResp, rol);
      const nivel = getNivelInd(scores.overall);
      sessionStorage.setItem('diagnostico_individual', JSON.stringify({
        scores,
        nivel,
        tipo_rol: rol,
        respuestas: finalResp,
        promptData,
        timestamp: Date.now(),
      }));
      if (savedOk) {
        sessionStorage.removeItem('diagnostico_individual');
      }
    }
  };

  const handleLinkSubmit = async () => {
    setLinkError('');
    setLinkSaving(true);
    // Extract token from link — support full URL or just the token
    const linkToken = linkInput.includes('/') 
      ? linkInput.split('/').pop()?.split('?token=').pop() || linkInput
      : linkInput;
    
    try {
      const { data } = await supabase
        .from('invitaciones')
        .select('empresa_id')
        .eq('token', linkToken.trim())
        .eq('usada', false)
        .maybeSingle();

      if (data?.empresa_id && rol) {
        const saved = await saveToSupabase(respuestas, data.empresa_id);
        if (saved) {
          setSavedToCompany(true);
          toast({ title: '✅ ¡Diagnóstico guardado!', description: 'Tu resultado ahora está vinculado a tu empresa.' });
        } else {
          setLinkError('Error al guardar. Intenta de nuevo.');
        }
      } else {
        setLinkError('Ese link no es válido. Pídele a tu RRHH el link correcto.');
      }
    } catch {
      setLinkError('Error de conexión. Intenta de nuevo.');
    }
    setLinkSaving(false);
  };

  const getWhatsAppUrl = () => {
    const score = resultados?.scores.overall ?? 0;
    const nivel = resultados?.nivel.nivel ?? '';
    const homeUrl = window.location.origin;
    const msg = encodeURIComponent(
      `Hola, acabo de hacer el diagnóstico de preparación para la IA de BeTek Radar y obtuve un score de ${score}/100 — nivel ${nivel}.\n\nPara poder guardar mi resultado y compararlo con el equipo, la empresa necesita crear una cuenta gratuita en BeTek Radar IA.\n\nMás info: ${homeUrl}`
    );
    return `https://wa.me/?text=${msg}`;
  };

  const getMailtoUrl = () => {
    const score = resultados?.scores.overall ?? 0;
    const nivel = resultados?.nivel.nivel ?? '';
    const homeUrl = window.location.origin;
    const subject = encodeURIComponent('Mi diagnóstico de preparación para la IA — BeTek Radar');
    const body = encodeURIComponent(
      `Hola,\n\nAcabo de hacer el diagnóstico de preparación para la IA de BeTek Radar y obtuve un score de ${score}/100 — nivel ${nivel}.\n\nPara poder guardar mi resultado y compararlo con el equipo, la empresa necesita crear una cuenta gratuita en BeTek Radar IA.\n\nMás info: ${homeUrl}`
    );
    return `mailto:?subject=${subject}&body=${body}`;
  };

  // ═══════════════ PHASE: INTRO ═══════════════
  if (phase === 'intro') {
    const handleIntroLinkGo = () => {
      const val = introLinkInput.trim();
      if (!val) return;
      // If it's a full URL, navigate to it; otherwise treat as token
      if (val.startsWith('http')) {
        window.location.href = val;
      } else {
        window.location.href = `/diagnostico-individual?token=${val}`;
      }
    };

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Inicio</Link>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico personal IA</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-lg">
            <div className="text-center mb-8">
              <span className="text-4xl mb-4 block">👤</span>
              <h1 className="font-heading text-3xl font-extrabold text-foreground mb-3">
                ¿Qué tan preparado/a estás para trabajar con IA?
              </h1>
              <p className="text-muted-foreground leading-relaxed">
                El mercado laboral está cambiando más rápido que nunca. ¿Sabes exactamente dónde estás parado frente a la IA?
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                En 5 minutos descubres tu nivel real — y qué necesitas para no quedarte atrás.
              </p>
            </div>

            {tokenError && (
              <div className="rounded-lg border p-6 mb-6 text-center" style={{ borderColor: '#F9B32A', backgroundColor: 'rgba(249,179,42,0.08)' }}>
                <span className="text-3xl block mb-3">⏰</span>
                <p className="font-heading text-lg font-bold text-foreground mb-2">Este link de invitación ha expirado</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Pídele a tu empresa que te reenvíe la invitación para poder completar el diagnóstico.
                </p>
              </div>
            )}

            {hasToken && (
              <p className="text-sm text-success mb-6 text-center">✅ Link de empresa validado — tu resultado se guardará automáticamente</p>
            )}

            {!hasToken && !tokenError && (
              <div className="rounded-lg border border-border bg-card p-5 mb-6 space-y-4 text-left">
                <p className="text-sm text-foreground leading-relaxed">
                  Este diagnóstico es personal — mide tus habilidades reales, no las de tu empresa.
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Son 12 preguntas adaptadas a tu rol y toman aproximadamente 5 minutos.
                </p>

                <div className="border-t border-border pt-4 space-y-3">
                  <p className="text-sm font-medium text-foreground">¿Tu empresa ya usa BeTek Radar IA?</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Si tu área de RRHH o tu jefe te envió un link de invitación, ábrelo directamente — tu resultado quedará guardado automáticamente en el sistema de tu empresa.
                  </p>
                  <p className="text-xs text-muted-foreground">Si ya tienes ese link, pégalo aquí:</p>
                  <div className="flex gap-2">
                    <Input
                      value={introLinkInput}
                      onChange={e => setIntroLinkInput(e.target.value)}
                      placeholder="Pégalo aquí..."
                      className="flex-1 text-sm"
                    />
                    <Button size="sm" onClick={handleIntroLinkGo} disabled={!introLinkInput.trim()}>
                      Ir ›
                    </Button>
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    ¿No tienes link de invitación? No hay problema — puedes hacer el diagnóstico igual. Tu resultado será visible al finalizar, pero no quedará guardado en ninguna empresa.
                  </p>
                </div>
              </div>
            )}

            {!tokenError && (
              <div className="text-center">
                <Button size="lg" onClick={() => setPhase(hasToken ? 'identity' : 'rol')} className="px-8">
                  Comenzar diagnóstico ›
                </Button>
                <p className="text-sm text-muted-foreground mt-4">
                  Si eres líder y quieres diagnosticar tu organización completa →{' '}
                  <Link to="/diagnostico" className="text-primary hover:underline">
                    Diagnóstico organizacional
                  </Link>
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: IDENTITY (shared link only) ═══════════════
  if (phase === 'identity') {
    const handleIdentitySubmit = async () => {
      if (!identityData.nombre.trim() || !identityData.email.trim()) {
        setIdentityError('Nombre y correo son obligatorios.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identityData.email.trim())) {
        setIdentityError('Ingresa un correo válido.');
        return;
      }
      setIdentityChecking(true);
      setIdentityError('');

      // Check if email already has a diagnostic for this empresa
      if (tokenEmpresaId) {
        // Check diagnosticos_ind for completed diagnostic
        const { data: existingDiagData } = await supabase
          .from('diagnosticos_ind')
          .select('id, completado_en')
          .eq('empresa_id', tokenEmpresaId)
          .eq('area', identityData.email.trim())
          .maybeSingle();

        // Also check invitaciones
        const { data: existingInv } = await supabase
          .from('invitaciones')
          .select('id, usada')
          .eq('email', identityData.email.trim())
          .eq('empresa_id', tokenEmpresaId)
          .maybeSingle();

        if (existingInv) {
          if (existingInv.usada) {
            setExistingDiag({ hasExisting: true, completed: true, email: identityData.email.trim() });
            setIdentityChecking(false);
            return;
          } else {
            // Invitation exists but not used — reuse it
            setCreatedInvitacionId(existingInv.id);
            // Update name/area on existing invitation
            await supabase.from('invitaciones').update({
              nombre: identityData.nombre.trim(),
              area: identityData.area.trim() || null,
            } as never).eq('id', existingInv.id);
            setIdentityChecking(false);
            setPhase('rol');
            return;
          }
        }
      }

      // Create invitation record for tracking
      if (tokenEmpresaId) {
        const { data: newInv } = await supabase.from('invitaciones').insert([{
          empresa_id: tokenEmpresaId,
          email: identityData.email.trim(),
          nombre: identityData.nombre.trim(),
          area: identityData.area.trim() || null,
          usada: false,
        } as any]).select('id').maybeSingle();
        if (newInv?.id) {
          setCreatedInvitacionId(newInv.id);
        }
      }

      setIdentityChecking(false);
      setPhase('rol');
    };

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button onClick={() => setPhase('intro')} className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico personal IA</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full">
            <div className="text-center mb-8">
              <span className="text-4xl mb-4 block">👋</span>
              <h1 className="font-heading text-2xl font-extrabold text-foreground mb-3">
                Antes de empezar, ¿quién eres?
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {empresaNombre
                  ? `${empresaNombre} necesita saber que eres tú para guardar tu resultado correctamente.`
                  : 'Tu empresa necesita saber que eres tú para guardar tu resultado correctamente.'}
              </p>
            </div>

            {existingDiag && (
              <div className="rounded-lg border p-5 mb-6 space-y-3" style={{ borderColor: '#F9B32A', backgroundColor: 'rgba(249,179,42,0.08)' }}>
                <p className="text-sm text-foreground font-medium">
                  {existingDiag.completed
                    ? 'Ya completaste el diagnóstico con este correo.'
                    : 'Ya tienes un diagnóstico en progreso con este correo.'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {existingDiag.completed
                    ? '¿Quieres ver tu resultado anterior o hacer uno nuevo?'
                    : '¿Quieres continuarlo o empezar de nuevo?'}
                </p>
                <div className="flex gap-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setExistingDiag(null);
                      setPhase('rol');
                    }}
                  >
                    {existingDiag.completed ? 'Hacer uno nuevo' : 'Empezar de nuevo'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (existingDiag.completed) {
                        toast({ title: 'Contacta a tu empresa para ver resultados anteriores.' });
                      } else {
                        toast({ title: 'Puedes continuar con el diagnóstico.' });
                        setPhase('rol');
                      }
                      setExistingDiag(null);
                    }}
                  >
                    {existingDiag.completed ? 'Ver resultado anterior' : 'Continuar'}
                  </Button>
                </div>
              </div>
            )}

            {!existingDiag && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Nombre completo *</label>
                  <Input
                    value={identityData.nombre}
                    onChange={e => setIdentityData(d => ({ ...d, nombre: e.target.value }))}
                    placeholder="Tu nombre completo"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Correo corporativo *</label>
                  <Input
                    type="email"
                    value={identityData.email}
                    onChange={e => setIdentityData(d => ({ ...d, email: e.target.value }))}
                    placeholder="tu@empresa.com"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Área / Departamento</label>
                  <Input
                    value={identityData.area}
                    onChange={e => setIdentityData(d => ({ ...d, area: e.target.value }))}
                    placeholder="Ej: Marketing, Operaciones, TI..."
                  />
                </div>

                {identityError && (
                  <p className="text-sm text-destructive">{identityError}</p>
                )}

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleIdentitySubmit}
                  disabled={identityChecking}
                >
                  {identityChecking ? 'Verificando...' : 'Continuar con el diagnóstico ›'}
                </Button>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: ROL SELECTION ═══════════════
  if (phase === 'rol') {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button onClick={() => setPhase('intro')} className="text-muted-foreground hover:text-foreground transition-colors text-sm">← Atrás</button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Diagnóstico personal IA</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-2xl w-full">
            <div className="text-center mb-10">
              <h1 className="font-heading text-3xl font-extrabold text-foreground mb-3">
                ¿Cuál es tu tipo de rol?
              </h1>
              <p className="text-muted-foreground">
                Esto determina qué dimensiones evaluaremos. No es una pregunta evaluativa.
              </p>
            </div>

            <div className="grid gap-4">
              {(Object.entries(ROLES_INFO) as [TipoRol, typeof ROLES_INFO[TipoRol]][]).map(([key, info]) => {
                const totalPreguntas = getPreguntasParaRol(key).length;
                return (
                  <button
                    key={key}
                    onClick={() => handleSelectRol(key)}
                    className="flex items-start gap-4 p-5 rounded-lg bg-card border border-border hover:border-primary/40 transition-all text-left group"
                  >
                    <span className="text-3xl mt-0.5">{info.emoji}</span>
                    <div className="flex-1">
                      <h3 className="font-heading font-bold text-foreground group-hover:text-primary transition-colors">
                        {info.titulo}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">{info.descripcion}</p>
                      <span className="text-xs text-muted-foreground mt-2 inline-block">
                        {totalPreguntas} preguntas • ~{Math.ceil(totalPreguntas * 0.7)} minutos
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: PREGUNTAS ═══════════════
  if (phase === 'preguntas') {
    const pregunta = preguntas[currentQ];
    const dimInfo = DIMENSIONES_IND.find(d => d.id === pregunta.dimension);
    const progress = ((currentQ) / preguntas.length) * 100;
    const isPromptQ = pregunta.isPrompt === true;
    const promptWordCount = promptText.trim().split(/\s+/).filter(w => w.length > 0).length;
    const canEvaluate = promptWordCount >= 15;

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="h-1 bg-card">
          <div className="h-full bg-primary transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>

        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentQ > 0 ? (
                <button onClick={() => { setCurrentQ(c => c - 1); setPromptEval(null); }} className="text-sm text-muted-foreground hover:text-foreground transition-colors">← Anterior</button>
              ) : (
                <button onClick={() => setPhase('rol')} className="text-sm text-muted-foreground hover:text-foreground transition-colors">← Cambiar rol</button>
              )}
            </div>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">{currentQ + 1} / {preguntas.length}</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-8">
          <div className="max-w-2xl w-full">
            {currentQ === 0 && (
              <p className="text-sm text-muted-foreground mb-4 italic">
                Responde pensando en tu trabajo del día a día, no en cómo funciona la empresa en general.
              </p>
            )}
            <div className="flex items-center gap-2 mb-6">
              <span className="text-lg">{dimInfo?.icono}</span>
              <span className="text-xs font-medium text-primary uppercase tracking-wider">
                {dimInfo?.nombre}{isPromptQ ? ' · Prompt engineering aplicado' : ''}
              </span>
            </div>

            {isPromptQ ? (
              <>
                {/* Special prompt question */}
                <div className="rounded-lg border-2 border-accent/30 bg-accent/5 p-4 mb-6">
                  <p className="font-heading font-bold text-accent text-sm">
                    ✨ Ahora una pregunta diferente — pon en práctica lo que sabes
                  </p>
                </div>

                <h2 className="font-heading text-xl md:text-2xl font-bold text-foreground mb-2">
                  {pregunta.pregunta}
                </h2>

                {pregunta.contexto && (
                  <div className="rounded-lg border border-border bg-card p-4 mb-4">
                    <p className="text-sm text-foreground font-medium italic leading-relaxed">{pregunta.contexto}</p>
                  </div>
                )}

                {pregunta.instruccion && (
                  <p className="text-xs text-muted-foreground mb-4">{pregunta.instruccion}</p>
                )}

                <textarea
                  className="w-full h-36 rounded-lg border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                  placeholder="Escribe aquí tu prompt..."
                  value={promptText}
                  onChange={e => setPromptText(e.target.value)}
                  disabled={!!promptEval}
                />

                <div className="flex items-center justify-between mt-2 mb-4">
                  <span className={`text-xs ${promptWordCount >= 15 ? 'text-success' : 'text-muted-foreground'}`}>
                    {promptWordCount} palabras
                  </span>
                  {promptWordCount > 0 && promptWordCount < 15 && (
                    <span className="text-xs text-muted-foreground">Mínimo 15 palabras</span>
                  )}
                </div>

                {!promptEval && (
                  <Button
                    className="w-full"
                    disabled={!canEvaluate}
                    style={{ opacity: canEvaluate ? 1 : 0.35 }}
                    onClick={handlePromptEvaluate}
                  >
                    Evaluar mi prompt ›
                  </Button>
                )}

                {/* Prompt feedback */}
                {promptEval && (
                  <div className="mt-6 rounded-lg border border-border bg-card p-6 space-y-4 animate-in fade-in duration-500">
                    <div className="space-y-2">
                      {PROMPT_CRITERIOS_LABELS.map(c => {
                        const val = promptEval.criterios[c.key as keyof typeof promptEval.criterios];
                        return (
                          <div key={c.key} className="flex items-center gap-2 text-sm">
                            <span className={val ? 'text-success' : 'text-destructive'}>
                              {val ? '✓' : '✗'}
                            </span>
                            <span className={val ? 'text-foreground' : 'text-muted-foreground'}>{c.label}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className={`rounded-lg p-4 ${
                      promptEval.score === 0 ? 'bg-destructive/10 border border-destructive/20' :
                      promptEval.score === 1 ? 'bg-warning/10 border border-warning/20' :
                      promptEval.score === 2 ? 'bg-primary/10 border border-primary/20' :
                      'bg-success/10 border border-success/20'
                    }`}>
                      <h4 className="font-heading font-bold text-foreground text-sm mb-1">
                        {PROMPT_NIVELES[promptEval.score].nivel}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {PROMPT_NIVELES[promptEval.score].mensaje}
                      </p>
                    </div>

                    <div className="flex gap-3">
                      {promptAttempts < 3 ? (
                        <Button variant="outline" className="flex-1" onClick={handlePromptRetry}>
                          Intentar de nuevo
                        </Button>
                      ) : (
                        <p className="flex-1 text-xs text-muted-foreground self-center">
                          Continuemos — tu resultado ya está registrado.
                        </p>
                      )}
                      <Button className="flex-1" onClick={handlePromptContinue}>
                        Continuar el diagnóstico ›
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Standard question rendering */}
                {pregunta.contexto && (
                  <p className="text-muted-foreground italic mb-4 text-sm leading-relaxed">{pregunta.contexto}</p>
                )}

                <h2 className="font-heading text-xl md:text-2xl font-bold text-foreground mb-2">{pregunta.pregunta}</h2>

                {pregunta.instruccion && (
                  <p className="text-xs text-muted-foreground mb-6">{pregunta.instruccion}</p>
                )}

                {pregunta.tipo === 'A' && pregunta.pregunta.includes('últimos 3 meses') && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium mb-6">
                    📅 Últimos 3 meses
                  </div>
                )}

                {!pregunta.instruccion && !pregunta.contexto && <div className="mb-6" />}

                <div className="grid gap-3 mt-4">
                  {pregunta.opciones.map((opcion, idx) => {
                    const isSelected = respuestas[pregunta.id] === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(idx)}
                        className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                          isSelected
                            ? 'border-primary bg-primary/10 text-foreground'
                            : 'border-border bg-card hover:border-primary/30 text-foreground/90 hover:text-foreground'
                        }`}
                      >
                        <span className="text-sm leading-relaxed">{opcion}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }



  // ═══════════════ PHASE: RESULTADO ═══════════════
  if (!resultados || !rol) return null;

  const { scores, nivel, alertas } = resultados;
  const activeDims = DIMENSIONES_IND.filter(d => d.roles.includes(rol));
  const radarData = activeDims.map(d => ({
    dimension: d.id,
    label: d.nombre,
    value: scores.dimensiones[d.id] ?? 0,
  }));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <span className="text-sm text-muted-foreground">
            {ROLES_INFO[rol].emoji} {ROLES_INFO[rol].titulo}
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-10">
        {/* Score hero */}
        <div className="text-center">
          <h2 className="font-heading text-2xl font-extrabold text-foreground mb-6">Tu Perfil de Preparación para la IA</h2>
          <ScoreRing score={scores.overall} size={160} />
          <div className="mt-4">
            <span className="text-3xl mr-2">{nivel.emoji}</span>
            <h2 className={`font-heading text-2xl font-extrabold inline ${nivel.color}`}>
              {nivel.nivel}
            </h2>
          </div>
          <p className="text-muted-foreground mt-2 max-w-lg mx-auto">{nivel.mensaje}</p>

          {/* Urgency message by level */}
          <div className="mt-4 max-w-lg mx-auto rounded-lg border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm text-foreground/90 leading-relaxed">
              {scores.overall <= 30
                ? 'El 67% de los trabajadores en tu sector ya está usando IA en su día a día. Hay una brecha concreta que cerrar — y BeTek tiene los programas para hacerlo.'
                : scores.overall <= 55
                ? 'Estás por encima del promedio, pero el 44% de las habilidades actuales quedarán obsoletas en 5 años (WEF, 2025). El momento de profundizar es ahora.'
                : scores.overall <= 75
                ? 'Tienes un perfil sólido. El siguiente nivel es convertirte en referente de IA en tu equipo — y multiplicar ese conocimiento.'
                : 'Estás entre el 20% más preparado del mercado laboral para la era de la IA. ¿Tu empresa sabe lo que tiene en ti?'}
            </p>
          </div>
        </div>

        {/* Share section — right after score */}
        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="font-heading font-bold text-foreground mb-1">¿Cómo te fue? Cuéntale a tu red</h3>
          <p className="text-sm text-muted-foreground mb-4">El 78% de los reclutadores busca activamente perfiles con habilidades en IA. Compártelo.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              className="flex-1 text-white font-semibold text-base py-3"
              style={{ backgroundColor: '#0A66C2' }}
              onClick={() => {
                const urlDiag = `${window.location.origin}/diagnostico-individual`;
                const textos: Record<string, string> = {
                  iniciando: `Acabo de hacer el diagnóstico de preparación para la IA de BeTek Radar — y el resultado me sorprendió.\n\nMi score: ${scores.overall}/100 — Nivel: Iniciando 🌱\n\nHay brechas concretas que cerrar, y prefiero saberlo ahora que cuando sea tarde.\n\n¿Ya sabes cuál es tu nivel de preparación para la IA? El diagnóstico es gratuito:\n${urlDiag}\n\n#FuturoDelTrabajo #InteligenciaArtificial #HabilidadesDigitales #BeTekRadar`,
                  explorando: `El 44% de las habilidades laborales actuales quedarán obsoletas en 5 años (WEF, 2025).\n\nAcabo de medir mi preparación para la IA con BeTek Radar:\n\nMi score: ${scores.overall}/100 — Nivel: Explorando ⚡\n\nTengo bases sólidas, pero hay espacio para crecer. Lo importante es saber exactamente dónde.\n\n¿Cuál es tu nivel? Diagnóstico gratuito:\n${urlDiag}\n\n#FuturoDelTrabajo #InteligenciaArtificial #HabilidadesDigitales #BeTekRadar`,
                  aplicando: `La IA ya hace parte de mi trabajo diario — pero quería saber qué tan bien lo estoy haciendo.\n\nBeTek Radar me dio la respuesta:\n\nMi score: ${scores.overall}/100 — Nivel: Aplicando 🎯\n\nEstoy por encima del promedio, pero el siguiente nivel es ser referente en mi equipo.\n\n¿Ya mediste el tuyo? Es gratis:\n${urlDiag}\n\n#FuturoDelTrabajo #InteligenciaArtificial #HabilidadesDigitales #BeTekRadar`,
                  referente: `Acabo de confirmar algo que sentía pero no había medido:\n\nBeTek Radar IA: ${scores.overall}/100 — Referente 🚀\n\nEstoy entre el 20% más preparado del mercado laboral para trabajar con IA.\n\nSi quieres saber dónde estás tú, el diagnóstico es gratuito:\n${urlDiag}\n\n¿Tu empresa sabe el nivel de preparación de su equipo? Eso ya tiene solución también.\n\n#FuturoDelTrabajo #InteligenciaArtificial #HabilidadesDigitales #BeTekRadar`,
                };
                const nivelKey = scores.overall <= 30 ? 'iniciando' : scores.overall <= 55 ? 'explorando' : scores.overall <= 75 ? 'aplicando' : 'referente';
                const texto = textos[nivelKey];
                navigator.clipboard.writeText(texto).then(() => {
                  toast({
                    title: "✓ Texto copiado al portapapeles",
                    description: "Solo pégalo en LinkedIn con Ctrl+V (o Cmd+V en Mac)",
                    duration: 10000,
                  });
                });
                window.open('https://www.linkedin.com/feed/', '_blank');
              }}
            >
              💼 Publicar en LinkedIn
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                const msg = encodeURIComponent(
                  `Mira qué interesante — hice este diagnóstico de IA y me salió ${nivel.nivel} con ${scores.overall}/100. Tú también puedes hacerlo gratis: ${window.location.origin}/diagnostico-individual`
                );
                window.open(`https://wa.me/?text=${msg}`, '_blank');
              }}
            >
              💬 WhatsApp
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                const url = `${window.location.origin}/diagnostico-individual`;
                navigator.clipboard.writeText(`Mi score de preparación para la IA: ${scores.overall}/100 — nivel ${nivel.nivel}. Haz el tuyo gratis: ${url}`);
                toast({ title: '✅ Copiado al portapapeles' });
              }}
            >
              🔗 Copiar link
            </Button>
          </div>
        </div>

        {/* Radar */}
        <div className="bg-card rounded-lg border border-border p-6">
          <h3 className="font-heading font-bold text-foreground mb-4">Tu radar de preparación para la IA</h3>
          <RadarChartInd data={radarData} />
        </div>

        {/* How do you compare section */}
        {!savedToCompany && (
          <div className="rounded-lg border border-border bg-card p-6 space-y-4">
            <h3 className="font-heading text-lg font-bold text-foreground">¿Cómo estás vs tu equipo?</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Tu resultado es solo una parte del panorama. Las empresas que más crecen son las que conocen el nivel real de todo su equipo — no solo el de uno.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Si tu empresa aún no usa BeTek Radar IA, puedes ser tú quien lo proponga.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  const msg = encodeURIComponent(
                    `Hola, acabo de hacer el diagnóstico de preparación para la IA de BeTek Radar y obtuve un score de ${scores.overall}/100 — nivel ${nivel.nivel}.\n\n¿Sabías que podemos ver el nivel de todo el equipo y compararlo? Es gratis para empezar. Mira esto: ${window.location.origin}`
                  );
                  window.open(`https://wa.me/?text=${msg}`, '_blank');
                }}
              >
                📱 Compartir mi resultado con mi RRHH ›
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  const section = document.getElementById('referido-section');
                  section?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                🏢 Quiero que BeTek contacte a mi empresa
              </Button>
            </div>
          </div>
        )}

        {/* Alertas */}
        {alertas.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-heading font-bold text-foreground">Insights de tu perfil</h3>
            {alertas.map((alerta, i) => (
              <div
                key={i}
                className={`flex gap-3 p-4 rounded-lg border ${
                  alerta.tipo === 'equilibrado'
                    ? 'border-success/30 bg-success/5'
                    : alerta.tipo === 'brecha-ka'
                    ? 'border-warning/30 bg-warning/5'
                    : 'border-primary/30 bg-primary/5'
                }`}
              >
                <span className="text-lg shrink-0">{alerta.icono}</span>
                <p className="text-sm text-foreground/90">{alerta.mensaje}</p>
              </div>
            ))}
          </div>
        )}

        {/* Dimensions */}
        <div>
          <h3 className="font-heading font-bold text-foreground mb-4">Detalle por dimensión</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {activeDims.map(dim => {
              const dimScore = scores.dimensiones[dim.id] ?? 0;
              const dimNivel = getNivelInd(dimScore);
              return (
                <div key={dim.id} className="bg-card rounded-lg border border-border p-4 card-accent-top">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-heading font-bold text-sm text-foreground">{dim.icono} {dim.nombre}</h4>
                    <span className={`text-sm font-bold ${dimNivel.color}`}>{dimScore}%</span>
                  </div>
                  <div className="h-2 bg-card-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${dimScore}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{dimNivel.emoji} {dimNivel.nivel}</p>
                  {dim.id === 'DIA' && promptData && (
                    <p className="text-xs text-accent mt-1">✨ Nivel de prompt engineering: {getPromptNivelLabel(promptData.score)}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* KSA breakdown */}
        <div>
          <h3 className="font-heading font-bold text-foreground mb-4">Desglose K·S·A por dimensión</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {activeDims.map(dim => {
              const K = respuestas[`${dim.id}-K`] ?? 0;
              const S = respuestas[`${dim.id}-S`] ?? 0;
              const A = respuestas[`${dim.id}-A`] ?? 0;
              const P = dim.id === 'DIA' ? (respuestas[`${dim.id}-P`] ?? 0) : null;
              const items = dim.id === 'DIA'
                ? [
                    { label: 'Conocimiento', value: K, weight: '20%', max: 3 },
                    { label: 'Prompt', value: P ?? 0, weight: '30%', max: 3 },
                    { label: 'Habilidad', value: S, weight: '35%', max: 3 },
                    { label: 'Actitud', value: A, weight: '15%', max: 3 },
                  ]
                : [
                    { label: 'Conocimiento', value: K, weight: '25%', max: 3 },
                    { label: 'Habilidad', value: S, weight: '50%', max: 3 },
                    { label: 'Actitud', value: A, weight: '25%', max: 3 },
                  ];
              return (
                <div key={dim.id} className="bg-card rounded-lg border border-border p-4">
                  <h4 className="font-heading font-bold text-sm text-foreground mb-3">{dim.icono} {dim.nombre}</h4>
                  <div className="space-y-2">
                    {items.map(item => (
                      <div key={item.label} className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-24">{item.label} <span className="opacity-50">({item.weight})</span></span>
                        <div className="flex-1 h-2 bg-card-secondary rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(item.value / item.max) * 100}%` }} />
                        </div>
                        <span className="text-xs font-medium text-foreground w-6 text-right">{item.value}/{item.max}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ═══════════════ SECCIÓN A — Cursos recomendados ═══════════════ */}
        {(() => {
          // Map individual dims to program dims for recommendations
          const dimMapping: Record<string, string[]> = {
            HDB: ['C', 'F'], DIA: ['D', 'I'], ADP: ['F', 'C'],
            LID: ['L', 'C'], TEC: ['T', 'I'],
          };
          const weakDims = [...activeDims]
            .sort((a, b) => (scores.dimensiones[a.id] ?? 0) - (scores.dimensiones[b.id] ?? 0))
            .slice(0, 2);
          const targetProgramDims = weakDims.flatMap(d => dimMapping[d.id] || []);
          const recommended = PROGRAMAS
            .filter(p => p.dims.some(d => targetProgramDims.includes(d)))
            .slice(0, 3);

          return recommended.length > 0 ? (
            <div className="space-y-4">
              <h3 className="font-heading text-xl font-bold text-foreground">🎓 Estos programas cierran tus brechas</h3>
              <div className="grid gap-3">
                {recommended.map(prog => {
                  const impactDim = weakDims.find(d => (dimMapping[d.id] || []).some(pd => prog.dims.includes(pd)));
                  return (
                    <div key={prog.id} className="rounded-lg border border-border bg-card p-4 flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="font-heading font-bold text-sm text-foreground">{prog.nombre}</h4>
                        {impactDim && (
                          <p className="text-xs text-primary mt-1">Impacta: {impactDim.nombre}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          Disponible en {prog.duraciones.join('/')}&nbsp;horas
                        </p>
                      </div>
                      <a href={`/cursos?programa=${prog.id}`} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline">Ver más ›</Button>
                      </a>
                    </div>
                  );
                })}
              </div>
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-2">¿Le interesa formar a todo su equipo?</p>
                <a href="/cursos" target="_blank" rel="noopener noreferrer">
                  <Button variant="outline">Ver catálogo completo ›</Button>
                </a>
              </div>
            </div>
          ) : null;
        })()}

        {/* ═══════════════ SECCIÓN B — Habla con tu empresa ═══════════════ */}
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-6 space-y-4">
          <h3 className="font-heading text-lg font-bold text-foreground">
            ¿Quieres que tu empresa actúe sobre estos resultados?
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Comparte tu diagnóstico con tu área de RRHH o con tu jefe directo. Ellos pueden ver el nivel de todo el equipo y contratar formación BeTek para cerrar las brechas.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                const msg = encodeURIComponent(
                  `Hola,\n\nAcabo de hacer el diagnóstico de preparación para la IA de BeTek Radar y obtuve ${scores.overall}/100 — nivel ${nivel.nivel}.\n\nVi que hay programas de formación que podrían ayudar a todo el equipo. ¿Lo revisamos?\n\nMás info: ${window.location.origin}`
                );
                window.open(`https://wa.me/?text=${msg}`, '_blank');
              }}
            >
              📱 Compartir con mi RRHH por WhatsApp ›
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                const section = document.getElementById('referido-section');
                section?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              🏢 Quiero que BeTek contacte a mi empresa
            </Button>
          </div>
        </div>

        {/* ═══════════════ "QUÉ SIGUE" SECTION (Route A only) ═══════════════ */}
        {!savedToCompany && (
          <div id="referido-section">
          <QueSigueSection
            linkInput={linkInput}
            setLinkInput={setLinkInput}
            linkError={linkError}
            setLinkError={setLinkError}
            linkSaving={linkSaving}
            handleLinkSubmit={handleLinkSubmit}
            getWhatsAppUrl={getWhatsAppUrl}
            getMailtoUrl={getMailtoUrl}
            resultados={resultados}
            rol={rol}
            respuestas={respuestas}
          />
          </div>
        )}

        {savedToCompany && (
          <div className="rounded-lg border border-success/30 bg-success/5 p-6 text-center">
            <span className="text-3xl mb-3 block">✅</span>
            <h3 className="font-heading text-lg font-bold text-foreground mb-2">¡Tu diagnóstico está guardado!</h3>
            <p className="text-sm text-muted-foreground">
              Tu resultado está vinculado a tu empresa. El administrador puede verlo en el dashboard.
            </p>
          </div>
        )}

        {/* old share section removed — now above radar */}

        {/* Repeat or go home */}
        <div className="text-center pb-8">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button onClick={() => { setPhase('intro'); setRespuestas({}); setCurrentQ(0); setRol(null); setSavedToCompany(false); }}>
              Repetir diagnóstico
            </Button>
            <Link to="/">
              <Button variant="outline">Volver al inicio</Button>
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-border px-6 py-4 text-center">
        <p className="text-xs text-muted-foreground">
          BeTek Radar IA — Un producto de <a href="https://betek.la" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">BeTek</a> • Grupo Makaia
        </p>
      </footer>
    </div>
  );
}
