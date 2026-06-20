import { useState, useMemo, useEffect, useRef } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { trackEvento } from '@/lib/tracking';
import { Link, useSearchParams, useParams, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { MainNav } from '@/components/MainNav';
import { UserMenu } from '@/components/UserMenu';
import { PROGRAMAS } from '@/data/programas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScoreRing } from '@/components/ScoreRing';
import { Checkbox } from '@/components/ui/checkbox';
import { Linkedin, Link as LinkIcon, Download } from 'lucide-react';
import logoBetekWhite from '@/assets/logo-betek-white.png';
import { Radar, RadarChart as RechartsRadar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';
import {
  DIMENSIONES_IND,
  PREGUNTAS_PERFIL,
  PREGUNTAS_DIAG,
  LIKERT_LABELS,
  calcularScoresInd,
  getNivelInd,
  detectarAlertas,
} from '@/data/diagnostico-individual';
import type { PreguntaPerfil } from '@/data/diagnostico-individual';
import { supabase } from '@/integrations/supabase/client';
import { RECOMENDACIONES_INDIVIDUAL, getNivelDimension, getDimensionKey } from '@/data/recomendacionesIndividual';

import { getPlan } from '@/data/planes';
import { safeErrorMessage, logError } from '@/lib/safe-error';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@supabase/supabase-js';
import { EmailDomainMatchBanner } from '@/components/EmailDomainMatchBanner';
import { BadgeCard } from '@/components/BadgeCard';
import html2canvas from 'html2canvas';
import { trackGA, markDiagnosticoStart, getElapsedSeconds } from '@/lib/gtag';

// Header global compartido por todas las fases del diagnóstico individual
function DiagHeader({ leftSlot }: { leftSlot?: React.ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [empresaInfo, setEmpresaInfo] = useState({ nombre: '', planNombre: '', planSlug: '' });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        setUserEmail(session.user.email || '');
        supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single()
          .then(({ data }) => {
            setUserName(data?.nombre || session.user!.email || '');
            if (data?.empresa_id) {
              supabase.from('empresas').select('nombre, plan').eq('id', data.empresa_id).single()
                .then(({ data: emp }) => {
                  if (emp) {
                    const plan = getPlan(emp.plan || 'free');
                    setEmpresaInfo({ nombre: emp.nombre, planNombre: plan.nombre, planSlug: emp.plan || 'free' });
                  }
                });
            }
          });
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <header className="border-b border-border px-6 py-4 sticky top-0 z-50 bg-background/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo size="md" linkTo="/" />
          {leftSlot}
        </div>
        <div className="hidden md:block">
          <MainNav active="diagnosticos" planesHref="/#planes" />
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <UserMenu userName={userName} userEmail={userEmail} empresaNombre={empresaInfo.nombre} planNombre={empresaInfo.planNombre} planSlug={empresaInfo.planSlug} />
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')} className="hidden sm:inline-flex">Iniciar sesión</Button>
              <Button size="sm" onClick={() => navigate('/registro')}>Crear cuenta</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}


function RadarChartInd({ data }: { data: { dimension: string; label: string; value: number }[] }) {
  const chartData = data.map(d => ({ dimension: d.label, score: d.value, fullMark: 100 }));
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

// ═══════════════ SHARE CARD ═══════════════
function ResultadoShareCard({
  textoResultado,
  textoInvitar,
  score,
  nivel,
  fortaleza,
  onDownloadAndShare,
}: {
  textoResultado: string;
  textoInvitar: string;
  score: number;
  nivel: string;
  fortaleza: string;
  onDownloadAndShare: () => void;
}) {
  const { toast } = useToast();

  const compartirEnLinkedIn = async (texto: string) => {
    trackGA('compartir_linkedin', { nivel, score });

    // Intento 1: Web Share API con imagen (móvil)
    try {
      const el = document.getElementById('badge-card');
      if (el && typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
        const canvas = await html2canvas(el, {
          backgroundColor: '#0D0D1A',
          scale: 2,
          useCORS: true,
          logging: false,
        });
        const blob: Blob | null = await new Promise((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png'),
        );
        if (blob) {
          const file = new File([blob], 'tarjeta-competencias.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], text: texto });
            return;
          }
        }
      }
    } catch {
      // si el usuario cancela o falla, caemos al fallback de LinkedIn
    }

    // Fallback desktop: copiar texto + abrir LinkedIn
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // ignore clipboard errors
    }
    window.open(
      `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(texto)}`,
      '_blank',
      'noopener,noreferrer',
    );
    toast({
      title: 'Texto copiado — pégalo en tu post de LinkedIn 📋',
      description: 'Descarga tu tarjeta y adjúntala al publicar para mayor impacto.',
    });
  };

  const compartirEnWhatsapp = (texto: string) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener,noreferrer');
  };

  const compartirResultadoEsPrimario = score >= 50;

  const ModoCompartirResultado = ({ primary }: { primary: boolean }) => (
    <div className={primary ? '' : 'opacity-90'}>
      <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
        {primary ? 'Compartir mi resultado' : 'O comparte tu resultado'}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <Button
          variant={primary ? 'default' : 'outline'}
          size={primary ? 'lg' : 'default'}
          onClick={() => compartirEnLinkedIn(textoResultado)}
        >
          Compartir en LinkedIn
        </Button>
        <Button
          variant="outline"
          size={primary ? 'lg' : 'default'}
          onClick={() => compartirEnWhatsapp(textoResultado)}
        >
          Compartir en WhatsApp
        </Button>
      </div>
    </div>
  );

  const ModoInvitarRed = ({ primary }: { primary: boolean }) => (
    <div className={primary ? '' : 'opacity-90'}>
      <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
        {primary ? 'Invitar a mi red' : 'O invita a tu red'}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <Button
          variant={primary ? 'default' : 'outline'}
          size={primary ? 'lg' : 'default'}
          onClick={() => compartirEnLinkedIn(textoInvitar)}
        >
          Compartir en LinkedIn
        </Button>
        <Button
          variant="outline"
          size={primary ? 'lg' : 'default'}
          onClick={() => compartirEnWhatsapp(textoInvitar)}
        >
          Compartir en WhatsApp
        </Button>
      </div>
    </div>
  );

  return (
    <div className="rounded-xl border border-border p-6">
      <h2 className="text-lg font-semibold text-foreground">¿Lo compartes en LinkedIn?</h2>
      <p className="text-sm text-muted-foreground mt-2">
        Tu nivel es <strong className="text-foreground">{nivel}</strong>. Tu fortaleza:{' '}
        <strong className="text-foreground">{fortaleza}</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-1">
        Reta a tu red a descubrir su nivel de AI Fluency
      </p>

      <div className="mt-4 space-y-4">
        {compartirResultadoEsPrimario ? (
          <>
            <ModoCompartirResultado primary />
            <ModoInvitarRed primary={false} />
          </>
        ) : (
          <>
            <ModoInvitarRed primary />
            <ModoCompartirResultado primary={false} />
          </>
        )}
      </div>

      <button
        type="button"
        onClick={onDownloadAndShare}
        className="mt-4 text-xs text-primary hover:underline"
      >
        ↓ Descargar tarjeta de competencias
      </button>
    </div>
  );
}

function SimpleEmailCard({
  onSendEmail,
}: {
  onSendEmail: (identity: { nombre: string; email: string; area: string }) => Promise<void>;
}) {
  const { toast } = useToast();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const valid =
    nombre.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handle = async () => {
    if (!valid || state === 'sending') return;
    setState('sending');
    try {
      await onSendEmail({ nombre: nombre.trim(), email: email.trim(), area: '' });
      setState('sent');
      toast({ title: '✅ ¡Listo!', description: 'Te enviamos tu resultado a tu correo.' });
    } catch {
      setState('idle');
      toast({ title: 'Error al enviar', description: 'Intenta de nuevo en un momento.', variant: 'destructive' });
    }
  };

  if (state === 'sent') {
    return (
      <div className="rounded-xl border border-success/30 bg-success/5 p-6 text-center">
        <span className="text-3xl mb-2 block">✅</span>
        <p className="text-sm text-foreground font-medium">¡Enviado! Revisa {email}.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
      <h3 className="font-heading text-xl font-bold text-foreground mb-4 text-center">
        ¿Quieres recibir tu resultado por correo?
      </h3>
      <div className="space-y-3 max-w-md mx-auto">
        <div>
          <label className="text-xs text-muted-foreground">Nombre completo</label>
          <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" disabled={state === 'sending'} />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Correo electrónico</label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" disabled={state === 'sending'} />
        </div>
        <Button className="w-full" onClick={handle} disabled={!valid || state === 'sending'}>
          {state === 'sending' ? 'Enviando...' : 'Enviar'}
        </Button>
      </div>
    </div>
  );
}

function AccionesResultadoSection({
  onSendEmail,
  diagId,
  linkInput, setLinkInput, linkError, setLinkError, linkSaving, handleLinkSubmit,
  initialNombre = '',
  initialEmail = '',
  initialSent = false,
}: {
  onSendEmail: (identity: { nombre: string; email: string; area: string }) => Promise<void>;
  diagId: string | null;
  linkInput: string;
  setLinkInput: (v: string) => void;
  linkError: string;
  setLinkError: (v: string) => void;
  linkSaving: boolean;
  handleLinkSubmit: (identity: { nombre: string; email: string; area: string }) => void;
  initialNombre?: string;
  initialEmail?: string;
  initialSent?: boolean;
}) {
  const { toast } = useToast();

  // Option 1: email
  const [nombre, setNombre] = useState(initialNombre);
  const [email, setEmail] = useState(initialEmail);
  const [emailState, setEmailState] = useState<'idle' | 'sending' | 'sent'>(initialSent ? 'sent' : 'idle');
  const emailValid =
    nombre.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleEmailSubmit = async () => {
    if (!emailValid || emailState === 'sending') return;
    setEmailState('sending');
    try {
      await onSendEmail({ nombre: nombre.trim(), email: email.trim(), area: '' });
      setEmailState('sent');
      toast({ title: '✅ ¡Listo!', description: 'Te enviamos tu resultado a tu correo.' });
    } catch {
      setEmailState('idle');
      toast({ title: 'Error al enviar', description: 'Intenta de nuevo en un momento.', variant: 'destructive' });
    }
  };

  // Option 2: link to company (two-step: token → identity)
  const [linkStep, setLinkStep] = useState<'token' | 'identity'>('token');
  const [linkIdentity, setLinkIdentity] = useState({ nombre: '', email: '', area: '' });

  // Option 3 navigates to /registro

  return (
    <div className="rounded-2xl border-2 border-primary/40 bg-gradient-to-b from-primary/5 to-card p-6 md:p-10 shadow-[0_0_60px_-15px_hsl(var(--primary)/0.4)]">
      <div className="text-center mb-8">
        <h3 className="font-heading text-2xl md:text-3xl font-extrabold text-foreground mb-2">
          ¿Qué quieres hacer con tu resultado?
        </h3>
        <p className="text-sm text-muted-foreground">
          Tu diagnóstico no se guarda automáticamente. Elige cómo continuar.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {/* OPCIÓN 1 — Email */}
        <div className="rounded-xl border border-border bg-background/60 p-5 flex flex-col">
          <div className="mb-4">
            <span className="text-2xl block mb-2">📩</span>
            <h4 className="font-heading font-bold text-foreground mb-1">Recíbelo por correo</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Te enviamos una copia de tu resultado.
            </p>
          </div>

          {emailState === 'sent' ? (
            <div className="flex-1 flex flex-col justify-center text-center py-4">
              <span className="text-2xl block mb-2">✅</span>
              <p className="text-sm text-foreground font-medium">¡Enviado!</p>
              <p className="text-xs text-muted-foreground mt-1">Revisa {email}.</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1 flex flex-col">
              <div>
                <label className="text-xs text-muted-foreground">Nombre completo</label>
                <Input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Tu nombre"
                  disabled={emailState === 'sending'}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Correo electrónico</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  disabled={emailState === 'sending'}
                />
              </div>
              <div className="flex-1" />
              <Button
                className="w-full"
                onClick={handleEmailSubmit}
                disabled={!emailValid || emailState === 'sending'}
              >
                {emailState === 'sending' ? 'Enviando...' : 'Enviar resultado'}
              </Button>
            </div>
          )}
        </div>

        {/* OPCIÓN 2 — Vincular con empresa */}
        <div className="rounded-xl border border-border bg-background/60 p-5 flex flex-col">
          <div className="mb-4">
            <span className="text-2xl block mb-2">🔗</span>
            <h4 className="font-heading font-bold text-foreground mb-1">Vincúlalo con tu empresa</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Si tu empresa ya usa BeTek Radar IA, pega aquí tu link de invitación.
            </p>
          </div>

          {linkStep === 'token' && (
            <div className="space-y-3 flex-1 flex flex-col">
              <Input
                placeholder="Pega tu link o token aquí"
                value={linkInput}
                onChange={(e) => { setLinkInput(e.target.value); setLinkError(''); }}
              />
              {linkError && <p className="text-xs text-destructive">{linkError}</p>}
              <div className="flex-1" />
              <Button
                className="w-full"
                onClick={() => { if (linkInput.trim()) { setLinkError(''); setLinkStep('identity'); } }}
                disabled={!linkInput.trim()}
              >
                Vincular ›
              </Button>
            </div>
          )}

          {linkStep === 'identity' && (
            <div className="space-y-3 flex-1 flex flex-col">
              <p className="text-xs text-muted-foreground">
                Antes de guardar, dinos quién eres para que tu empresa identifique tu resultado.
              </p>
              <div>
                <label className="text-xs text-muted-foreground">Nombre completo *</label>
                <Input value={linkIdentity.nombre} onChange={(e) => setLinkIdentity((d) => ({ ...d, nombre: e.target.value }))} placeholder="Tu nombre completo" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Correo corporativo *</label>
                <Input type="email" value={linkIdentity.email} onChange={(e) => setLinkIdentity((d) => ({ ...d, email: e.target.value }))} placeholder="tu@empresa.com" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Área / Departamento *</label>
                <Input value={linkIdentity.area} onChange={(e) => setLinkIdentity((d) => ({ ...d, area: e.target.value }))} placeholder="Ej: Marketing, Ventas, TI" />
              </div>
              {linkError && <p className="text-xs text-destructive">{linkError}</p>}
              <Button
                className="w-full"
                onClick={() => {
                  const { nombre: n, email: em, area } = linkIdentity;
                  if (!n.trim() || !em.trim() || !area.trim()) {
                    setLinkError('Nombre, correo y área son obligatorios.');
                    return;
                  }
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.trim())) {
                    setLinkError('Ingresa un correo válido.');
                    return;
                  }
                  handleLinkSubmit({ nombre: n.trim(), email: em.trim(), area: area.trim() });
                }}
                disabled={linkSaving}
              >
                {linkSaving ? 'Guardando...' : 'Guardar mi diagnóstico ›'}
              </Button>
              <button
                className="text-xs text-muted-foreground hover:text-foreground text-center w-full"
                onClick={() => { setLinkStep('token'); setLinkError(''); }}
              >
                ← Volver
              </button>
            </div>
          )}
        </div>

        {/* OPCIÓN 3 — Mi empresa no está */}
        <div className="rounded-xl border border-border bg-background/60 p-5 flex flex-col">
          <div className="mb-4">
            <span className="text-2xl block mb-2">📱</span>
            <h4 className="font-heading font-bold text-foreground mb-1">Mi empresa no está en BeTek Radar IA</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Cuéntale a quien lidera RRHH o Transformación Digital en tu empresa.
            </p>
          </div>
          <div className="flex-1" />
          <Button
            className="w-full"
            onClick={() => { window.location.href = '/registro'; }}
          >
            Registrar mi empresa — gratis ›
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <EmailDomainMatchBanner email={email} diagId={diagId} />
      </div>
    </div>
  );
}

// ═══════════════ PROFILE QUESTION COMPONENT ═══════════════

function ProfileQuestion({
  pregunta,
  value,
  multiValue,
  onSingleChange,
  onMultiChange,
}: {
  pregunta: PreguntaPerfil;
  value: number | null;
  multiValue: number[];
  onSingleChange: (idx: number) => void;
  onMultiChange: (idx: number) => void;
}) {
  return (
    <div>
      <h2 className="font-heading text-xl md:text-2xl font-bold text-foreground mb-6">{pregunta.pregunta}</h2>
      {pregunta.tipo === 'multi' && (
        <p className="text-xs text-muted-foreground mb-4">Puedes seleccionar más de una opción</p>
      )}
      <div className="grid gap-3">
        {pregunta.opciones.map((opcion, idx) => {
          if (pregunta.tipo === 'single') {
            const isSelected = value === idx;
            return (
              <button
                key={idx}
                onClick={() => onSingleChange(idx)}
                className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                  isSelected
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-card hover:border-primary/30 text-foreground/90 hover:text-foreground'
                }`}
              >
                <span className="text-sm leading-relaxed">{opcion}</span>
              </button>
            );
          }
          const isChecked = multiValue.includes(idx);
          return (
            <button
              key={idx}
              onClick={() => onMultiChange(idx)}
              className={`flex items-center gap-3 text-left p-4 rounded-lg border transition-all duration-200 ${
                isChecked
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border bg-card hover:border-primary/30 text-foreground/90 hover:text-foreground'
              }`}
            >
              <Checkbox checked={isChecked} className="pointer-events-none" />
              <span className="text-sm leading-relaxed">{opcion}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════ MAIN PAGE ═══════════════

type Phase = 'intro' | 'gate' | 'identity' | 'perfil' | 'preguntas' | 'resultado';

export default function DiagnosticoIndividualPage() {
  const [searchParams] = useSearchParams();
  const { companyToken } = useParams<{ companyToken?: string }>();
  const token = searchParams.get('token') || companyToken || null;
  const [phase, setPhase] = useState<Phase>(() => {
    const saved = sessionStorage.getItem('diagnostico_individual');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.timestamp && Date.now() - parsed.timestamp < 24 * 60 * 60 * 1000) return 'resultado';
        else sessionStorage.removeItem('diagnostico_individual');
      } catch { /* ignore */ }
    }
    return 'intro';
  });
  const [currentQ, setCurrentQ] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>(() => {
    const saved = sessionStorage.getItem('diagnostico_individual');
    if (saved) { try { const p = JSON.parse(saved); if (p.timestamp && Date.now() - p.timestamp < 24*60*60*1000) return p.respuestas || {}; } catch {} }
    return {};
  });
  // Track scenario option index per question (scores can collide, so we can't infer from value)
  const [escenarioIdx, setEscenarioIdx] = useState<Record<string, number>>({});
  // Profile answers
  const [perfilRespuestas, setPerfilRespuestas] = useState<Record<string, number | number[]>>({});
  const [currentPerfilQ, setCurrentPerfilQ] = useState(0);
  
  const [saving, setSaving] = useState(false);
  const [savedToCompany, setSavedToCompany] = useState(false);
  const [tokenEmpresaId, setTokenEmpresaId] = useState<string | null>(null);
  const hasLinkedToCompany = useRef(false);
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkSaving, setLinkSaving] = useState(false);
  const { toast } = useToast();
  const diagCompletadoRef = useRef(false);
  const emailCapturedRef = useRef(false);

  // GA4: track step advancement across perfil + preguntas
  useEffect(() => {
    const totalPasos = PREGUNTAS_PERFIL.length + PREGUNTAS_DIAG.length;
    if (phase === 'perfil') {
      const pasoNumero = currentPerfilQ + 1;
      const q = PREGUNTAS_PERFIL[currentPerfilQ];
      trackGA('diagnostico_paso', {
        paso_numero: pasoNumero,
        paso_nombre: q?.id ? `perfil_${q.id}` : `perfil_${pasoNumero}`,
        total_pasos: totalPasos,
      });
    } else if (phase === 'preguntas') {
      const pasoNumero = PREGUNTAS_PERFIL.length + currentQ + 1;
      const q = PREGUNTAS_DIAG[currentQ];
      trackGA('diagnostico_paso', {
        paso_numero: pasoNumero,
        paso_nombre: q?.id ? `diag_${q.id}` : `diag_${pasoNumero}`,
        total_pasos: totalPasos,
      });
    } else if (phase === 'identity') {
      trackGA('diagnostico_paso', { paso_numero: 0, paso_nombre: 'identity', total_pasos: totalPasos });
    } else if (phase === 'resultado') {
      trackGA('reporte_visualizado', { tiempo_hasta_resultado_segundos: getElapsedSeconds() });
      diagCompletadoRef.current = true;
    }
  }, [phase, currentQ, currentPerfilQ]);

  // GA4: track abandonment
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (diagCompletadoRef.current) return;
      if (phase === 'intro' || phase === 'resultado') return;
      const ultimo = phase === 'perfil'
        ? currentPerfilQ + 1
        : phase === 'preguntas'
          ? PREGUNTAS_PERFIL.length + currentQ + 1
          : 0;
      trackGA('diagnostico_abandonado', {
        ultimo_paso_visto: ultimo,
        tiempo_en_sitio_segundos: getElapsedSeconds(),
        transport_type: 'beacon',
      });
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase, currentQ, currentPerfilQ]);


  const [tokenError, setTokenError] = useState<string | null>(null);
  const [introLinkInput, setIntroLinkInput] = useState('');
  const [identityData, setIdentityData] = useState({ nombre: '', email: '', area: '' });
  const [identityError, setIdentityError] = useState('');
  const [identityChecking, setIdentityChecking] = useState(false);
  const [existingDiag, setExistingDiag] = useState<{ hasExisting: boolean; completed: boolean; email: string } | null>(null);
  const [empresaNombre, setEmpresaNombre] = useState<string | null>(null);
  const [createdInvitacionId, setCreatedInvitacionId] = useState<string | null>(null);
  const [diagId, setDiagId] = useState<string | null>(null);
  // Gate is no longer used to hide results — kept as a state to satisfy
  // existing UI references but always true now that we capture the email
  // BEFORE the questionnaire.
  const [gateUnlocked] = useState<boolean>(true);
  const [gateNombre, setGateNombre] = useState('');
  const [gateEmail, setGateEmail] = useState(() => {
    try { return localStorage.getItem('radar_email_capturado_email') || ''; } catch { return ''; }
  });
  const leadIndIdRef = useRef<string | null>(
    (() => { try { return localStorage.getItem('radar_lead_individual_id'); } catch { return null; } })()
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Unlock gate and prefill identity if user is authenticated
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled || !session?.user) return;
      setIsAuthenticated(true);
      // (gate is always unlocked — captured before questionnaire)
      const { data: perfil } = await supabase
        .from('perfiles')
        .select('nombre, area')
        .eq('id', session.user.id)
        .maybeSingle();
      if (cancelled) return;
      const nombre = perfil?.nombre || '';
      const email = session.user.email || '';
      const area = (perfil as any)?.area || '';
      setIdentityData(d => ({
        nombre: d.nombre || nombre,
        email: d.email || email,
        area: d.area || area,
      }));
      setGateNombre(prev => prev || nombre);
      setGateEmail(prev => prev || email);
    })();
    return () => { cancelled = true; };
  }, []);

  // Load existing results by ID from URL ?resultado=DIAG_ID (public, anonymous)
  useEffect(() => {
    const resultadoId = searchParams.get('resultado');
    if (!resultadoId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.rpc('get_diagnostico_ind_publico', { p_id: resultadoId });
      if (cancelled || error) return;
      const row = Array.isArray(data) && data.length > 0 ? data[0] : null;
      if (!row || !row.scores) return;
      const rawScores = row.scores as Record<string, number>;
      const overall = Number(rawScores.overall ?? 0);
      const dimensiones: Record<string, number> = {};
      for (const d of DIMENSIONES_IND) {
        dimensiones[d.id] = Number(rawScores[d.id] ?? 0);
      }
      const scores = { dimensiones, overall };
      const nivel = getNivelInd(overall);
      sessionStorage.setItem('diagnostico_individual', JSON.stringify({
        scores, nivel, alertas: [], respuestas: {}, perfilRespuestas: {}, timestamp: Date.now(),
      }));
      if (row.nombre) {
        setIdentityData(d => ({ ...d, nombre: d.nombre || row.nombre }));
      }
      setDiagId(resultadoId);
      setPhase('resultado');
    })();
    return () => { cancelled = true; };
  }, [searchParams]);

  // Validate token on mount
  useEffect(() => {
    if (!token) return;
    const validateToken = async () => {
      const { data: invArr } = await supabase.rpc('verificar_token_invitacion', { p_token: token });
      const invData = invArr && invArr.length > 0 ? invArr[0] : null;
      if (invData) {
        if (invData.usada) { setTokenError('Este link ya fue utilizado. Pide uno nuevo a tu empresa.'); return; }
        if (invData.expira_en && new Date(invData.expira_en) < new Date()) { setTokenError('Este link ha expirado. Pide uno nuevo a tu empresa.'); return; }
        if (invData.empresa_id) {
          setTokenEmpresaId(invData.empresa_id);
          const { data: emp } = await supabase.from('empresas').select('nombre').eq('id', invData.empresa_id).maybeSingle();
          if (emp?.nombre) setEmpresaNombre(emp.nombre);
          return;
        }
      }
      const { data: empArr } = await supabase.rpc('get_empresa_publica', { p_id: token });
      const empData = empArr && empArr.length > 0 ? (empArr[0] as { id: string; nombre: string }) : null;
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

  const resultados = useMemo(() => {
    if (Object.keys(respuestas).length < PREGUNTAS_DIAG.length) return null;
    const scores = calcularScoresInd(respuestas);
    const nivel = getNivelInd(scores.overall);
    const alertas = detectarAlertas(respuestas);
    return { scores, nivel, alertas };
  }, [respuestas]);

  // Restore results from sessionStorage
  const savedResultados = useMemo(() => {
    if (resultados) return resultados;
    if (phase !== 'resultado') return null;
    const saved = sessionStorage.getItem('diagnostico_individual');
    if (!saved) return null;
    try {
      const p = JSON.parse(saved);
      if (p.scores && p.nivel) return { scores: p.scores, nivel: p.nivel, alertas: p.alertas || [] };
    } catch {}
    return null;
  }, [resultados, phase]);

  const handleAnswer = (questionId: string, value: number, escenarioOptionIdx?: number) => {
    const newResp = { ...respuestas, [questionId]: value };
    setRespuestas(newResp);
    if (escenarioOptionIdx !== undefined) {
      setEscenarioIdx(prev => ({ ...prev, [questionId]: escenarioOptionIdx }));
    }

    if (currentQ < PREGUNTAS_DIAG.length - 1) {
      setTimeout(() => setCurrentQ(c => c + 1), 300);
    } else {
      handleFinish(newResp);
    }
  };

  const sendResultadosEmail = async (
    finalResp: Record<string, number>,
    identity: { nombre: string; email: string; area: string },
    diagIdParam?: string | null,
  ) => {
    try {
      const email = identity.email.trim();
      if (!email) return;
      const scores = calcularScoresInd(finalResp);
      const nivel = getNivelInd(scores.overall);
      const dimensiones = DIMENSIONES_IND.map(d => ({
        id: d.id,
        nombre: d.nombre,
        score: scores.dimensiones[d.id] ?? 0,
      }));
      const insightBaja: Record<string, string> = {
        DEL: 'Trabaja en identificar mejor qué tareas puedes delegar a la IA y cuáles requieren tu criterio.',
        DES: 'Practica dar instrucciones más específicas y contextualizadas a la IA.',
        DIS: 'Desarrolla el hábito de verificar y cuestionar lo que la IA te entrega antes de usarlo.',
        DIL: 'Fortalece tus prácticas de privacidad, ética y transparencia en tu uso de IA.',
      };
      const insightAlta: Record<string, string> = {
        DEL: 'Sabes elegir bien qué tareas delegar a la IA y cuáles mantener bajo tu criterio.',
        DES: 'Le das a la IA contexto y especificidad suficiente para obtener buenos resultados.',
        DIS: 'Verificas, contrastas y cuestionas con criterio lo que la IA te entrega.',
        DIL: 'Aplicas prácticas sólidas de privacidad, ética y transparencia en tu uso de IA.',
      };
      const sortedAsc = [...dimensiones].sort((a, b) => a.score - b.score);
      const sortedDesc = [...dimensiones].sort((a, b) => b.score - a.score);
      const weak = sortedAsc[0];
      const strong = sortedDesc[0];
      const dimensionMasBaja = weak ? {
        nombre: weak.nombre, score: weak.score, insight: insightBaja[weak.id] ?? '',
      } : undefined;
      const dimensionMasAlta = strong ? {
        nombre: strong.nombre, score: strong.score, insight: insightAlta[strong.id] ?? '',
      } : undefined;
      const idempotencyKey = `diag-ind-${email.toLowerCase()}-${Math.floor(Date.now() / 1000)}`;
      await supabase.functions.invoke('send-diagnostico-ind-email', {
        body: {
          recipientEmail: email,
          idempotencyKey,
          templateData: {
            nombre: identity.nombre.trim() || 'Colaborador',
            scoreGeneral: scores.overall,
            nivel: nivel.nivel,
            nivelFrase: nivel.frase,
            dimensiones,
            dimensionMasBaja,
            dimensionMasAlta,
            diagId: diagIdParam ?? null,
            resultadosUrl: `${window.location.origin}/diagnostico-individual${diagIdParam ? `?resultado=${diagIdParam}` : ''}`,
            isAuthenticated,
          },
        },
      });
    } catch (err) {
      console.warn('No se pudo enviar email de resultados:', err);
    }
  };

  const saveToSupabase = async (finalResp: Record<string, number>, empresaId: string): Promise<{ ok: boolean; id: string | null }> => {
    const scores = calcularScoresInd(finalResp);
    try {
      const urlToken = searchParams.get('token');
      const { data, error } = await supabase.from('diagnosticos_ind').insert([{
        empresa_id: urlToken || empresaId,
        respuestas: JSON.parse(JSON.stringify({ ...finalResp, perfil: perfilRespuestas })),
        scores: JSON.parse(JSON.stringify({ ...scores.dimensiones, overall: scores.overall })),
        area: identityData.area.trim() || null,
        nombre: identityData.nombre.trim() || null,
        email: identityData.email.trim() || null,
        completado_en: new Date().toISOString(),
        origen: searchParams.get('token') ? 'token' : null,
      } as any]).select('id').single();
      
      if (error) {
        logError('DiagnosticoIndividual.diagnosticos_ind.insert', error);
        if (token) {
          // For token users, still send the email and show a neutral message
          sendResultadosEmail(finalResp, identityData);
          toast({ title: 'Tu resultado está listo', description: 'Lo puedes ver aquí y en tu correo.', duration: 6000 });
        } else {
          toast({ title: 'Error al guardar', description: `Tu resultado se muestra pero no se pudo guardar. ${safeErrorMessage(error, '')}`.trim(), variant: 'destructive', duration: 10000 });
        }
        return { ok: false, id: null };
      }

      const newId = (data as { id: string } | null)?.id ?? null;
      if (newId) setDiagId(newId);

      if (token) {
        await supabase.rpc('marcar_invitacion_usada', {
          p_token: token,
          p_nombre: identityData.nombre.trim() || null,
          p_area: identityData.area.trim() || null,
          p_email: identityData.email.trim() || null,
        });
      }
      // Fire-and-forget email send
      sendResultadosEmail(finalResp, identityData, newId);
      return { ok: true, id: newId };
    } catch (err) {
      console.error('Error saving diagnostico:', err);
      if (token) {
        sendResultadosEmail(finalResp, identityData);
        toast({ title: 'Tu resultado está listo', description: 'Lo puedes ver aquí y en tu correo.', duration: 6000 });
      } else {
        toast({ title: 'Error al guardar', description: 'Tu resultado se muestra pero no se pudo guardar.', variant: 'destructive', duration: 8000 });
      }
      return { ok: false, id: null };
    }
  };

  const handleFinish = async (finalResp: Record<string, number>) => {
    setSaving(true);
    let savedOk = false;
    if (hasToken && tokenEmpresaId) {
      const saved = await saveToSupabase(finalResp, tokenEmpresaId);
      setSavedToCompany(saved.ok);
      savedOk = saved.ok;

      // Auto-link to empresa via edge function (token flow)
      try {
        if (hasLinkedToCompany.current) return;
        hasLinkedToCompany.current = true;
        const scoresCalc = calcularScoresInd(finalResp);
        const scoresPayload = { ...scoresCalc.dimensiones, overall: scoresCalc.overall };
        await supabase.functions.invoke('auto-registrar-empresa', {
          body: {
            empresaId: tokenEmpresaId,
            scores: scoresPayload,
            origen: 'token',
            completadoEn: new Date().toISOString(),
            diagId: saved.id,
            email: identityData.email?.trim() || null,
            nombre: identityData.nombre?.trim() || null,
          },
        });
      } catch (e) {
        console.warn('auto-registrar-empresa (token) failed:', e);
      }
    } else if (isAuthenticated && identityData.email) {
      // Authenticated user without token: auto-send results email like token flow
      sendResultadosEmail(finalResp, identityData);
    } else {
      // Anonymous public flow: email was captured at the start ('gate' phase).
      const capturedEmail =
        identityData.email?.trim() ||
        (() => { try { return localStorage.getItem('radar_email_capturado_email') || ''; } catch { return ''; } })();
      if (capturedEmail) {
        const scoresCalc = calcularScoresInd(finalResp);
        const nivelCalc = getNivelInd(scoresCalc.overall);
        // 1) Update lead_individual with score/nivel (best-effort)
        try {
          await supabase.functions.invoke('lead-individual-upsert', {
            body: {
              id: leadIndIdRef.current,
              email: capturedEmail,
              score: scoresCalc.overall,
              nivel: nivelCalc.nivel,
            },
          });
        } catch (err) {
          console.warn('lead-individual-upsert (update) failed:', err);
        }
        // 2) Gate users are leads — do NOT auto-register empresa. Just send results email.
        sendResultadosEmail(finalResp, {
          nombre: identityData.nombre?.trim() || '',
          email: capturedEmail,
          area: identityData.area?.trim() || '',
        });
      }
    }
    setSaving(false);
    setPhase('resultado');

    const scores = calcularScoresInd(finalResp);
    const nivel = getNivelInd(scores.overall);
    const alertas = detectarAlertas(finalResp);
    trackGA('diagnostico_completado', {
      nivel: nivel.nivel,
      score: scores.overall,
      total_pasos_completados: PREGUNTAS_PERFIL.length + PREGUNTAS_DIAG.length,
      tiempo_total_segundos: getElapsedSeconds(),
    });
    sessionStorage.setItem('diagnostico_individual', JSON.stringify({
      scores, nivel, alertas, respuestas: finalResp, perfilRespuestas, timestamp: Date.now(),
    }));
    if (savedOk) sessionStorage.removeItem('diagnostico_individual');
  };

  const handleLinkSubmit = async (identity?: { nombre: string; email: string; area: string }) => {
    setLinkError('');
    setLinkSaving(true);
    const linkToken = linkInput.includes('/') ? linkInput.split('/').pop()?.split('?token=').pop() || linkInput : linkInput;
    try {
      // Try to resolve token: first as invitation token, then as empresa id (UUID)
      let empresaId: string | null = null;
      let invitacionId: string | null = null;

      const { data: invData } = await supabase.from('invitaciones').select('empresa_id, id').eq('token', linkToken.trim()).eq('usada', false).maybeSingle();
      if (invData?.empresa_id) {
        empresaId = invData.empresa_id;
        invitacionId = invData.id;
      } else {
        const { data: empArr } = await supabase.rpc('get_empresa_publica', { p_id: linkToken.trim() });
        const empData = empArr && empArr.length > 0 ? (empArr[0] as { id: string; nombre: string }) : null;
        if (empData?.id) empresaId = empData.id;
      }

      if (!empresaId) {
        setLinkError('Ese link no es válido. Pídele a tu RRHH el link correcto.');
        setLinkSaving(false);
        return;
      }

      // If identity provided, persist it via invitaciones (so the admin sees who completed it)
      if (identity) {
        // Update local identityData so saveToSupabase picks up area + name
        setIdentityData(identity);

        if (invitacionId) {
          // Identity will be persisted server-side by marcar_invitacion_usada RPC on completion
          setCreatedInvitacionId(invitacionId);
        } else {
          // No prior invitation — create one via secure RPC (validates email domain matches empresa)
          const { data: newInvArr, error: rpcErr } = await supabase.rpc('crear_invitacion_publica', {
            p_empresa_id: empresaId,
            p_email: identity.email.trim(),
            p_nombre: identity.nombre.trim() || null,
            p_area: identity.area.trim() || null,
          });
          if (rpcErr) {
            setLinkError(rpcErr.message || 'No pudimos validar tu correo para esta empresa.');
            setLinkSaving(false);
            return;
          }
          const newInv = Array.isArray(newInvArr) && newInvArr.length > 0 ? newInvArr[0] : null;
          if (newInv?.id) setCreatedInvitacionId(newInv.id);
        }

        // saveToSupabase reads identityData via closure — call with merged respuestas, but
        // since state update is async, pass area through a small workaround: re-derive scores using current respuestas
        // and inline the area in the insert by temporarily overriding via closure won't work.
        // Simpler: do the insert here directly to ensure area+ids are correct.
        const scores = calcularScoresInd(respuestas);
        const { data: insertedDiag, error } = await supabase.from('diagnosticos_ind').insert([{
          empresa_id: empresaId,
          respuestas: JSON.parse(JSON.stringify({ ...respuestas, perfil: perfilRespuestas })),
          scores: JSON.parse(JSON.stringify({ ...scores.dimensiones, overall: scores.overall })),
          area: identity.area.trim() || null,
          nombre: identity.nombre.trim() || null,
          email: identity.email.trim() || null,
          completado_en: new Date().toISOString(),
          origen: 'token',
        } as any]).select('id').single();
        if (error) {
          setLinkError('Error al guardar. Intenta de nuevo.');
          setLinkSaving(false);
          return;
        }
        const newId = (insertedDiag as { id: string } | null)?.id ?? null;
        if (newId) setDiagId(newId);
        // Mark invitation as used via secure RPC (token-validated server-side)
        if (invitacionId) {
          await supabase.rpc('marcar_invitacion_usada', {
            p_token: linkToken.trim(),
            p_nombre: identity.nombre.trim() || null,
            p_area: identity.area.trim() || null,
            p_email: identity.email.trim() || null,
          });
        }
        setSavedToCompany(true);
        sessionStorage.removeItem('diagnostico_individual');
        sendResultadosEmail(respuestas, identity);
        toast({ title: '✅ ¡Diagnóstico guardado!', description: 'Tu resultado ahora está vinculado a tu empresa y te lo enviamos a tu correo.' });
      } else {
        // Fallback (shouldn't happen now): old behavior
        const saved = await saveToSupabase(respuestas, empresaId);
        if (saved.ok) {
          setSavedToCompany(true);
          toast({ title: '✅ ¡Diagnóstico guardado!', description: 'Tu resultado ahora está vinculado a tu empresa.' });
        } else {
          setLinkError('Error al guardar. Intenta de nuevo.');
        }
      }
    } catch { setLinkError('Error de conexión. Intenta de nuevo.'); }
    setLinkSaving(false);
  };

  const getWhatsAppUrl = () => {
    const score = (resultados || savedResultados)?.scores.overall ?? 0;
    const nivel = (resultados || savedResultados)?.nivel.nivel ?? '';
    const msg = encodeURIComponent(`Hola, acabo de hacer el diagnóstico de AI Fluency de BeTek Radar y obtuve un score de ${score}/100 — nivel ${nivel}.\n\nMás info: ${window.location.origin}`);
    return `https://wa.me/?text=${msg}`;
  };

  const getMailtoUrl = () => {
    const score = (resultados || savedResultados)?.scores.overall ?? 0;
    const nivel = (resultados || savedResultados)?.nivel.nivel ?? '';
    const subject = encodeURIComponent('Mi diagnóstico AI Fluency — BeTek Radar');
    const body = encodeURIComponent(`Hola,\n\nAcabo de hacer el diagnóstico de AI Fluency de BeTek Radar y obtuve un score de ${score}/100 — nivel ${nivel}.\n\nMás info: ${window.location.origin}`);
    return `mailto:?subject=${subject}&body=${body}`;
  };

  // ═══════════════ PHASE: INTRO ═══════════════
  if (phase === 'intro') {
    const handleIntroLinkGo = () => {
      const val = introLinkInput.trim();
      if (!val) return;
      if (val.startsWith('http')) window.location.href = val;
      else window.location.href = `/diagnostico-individual?token=${val}`;
    };

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <DiagHeader leftSlot={<Link to="/" className="text-muted-foreground hover:text-foreground transition-colors text-xs hidden sm:inline">← Inicio</Link>} />

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-lg">
            <div className="text-center mb-8">
              <span className="text-4xl mb-4 block">🧠</span>
              <h1 className="font-heading text-3xl font-extrabold text-foreground mb-3">
                ¿Qué tan preparado/a estás para trabajar con IA?
              </h1>
              <p className="text-muted-foreground leading-relaxed">
                Este diagnóstico está basado en el <strong>AI Fluency Framework de Anthropic</strong>, un marco que define cuatro competencias interconectadas para trabajar con inteligencia artificial de forma efectiva, crítica, segura y estratégica.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                15 preguntas • ~7 minutos
              </p>
            </div>

            {tokenError && (
              <div className="rounded-lg border p-6 mb-6 text-center" style={{ borderColor: '#F9B32A', backgroundColor: 'rgba(249,179,42,0.08)' }}>
                <span className="text-3xl block mb-3">⏰</span>
                <p className="font-heading text-lg font-bold text-foreground mb-2">Este link de invitación ha expirado</p>
                <p className="text-sm text-muted-foreground leading-relaxed">Pídele a tu empresa que te reenvíe la invitación.</p>
              </div>
            )}

            {hasToken && (
              <p className="text-sm text-success mb-6 text-center">✅ Link de empresa validado — tu resultado se guardará automáticamente</p>
            )}

            {!hasToken && !tokenError && (
              <div className="rounded-lg border border-border bg-card p-5 mb-6 space-y-4 text-left">
                <p className="text-sm text-foreground leading-relaxed">
                  Este diagnóstico es personal — mide tus competencias reales de IA, no las de tu empresa.
                </p>

                <div className="border-t border-border pt-4 space-y-3">
                  <p className="text-sm font-medium text-foreground">¿Tu empresa ya usa BeTek Radar IA?</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Si te enviaron un link de invitación, ábrelo directamente — tu resultado quedará guardado automáticamente y vinculado con tu empresa.
                  </p>
                  <p className="text-xs text-muted-foreground">Si ya tienes ese link, pégalo aquí:</p>
                  <div className="flex gap-2">
                    <Input value={introLinkInput} onChange={e => setIntroLinkInput(e.target.value)} placeholder="Pégalo aquí..." className="flex-1 text-sm" />
                    <Button size="sm" onClick={handleIntroLinkGo} disabled={!introLinkInput.trim()}>Ir ›</Button>
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    ¿No tienes link? No hay problema — puedes hacer el diagnóstico igual. Tu resultado será visible al finalizar.
                  </p>
                </div>
              </div>
            )}

            {!tokenError && (
              <div className="text-center">
                <Button size="lg" onClick={() => { markDiagnosticoStart(); trackGA('diagnostico_iniciado', { timestamp_inicio: Date.now() }); setPhase(hasToken ? 'identity' : (isAuthenticated ? 'perfil' : 'gate')); }} className="px-8">
                  Comenzar diagnóstico ›
                </Button>
                <p className="text-sm text-muted-foreground mt-4">
                  Si eres líder y quieres diagnosticar tu organización completa →{' '}
                  <Link to="/diagnostico" className="text-primary hover:underline">Diagnóstico organizacional</Link>
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: GATE (capturar email al inicio, flujo público) ═══════════════
  if (phase === 'gate') {
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gateEmail.trim());

    const handleGateSubmit = async () => {
      if (!emailValid) return;
      const emailClean = gateEmail.trim().toLowerCase();
      setSaving(true);
      try {
        const { data, error } = await supabase.functions.invoke('lead-individual-upsert', {
          body: { email: emailClean },
        });
        if (!error && (data as { id?: string } | null)?.id) {
          const newId = (data as { id: string }).id;
          leadIndIdRef.current = newId;
          try { localStorage.setItem('radar_lead_individual_id', newId); } catch { /* ignore */ }
        }
      } catch (err) {
        console.warn('lead-individual-upsert (insert) failed:', err);
      }
      try { localStorage.setItem('radar_email_capturado_email', emailClean); } catch { /* ignore */ }
      if (!emailCapturedRef.current) {
        emailCapturedRef.current = true;
        trackGA('email_capturado', { tipo_diagnostico: 'individual', paso_donde_se_pidio: 0 });
      }
      setIdentityData(d => ({ ...d, email: emailClean }));
      setSaving(false);
      setPhase('perfil');
    };

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <DiagHeader leftSlot={<button onClick={() => setPhase('intro')} className="text-muted-foreground hover:text-foreground transition-colors text-xs hidden sm:inline">← Atrás</button>} />
        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full">
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <span className="text-4xl mb-4 block">🧠</span>
              <h1 className="font-heading text-2xl font-extrabold text-foreground mb-3">
                Diagnóstico Individual de IA
              </h1>
              <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
                Descubre tu nivel de competencias en inteligencia artificial.
              </p>
              <div className="space-y-3 text-left">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Tu correo electrónico</label>
                  <Input
                    type="email"
                    value={gateEmail}
                    onChange={(e) => setGateEmail(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && emailValid) handleGateSubmit(); }}
                    placeholder="tu@correo.com"
                    autoFocus
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Ingresa tu correo para recibir tu resultado al finalizar.
                </p>
                <Button
                  className="w-full"
                  size="lg"
                  disabled={!emailValid || saving}
                  onClick={handleGateSubmit}
                  style={{ backgroundColor: '#6C46EB' }}
                >
                  {saving ? 'Guardando...' : 'Comenzar diagnóstico_'}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: IDENTITY (shared link only) ═══════════════
  if (phase === 'identity') {
    const handleIdentitySubmit = async () => {
      if (!identityData.nombre.trim() || !identityData.email.trim() || !identityData.area.trim()) {
        setIdentityError('Nombre, correo y área son obligatorios.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identityData.email.trim())) {
        setIdentityError('Ingresa un correo válido.');
        return;
      }
      if (!emailCapturedRef.current) {
        emailCapturedRef.current = true;
        trackGA('email_capturado', { paso_donde_se_pidio: 0 });
      }
      setIdentityChecking(true);
      setIdentityError('');

      if (tokenEmpresaId) {
        const { data: invArr } = await supabase.rpc('verificar_email_invitacion', { p_email: identityData.email.trim(), p_empresa_id: tokenEmpresaId });
        const existingInv = invArr && invArr.length > 0 ? invArr[0] : null;

        if (existingInv) {
          if (existingInv.usada) {
            setExistingDiag({ hasExisting: true, completed: true, email: identityData.email.trim() });
            setIdentityChecking(false);
            return;
          } else {
            setCreatedInvitacionId(existingInv.id);
            // Note: nombre/area are persisted server-side later via marcar_invitacion_usada RPC on completion
            setIdentityChecking(false);
            setPhase('perfil');
            return;
          }
        }
      }

      if (tokenEmpresaId) {
        const { data: newInvArr, error: rpcErr } = await supabase.rpc('crear_invitacion_publica', {
          p_empresa_id: tokenEmpresaId,
          p_email: identityData.email.trim(),
          p_nombre: identityData.nombre.trim() || null,
          p_area: identityData.area.trim() || null,
        });
        if (rpcErr) {
          setIdentityError(rpcErr.message || 'No pudimos validar tu correo para esta empresa.');
          setIdentityChecking(false);
          return;
        }
        const newInv = Array.isArray(newInvArr) && newInvArr.length > 0 ? newInvArr[0] : null;
        if (newInv?.id) setCreatedInvitacionId(newInv.id);
      }

      setIdentityChecking(false);
      setPhase('perfil');
    };

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <DiagHeader leftSlot={<button onClick={() => setPhase('intro')} className="text-muted-foreground hover:text-foreground transition-colors text-xs hidden sm:inline">← Atrás</button>} />

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full">
            <div className="text-center mb-8">
              <span className="text-4xl mb-4 block">👋</span>
              <h1 className="font-heading text-2xl font-extrabold text-foreground mb-3">Antes de empezar, ¿quién eres?</h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {empresaNombre ? `${empresaNombre} necesita saber que eres tú para guardar tu resultado correctamente.` : 'Tu empresa necesita saber que eres tú.'}
              </p>
            </div>

            {!existingDiag && (
              <div className="rounded-lg border border-border bg-muted/40 p-4 mb-6 flex items-start gap-3">
                <span aria-hidden className="text-base leading-none mt-0.5">🔒</span>
                <div className="text-sm text-muted-foreground leading-relaxed">
                  <p className="font-medium text-foreground mb-1">Responde con honestidad</p>
                  <p>
                    No hay respuestas correctas ni incorrectas — solo tu experiencia real. Responder con honestidad hace que tu resultado sea más útil para ti y para tu empresa. Tu empresa podrá ver tu score general, pero nunca el detalle de cada respuesta individual.
                  </p>
                </div>
              </div>
            )}

            {existingDiag && (
              <div className="rounded-lg border p-5 mb-6 space-y-3" style={{ borderColor: '#F9B32A', backgroundColor: 'rgba(249,179,42,0.08)' }}>
                <p className="text-sm text-foreground font-medium">Ya completaste el diagnóstico con este correo.</p>
                <p className="text-sm text-muted-foreground">¿Quieres hacer uno nuevo?</p>
                <Button size="sm" variant="outline" onClick={() => { setExistingDiag(null); setPhase('perfil'); }}>Hacer uno nuevo</Button>
              </div>
            )}

            {!existingDiag && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Nombre completo *</label>
                  <Input value={identityData.nombre} onChange={e => setIdentityData(d => ({ ...d, nombre: e.target.value }))} placeholder="Tu nombre completo" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Correo corporativo *</label>
                  <Input type="email" value={identityData.email} onChange={e => setIdentityData(d => ({ ...d, email: e.target.value }))} placeholder="tu@empresa.com" />
                  <p className="text-xs text-muted-foreground mt-1">📩 Te enviaremos tus resultados a este correo al finalizar.</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">Área / Departamento *</label>
                  <Input value={identityData.area} onChange={e => setIdentityData(d => ({ ...d, area: e.target.value }))} placeholder="Ej: Marketing, Operaciones, TI..." />
                </div>
                {identityError && <p className="text-sm text-destructive">{identityError}</p>}
                <Button className="w-full" size="lg" onClick={handleIdentitySubmit} disabled={identityChecking}>
                  {identityChecking ? 'Verificando...' : 'Continuar ›'}
                </Button>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: PERFIL (3 preguntas sin puntaje) ═══════════════
  if (phase === 'perfil') {
    const pregunta = PREGUNTAS_PERFIL[currentPerfilQ];
    const progress = ((currentPerfilQ) / (PREGUNTAS_PERFIL.length + PREGUNTAS_DIAG.length)) * 100;
    const singleVal = typeof perfilRespuestas[pregunta.id] === 'number' ? perfilRespuestas[pregunta.id] as number : null;
    const multiVal = Array.isArray(perfilRespuestas[pregunta.id]) ? perfilRespuestas[pregunta.id] as number[] : [];

    const canAdvance = pregunta.tipo === 'single' ? singleVal !== null : multiVal.length > 0;

    const handlePerfilNext = () => {
      if (currentPerfilQ < PREGUNTAS_PERFIL.length - 1) {
        setCurrentPerfilQ(c => c + 1);
      } else {
        setPhase('preguntas');
        setCurrentQ(0);
      }
    };

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="h-1 bg-card">
          <div className="h-full bg-primary transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>

        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button
              onClick={() => {
                if (currentPerfilQ > 0) setCurrentPerfilQ(c => c - 1);
                else setPhase(hasToken ? 'identity' : 'intro');
              }}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Anterior
            </button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">Perfil • {currentPerfilQ + 1} / {PREGUNTAS_PERFIL.length}</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-8">
          <div className="max-w-2xl w-full">
            {currentPerfilQ === 0 && (
              <>
                <div className="rounded-lg border border-border bg-muted/40 p-4 mb-4 flex items-start gap-3">
                  <span aria-hidden className="text-base leading-none mt-0.5">🔒</span>
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    <p className="font-medium text-foreground mb-1">Responde con honestidad</p>
                    <p>
                      No hay respuestas correctas ni incorrectas — solo tu experiencia real. Responder con honestidad hace que tu resultado sea más útil para ti y para tu empresa. Tu empresa podrá ver tu score general, pero nunca el detalle de cada respuesta individual.
                    </p>
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-card p-4 mb-6">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Primero, 3 preguntas rápidas sobre tu experiencia con IA. No afectan tu puntaje.
                  </p>
                </div>
              </>
            )}

            <ProfileQuestion
              pregunta={pregunta}
              value={singleVal}
              multiValue={multiVal}
              onSingleChange={(idx) => {
                setPerfilRespuestas(prev => ({ ...prev, [pregunta.id]: idx }));
                // Auto-advance for single-select profile questions
                setTimeout(() => {
                  if (currentPerfilQ < PREGUNTAS_PERFIL.length - 1) {
                    setCurrentPerfilQ(c => c + 1);
                  } else {
                    setPhase('preguntas');
                    setCurrentQ(0);
                  }
                }, 300);
              }}
              onMultiChange={(idx) => {
                const current = Array.isArray(perfilRespuestas[pregunta.id]) ? [...(perfilRespuestas[pregunta.id] as number[])] : [];
                if (current.includes(idx)) {
                  setPerfilRespuestas(prev => ({ ...prev, [pregunta.id]: current.filter(i => i !== idx) }));
                } else {
                  setPerfilRespuestas(prev => ({ ...prev, [pregunta.id]: [...current, idx] }));
                }
              }}
            />

            {pregunta.tipo === 'multi' && (
              <div className="mt-6">
                <Button className="w-full" disabled={!canAdvance} onClick={handlePerfilNext}>
                  Continuar ›
                </Button>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: PREGUNTAS (12 preguntas con puntaje) ═══════════════
  if (phase === 'preguntas') {
    const pregunta = PREGUNTAS_DIAG[currentQ];
    const dimInfo = DIMENSIONES_IND.find(d => d.id === pregunta.dimension);
    const totalSteps = PREGUNTAS_PERFIL.length + PREGUNTAS_DIAG.length;
    const progress = ((PREGUNTAS_PERFIL.length + currentQ) / totalSteps) * 100;
    const isLikert = pregunta.tipo === 'likert';

    // Check if this is first question of a new dimension
    const isFirstOfDim = currentQ === 0 || PREGUNTAS_DIAG[currentQ - 1].dimension !== pregunta.dimension;

    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="h-1 bg-card">
          <div className="h-full bg-primary transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>

        <header className="border-b border-border px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button
              onClick={() => {
                if (currentQ > 0) setCurrentQ(c => c - 1);
                else { setPhase('perfil'); setCurrentPerfilQ(PREGUNTAS_PERFIL.length - 1); }
              }}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Anterior
            </button>
            <Logo size="sm" linkTo="/" />
            <span className="text-sm text-muted-foreground">{PREGUNTAS_PERFIL.length + currentQ + 1} / {totalSteps}</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-8">
          <div className="max-w-2xl w-full">
            {/* Dimension header on first question of each dimension */}
            {isFirstOfDim && dimInfo && (
              <div className="rounded-lg p-4 mb-6" style={{ backgroundColor: `${dimInfo.color}15`, borderLeft: `3px solid ${dimInfo.color}` }}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{dimInfo.icono}</span>
                  <h3 className="font-heading font-bold text-foreground">{dimInfo.nombre}</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{dimInfo.descripcion}</p>
              </div>
            )}

            {!isFirstOfDim && dimInfo && (
              <div className="flex items-center gap-2 mb-6">
                <span className="text-lg">{dimInfo.icono}</span>
                <span className="text-xs font-medium text-primary uppercase tracking-wider">{dimInfo.nombre}</span>
              </div>
            )}

            <h2 className="font-heading text-xl md:text-2xl font-bold text-foreground mb-6">
              {pregunta.pregunta}
            </h2>

            {isLikert ? (
              /* Likert scale 1-5 */
              <div className="grid gap-3">
                {[1, 2, 3, 4, 5].map(val => {
                  const isSelected = respuestas[pregunta.id] === val;
                  return (
                    <button
                      key={val}
                      onClick={() => handleAnswer(pregunta.id, val)}
                      className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                        isSelected
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-card hover:border-primary/30 text-foreground/90 hover:text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                          isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val}
                        </span>
                        <span className="text-sm leading-relaxed">{LIKERT_LABELS[val]}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Scenario: single choice A/B/C/D */
              <div className="grid gap-3">
                {pregunta.opciones.map((opcion, idx) => {
                  const label = String.fromCharCode(65 + idx); // A, B, C, D
                  const score = pregunta.scores?.[idx] ?? (idx + 1);
                  const isSelected = escenarioIdx[pregunta.id] === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleAnswer(pregunta.id, score, idx)}
                      className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                        isSelected
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-card hover:border-primary/30 text-foreground/90 hover:text-foreground'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 mt-0.5 ${
                          isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        }`}>
                          {label}
                        </span>
                        <span className="text-sm leading-relaxed">{opcion}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {saving && (
              <div className="text-center mt-6">
                <p className="text-sm text-muted-foreground">Guardando resultado...</p>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ═══════════════ PHASE: RESULTADO ═══════════════
  const displayResults = resultados || savedResultados;
  if (!displayResults) return null;

  const { scores, nivel } = displayResults;
  const radarData = DIMENSIONES_IND.map(d => ({
    dimension: d.id,
    label: d.nombre,
    value: scores.dimensiones[d.id] ?? 0,
  }));

  // Insight incómodo: dimensión más baja
  const INSIGHTS_INCOMODOS: Record<string, string> = {
    DEL: 'No tienes claro cuándo involucrar a la IA y cuándo no. Eso puede llevarte a usarla para todo y perder criterio propio, o a no usarla cuando podría ahorrarte horas.',
    DES: 'La calidad de lo que te da la IA depende directamente de cómo le pides las cosas. Si tus instrucciones son vagas, los resultados también lo son — y probablemente ya estás tomando decisiones basadas en outputs mediocres sin notarlo.',
    DIS: 'Usas IA, pero no la cuestionas suficiente. La IA puede equivocarse, inventar datos y reproducir sesgos — y si no verificas, esos errores llegan a tu trabajo y tus decisiones.',
    DIL: 'Hay riesgos en tu forma de usar IA que probablemente no estás viendo: privacidad de datos, transparencia con tu equipo, cumplimiento. Son puntos ciegos que pueden convertirse en problemas reales.',
  };

  const weakestDimId = [...DIMENSIONES_IND].sort(
    (a, b) => (scores.dimensiones[a.id] ?? 0) - (scores.dimensiones[b.id] ?? 0)
  )[0]?.id ?? 'DEL';
  const weakestDim = DIMENSIONES_IND.find(d => d.id === weakestDimId);
  const insightIncomodo = INSIGHTS_INCOMODOS[weakestDimId];
  const minDimScore = Math.min(...DIMENSIONES_IND.map(d => scores.dimensiones[d.id] ?? 0));
  const mostrarPuntoCiego = minDimScore < 80;

  // Badge de nivel para AI Fluency
  const overallScore = scores.overall;
  const nivelBadge: { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className?: string } =
    overallScore <= 39
      ? { label: 'IA Ausente', variant: 'destructive' }
      : overallScore <= 59
      ? { label: 'Explorando IA', variant: 'secondary', className: 'bg-warning text-warning-foreground hover:bg-warning/90' }
      : overallScore <= 74
      ? { label: 'Adoptando IA', variant: 'default' }
      : { label: 'Liderando con IA', variant: 'default', className: 'bg-success text-success-foreground hover:bg-success/90' };

  // Datos para tarjeta de compartir
  const sortedDims = [...DIMENSIONES_IND].sort(
    (a, b) => (scores.dimensiones[b.id] ?? 0) - (scores.dimensiones[a.id] ?? 0)
  );
  const fortalezaDim = sortedDims[0];
  const fortalezaDim2 = sortedDims[1];
  const nombreCompartir = (identityData.nombre.trim() || 'Mi resultado');
  const textoCompartirResultado = `Acabo de medir mi nivel de IA y soy ${nivel.nivel} con ${overallScore}/100 🚀 ¿Sabes cuál es el tuyo? Mídelo gratis en radar.betek.la`;
  const textoInvitarRed = `¿Cuál es tu nivel de AI Fluency? Haz el diagnóstico gratis en radar.betek.la y compárate de forma anónima con tu equipo 👇 #AIFluency #InteligenciaArtificial #TransformacionDigital`;

  const handleDownloadBadge = async () => {
    trackGA('descargar_tarjeta', { nivel: nivel.nivel, score: scores.overall });
    const el = document.getElementById('badge-card');
    if (!el) return;
    try {
      const canvas = await html2canvas(el, {
        backgroundColor: '#0D0D1A',
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement('a');
      link.download = 'mi-nivel-ia.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      logError('downloadBadge', err);
      toast({ title: 'No pudimos generar tu badge', description: 'Inténtalo nuevamente.', variant: 'destructive' });
    }
  };

  const downloadShareCard = async () => {
    trackGA('descargar_tarjeta_linkedin', { nivel: nivel.nivel, score: scores.overall });
    const score = scores.overall;
    const nivelStr = nivel.nivel;
    const descripcion = nivel.frase;
    // Map nivel.color tailwind class to hex
    const colorMap: Record<string, string> = {
      'text-red-400': '#F87171',
      'text-warning': '#F9B32A',
      'text-primary': '#6C46EB',
      'text-purple-400': '#C084FC',
      'text-success': '#22C55E',
    };
    const colorNivel = colorMap[nivel.color] || '#6C46EB';

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 628;
    const ctx = canvas.getContext('2d')!;

    const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    ctx.fillStyle = '#04080F';
    ctx.fillRect(0, 0, 1200, 628);

    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let x = 16; x < 1200; x += 32) {
      for (let y = 16; y < 628; y += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#6C46EB';
    ctx.fillRect(0, 0, 1200, 5);

    const font = (weight: string, size: number) =>
      `${weight} ${size}px 'DM Sans', system-ui, -apple-system, sans-serif`;

    const badgeLabel = 'BeTek Radar IA · Diagnóstico Individual';
    ctx.font = font('500', 13);
    const badgeTextW = ctx.measureText(badgeLabel).width;
    const badgePadX = 20;
    const badgeH = 34;
    const badgeX = 80;
    const badgeY = 60;
    const badgeW = badgeTextW + badgePadX * 2 + 20;

    ctx.strokeStyle = 'rgba(108,70,235,0.45)';
    ctx.lineWidth = 1.5;
    roundRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.stroke();

    ctx.fillStyle = '#6C46EB';
    ctx.beginPath();
    ctx.arc(badgeX + badgePadX, badgeY + badgeH / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#A78BFA';
    ctx.fillText(badgeLabel, badgeX + badgePadX + 10, badgeY + badgeH / 2 + 5);

    const parenIdx = nivelStr.indexOf('(');
    const nivelMain = parenIdx > -1 ? nivelStr.slice(0, parenIdx).trim() : nivelStr;
    const nivelSub = parenIdx > -1 ? nivelStr.slice(parenIdx).trim() : '';

    const dotRadius = 7;
    const leftX = 80;
    const nameY = 190;

    ctx.fillStyle = colorNivel;
    ctx.beginPath();
    ctx.arc(leftX + dotRadius, nameY - 14, dotRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = font('800', 54);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(nivelMain, leftX + dotRadius * 2 + 10, nameY);

    if (nivelSub) {
      ctx.font = font('300', 54);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillText(nivelSub, leftX + dotRadius * 2 + 10, nameY + 62);
    }

    ctx.font = font('400', 19);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    const tagY = nivelSub ? nameY + 100 : nameY + 50;
    ctx.fillText(descripcion, leftX + dotRadius * 2 + 10, tagY);

    const ringX = 940;
    const ringY = 300;
    const ringR = 100;
    const strokeW = 14;

    ctx.beginPath();
    ctx.arc(ringX, ringY, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = strokeW;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ringX, ringY, ringR, -Math.PI / 2, -Math.PI / 2 + (score / 100) * Math.PI * 2);
    ctx.strokeStyle = colorNivel;
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.font = font('800', 72);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(String(score), ringX, ringY + 20);

    ctx.font = font('400', 22);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillText('/100', ringX, ringY + 58);

    ctx.textAlign = 'left';

    try {
      const logoImg = new Image();
      logoImg.crossOrigin = 'anonymous';
      logoImg.src = logoBetekWhite;
      await new Promise<void>((res, rej) => {
        logoImg.onload = () => res();
        logoImg.onerror = () => rej();
      });
      const logoH = 40;
      const logoW = logoImg.width * (logoH / logoImg.height);
      ctx.drawImage(logoImg, 80, 580 + (26 - logoH) / 2, logoW, logoH);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(80 + logoW + 14, 586, 1, 18);
      ctx.font = font('400', 13);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillText('radar.betek.la', 80 + logoW + 30, 597);
    } catch {
      ctx.font = font('500', 13);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillText('BeTek by Makaia', 80, 597);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(80 + 120, 586, 1, 18);
      ctx.font = font('400', 13);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillText('radar.betek.la', 80 + 136, 597);
    }

    ctx.font = font('400', 13);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.textAlign = 'right';
    ctx.fillText('Haz tu diagnóstico gratis en radar.betek.la', 1120, 597);

    const link = document.createElement('a');
    link.download = `radar-ia-${nivelMain.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen bg-background">
      <DiagHeader />

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-10">

        {/* ─── 1. SCORE GENERAL + NIVEL ─── */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-4 uppercase tracking-wider font-medium">Tu resultado</p>
          <div>
            <ScoreRing score={scores.overall} size={160} />
            <div className="mt-5">
              <span className="text-3xl mr-2">{nivel.emoji}</span>
              <h1 className={`font-heading text-3xl font-extrabold inline ${nivel.color}`}>{nivel.nivel}</h1>
            </div>
            <p className="text-lg text-muted-foreground mt-2 max-w-md mx-auto">{nivel.frase}</p>
          </div>
        </div>

        {/* ─── COMPARTIR + DETALLE ─── */}
        {(() => {
          return (
            <>
              {/* ─── 1.5 COMPARTIR (aparece tras desbloquear) ─── */}
              <div className="max-w-md mx-auto rounded-2xl border border-border bg-card p-6 text-center">
                <h3 className="font-heading text-lg font-bold text-foreground mb-1">¿Compartes tu resultado?</h3>
                <p className="text-xs text-muted-foreground mb-4">Muéstrale a tu red cómo trabajas con IA</p>
                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <Button
                    variant="default"
                    className="flex-1"
                    onClick={() => {
                      trackGA('compartir_linkedin', { nivel: nivel.nivel, score: overallScore });
                      const summary = `Hice el diagnóstico de AI Fluency de BeTek Radar y obtuve ${nivel.nivel} con ${overallScore}/100. ¿Cuál es el tuyo? 👉 radar.betek.la`;
                      const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://radar.betek.la/diagnostico-individual')}&summary=${encodeURIComponent(summary)}`;
                      window.open(url, '_blank', 'noopener,noreferrer');
                    }}
                  >
                    <Linkedin className="w-4 h-4 mr-2" /> Compartir en LinkedIn
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText('https://radar.betek.la/diagnostico-individual');
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      } catch {
                        toast({ title: 'No pudimos copiar el enlace', variant: 'destructive' });
                      }
                    }}
                  >
                    <LinkIcon className="w-4 h-4 mr-2" /> {copiedLink ? '¡Copiado!' : 'Copiar enlace'}
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={downloadShareCard}
                  >
                    <Download className="w-4 h-4 mr-2" /> Descargar tarjeta
                  </Button>
                </div>
              </div>

              {/* ─── 2. RADAR DE LAS 4 DIMENSIONES ─── */}
              <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center justify-between gap-3 mb-1 flex-wrap">
                  <h2 className="font-heading text-lg font-bold text-foreground">Tu radar de Competencias en IA</h2>
                  <Badge variant={nivelBadge.variant} className={nivelBadge.className}>{nivelBadge.label}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-4">Puntuación por competencia</p>
                <RadarChartInd data={radarData} />
                <div className="grid grid-cols-2 gap-3 mt-4">
                  {DIMENSIONES_IND.map(dim => {
                    const dimScore = scores.dimensiones[dim.id] ?? 0;
                    return (
                      <div key={dim.id} className="flex items-center gap-2">
                        <span className="text-sm">{dim.icono}</span>
                        <span className="text-sm text-foreground font-medium flex-1">{dim.nombre}</span>
                        <span className="text-sm font-bold text-foreground">{dimScore}/100</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ─── 3. PUNTO CIEGO ─── */}
              {mostrarPuntoCiego ? (
                <div
                  className="rounded-xl p-6"
                  style={{
                    backgroundColor: `${weakestDim?.color}10`,
                    borderLeft: `4px solid ${weakestDim?.color || 'hsl(var(--primary))'}`,
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">🪞</span>
                    <h2 className="font-heading text-lg font-bold text-foreground">Tu punto ciego</h2>
                  </div>
                  <p className="text-sm text-foreground/90 leading-relaxed">{insightIncomodo}</p>
                  <p className="text-xs text-muted-foreground mt-3">
                    Dimensión más baja: {weakestDim?.icono} <strong>{weakestDim?.nombre}</strong> — {scores.dimensiones[weakestDimId]}%
                  </p>
                </div>
              ) : (
                <div
                  className="rounded-xl p-6"
                  style={{
                    backgroundColor: 'hsl(var(--primary) / 0.08)',
                    borderLeft: '4px solid hsl(var(--primary))',
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">🪞</span>
                    <h2 className="font-heading text-lg font-bold text-foreground">Tu punto ciego</h2>
                  </div>
                  <p className="text-sm text-foreground/90 leading-relaxed">
                    Tus 4 dimensiones están en nivel avanzado o referente. El riesgo ahora no es lo que no sabes — es no compartirlo. Considera ser el referente de IA de tu equipo.
                  </p>
                </div>
              )}

              {/* ─── 3.2 RECOMENDACIONES ACCIONABLES ─── */}
              {weakestDim && (() => {
                const dimKey = getDimensionKey(weakestDim.nombre);
                const nivelDim = getNivelDimension(scores.dimensiones[weakestDimId] ?? 0);
                const recomendacion = RECOMENDACIONES_INDIVIDUAL[dimKey]?.[nivelDim];
                if (!recomendacion) return null;
                return (
                  <div className="mt-6 rounded-xl p-6 bg-purple-500/5 border border-purple-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">🎯</span>
                      <h2 className="font-heading text-lg font-bold text-foreground">
                        Cómo mejorar tu {weakestDim.nombre}
                      </h2>
                    </div>
                    <p className="text-sm text-purple-300 mb-4">{recomendacion.titulo}</p>
                    <ol className="space-y-3">
                      {recomendacion.pasos.map((paso, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-purple-500/20 text-purple-300 text-sm font-bold flex items-center justify-center">
                            {i + 1}
                          </span>
                          <p className="text-sm text-gray-300 leading-relaxed pt-0.5">{paso}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })()}


              {/* ─── 3.5 COMPARTIR EN LINKEDIN ─── */}
              <ResultadoShareCard
                textoResultado={textoCompartirResultado}
                textoInvitar={textoInvitarRed}
                score={overallScore}
                nivel={nivel.nivel}
                fortaleza={fortalezaDim.nombre}
                onDownloadAndShare={handleDownloadBadge}
              />

              {/* ─── 4. ACCIONES POST-RESULTADO ─── */}
              {!token && (
                <EmailDomainMatchBanner email={gateEmail} diagId={diagId} isLoggedIn={isAuthenticated} />
              )}

              {token && identityData.email && (
                <p className="text-sm text-muted-foreground text-center">
                  ✅ Tu resultado fue enviado a {identityData.email}
                </p>
              )}
            </>
          );
        })()}

        {savedToCompany && (
          <div className="rounded-xl border border-success/30 bg-success/5 p-6 text-center">
            <span className="text-3xl mb-3 block">✅</span>
            <h3 className="font-heading text-lg font-bold text-foreground mb-2">¡Tu diagnóstico está guardado!</h3>
            <p className="text-sm text-muted-foreground">Tu resultado está vinculado a tu empresa y te lo enviamos a tu correo.</p>
          </div>
        )}



        {/* Repetir / Inicio */}
        <div className="text-center pb-8">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => {
              sessionStorage.removeItem('diagnostico_individual');
              setPhase('intro'); setCurrentQ(0); setRespuestas({}); setEscenarioIdx({}); setPerfilRespuestas({}); setCurrentPerfilQ(0); setSavedToCompany(false);
            }}>🔄 Hacer de nuevo</Button>
            <Link to="/"><Button variant="ghost" size="sm">← Volver al inicio</Button></Link>
          </div>
        </div>
      </main>

      {/* Off-screen badge for download capture */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          left: -9999,
          top: 0,
          opacity: 0,
          pointerEvents: 'none',
        }}
      >
        <BadgeCard
          nivel={nivel.nivel}
          score={overallScore}
          scores={{
            DEL: scores.dimensiones.DEL ?? 0,
            DES: scores.dimensiones.DES ?? 0,
            DIS: scores.dimensiones.DIS ?? 0,
            DIL: scores.dimensiones.DIL ?? 0,
          }}
        />
      </div>

      <AppFooter />
    </div>
  );
}