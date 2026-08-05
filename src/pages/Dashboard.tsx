import { useEffect, useState } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { RadarChart } from '@/components/RadarChart';
import { RadarChartCiber } from '@/components/RadarChartCiber';
import { ScoreRing } from '@/components/ScoreRing';
import { AlineacionOrgEquipo } from '@/components/AlineacionOrgEquipo';
import { DimensionCard } from '@/components/DimensionCard';
import { DIMENSIONES } from '@/data/diagnostico-preguntas';
import {
  DIMENSIONES_CIBER,
  getNivelCiber,
  COLOR_PRIMARIO_CIBER,
  COLORES_NIVEL_CIBER,
  recomendarFormacionCiber,
} from '@/utils/scoringCiber';
import { getProgramasRecomendados, getWorstDimLabels, formatCOP, type Programa } from '@/data/programas';
import { getPlan } from '@/data/planes';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { trackEvento } from '@/lib/tracking';
import { UserMenu } from '@/components/UserMenu';
import { Progress } from '@/components/ui/progress';
import { InvitePanel } from '@/components/InvitePanel';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@supabase/supabase-js';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { trackGA } from '@/lib/gtag';
import { ReporteIndividualModal } from '@/components/ReporteIndividualModal';


interface Referido {
  id: string; nombre_colaborador: string; nombre_empresa: string;
  contacto_nombre: string | null; contacto_email: string; contacto_whatsapp: string | null;
  score_colaborador: number | null; nivel_colaborador: string | null;
  tipo_rol: string | null; estado: string | null; created_at: string;
}

interface DiagnosticoOrg {
  id: string; scores: Record<string, number> | null; nivel: string | null; created_at: string;
}

interface DiagnosticoInd {
  id: string; scores: Record<string, number> | null; perfil_id: string | null;
  area: string | null; created_at: string; completado_en: string | null;
  nombre?: string | null; email?: string | null; origen?: string | null;
}

interface Invitacion {
  id: string; email: string; nombre: string | null; area: string | null;
  cargo: string | null; token: string; usada: boolean | null; created_at: string; expira_en: string | null;
}

function findCompletedDiag(inv: Invitacion, diagInds: DiagnosticoInd[]): DiagnosticoInd | undefined {
  const invEmail = (inv.email || '').toLowerCase().trim();
  if (invEmail.endsWith('@diagnostico-publico.local')) {
    // Anonymous public-link invitations encode the diagnostic id in the email: anonimo+<UUID>@...
    const m = invEmail.match(/^anonimo\+([0-9a-f-]+)@/);
    if (m) {
      const byId = diagInds.find(d => d.completado_en && d.id === m[1]);
      if (byId) return byId;
    }
    return undefined;
  }
  if (invEmail) {
    const byEmail = diagInds.find(d => d.completado_en && (d.email || '').toLowerCase().trim() === invEmail);
    if (byEmail) return byEmail;
  }
  return undefined;
}

function getEstadoColaborador(inv: Invitacion, diagInds: DiagnosticoInd[]) {
  const completed = findCompletedDiag(inv, diagInds);
  if (completed || inv.usada) return { label: 'Completado', icon: '✅', color: 'text-success' };
  const age = Date.now() - new Date(inv.created_at).getTime();
  if (age > 3600000) return { label: 'Pendiente', icon: '⏳', color: 'text-warning' };
  return { label: 'Pendiente', icon: '⏳', color: 'text-muted-foreground' };
}

function getNivelDimension(score: number): string {
  if (score < 33) return 'En desarrollo';
  if (score < 66) return 'Adoptando';
  return 'Liderando';
}

function UpsellBlock({ feature, planName }: { feature: string; planName: string }) {
  const navigate = useNavigate();
  useEffect(() => { trackEvento('upsell_visto', { metadata: { feature } }); }, [feature]);
  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-6 text-center">
      <span className="text-2xl mb-2 block">🔒</span>
      <p className="text-sm font-medium text-foreground mb-1">{feature} disponible en plan {planName}</p>
      <p className="text-xs text-muted-foreground mb-4">Actualiza para desbloquear esta funcionalidad.</p>
      <Button size="sm" variant="outline" onClick={() => { trackEvento('upsell_cliqueado', { metadata: { feature } }); navigate('/planes'); }}>Servicios ›</Button>
    </div>
  );
}

type TabId = 'empresa' | 'equipo' | 'brecha' | 'cursos';

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<{ nombre: string; empresa_id: string } | null>(null);
  const [empresa, setEmpresa] = useState<{ nombre: string; plan: string } | null>(null);
  const [diagnosticos, setDiagnosticos] = useState<DiagnosticoOrg[]>([]);
  const [diagInds, setDiagInds] = useState<DiagnosticoInd[]>([]);
  const [invitaciones, setInvitaciones] = useState<Invitacion[]>([]);
  const [referidos, setReferidos] = useState<Referido[]>([]);
  const [isAdminBetek, setIsAdminBetek] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('empresa');
  const [productoActivo, setProductoActivo] = useState<'ia' | 'ciber'>('ia');
  const [ciberDiag, setCiberDiag] = useState<{ scores: Record<string, number>; nivel: string | null; created_at: string } | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reporteIndId, setReporteIndId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('todos');
  const [estadoFilter, setEstadoFilter] = useState('todos');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) { navigate('/login'); return; }
      setUser(session.user);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { navigate('/login'); return; }
      setUser(session.user);
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchAllData = async (userId: string) => {
    const { data: perfilData } = await supabase.from('perfiles').select('nombre, empresa_id').eq('id', userId).single();
    if (perfilData) {
      setPerfil(perfilData);
      if (perfilData.empresa_id) {
        const [empRes, diagRes, indRes, invRes, ciberRes] = await Promise.all([
          supabase.from('empresas').select('nombre, plan').eq('id', perfilData.empresa_id).single(),
          supabase.from('diagnosticos_org').select('id, scores, nivel, created_at').eq('empresa_id', perfilData.empresa_id).order('created_at', { ascending: false }),
          supabase.from('diagnosticos_ind').select('id, scores, perfil_id, area, created_at, completado_en, nombre, email, origen').eq('empresa_id', perfilData.empresa_id).order('created_at', { ascending: false }),
          supabase.from('invitaciones').select('id, email, nombre, area, cargo, token, usada, created_at, expira_en').eq('empresa_id', perfilData.empresa_id).order('created_at', { ascending: false }),
          supabase.from('ciber_diagnosticos_org' as any).select('scores, nivel, created_at').eq('empresa_id', perfilData.empresa_id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        ]);
        setEmpresa(empRes.data);
        setDiagnosticos((diagRes.data as DiagnosticoOrg[]) || []);
        setDiagInds((indRes.data as DiagnosticoInd[]) || []);
        setInvitaciones((invRes.data as Invitacion[]) || []);
        if (ciberRes.data) setCiberDiag(ciberRes.data as any);
      }
    }
    const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', userId);
    const isBetek = roles?.some(r => r.role === 'admin_betek') ?? false;
    setIsAdminBetek(isBetek);
    if (isBetek) {
      const { data: refData } = await supabase.from('referidos' as any).select('*').order('created_at', { ascending: false });
      setReferidos((refData as unknown as Referido[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    trackEvento('dashboard_visitado', { perfil_id: user.id });
    fetchAllData(user.id);
  }, [user]);

  const refreshTeamData = async () => {
    if (!perfil?.empresa_id) return;
    const [indRes, invRes] = await Promise.all([
      supabase.from('diagnosticos_ind').select('id, scores, perfil_id, area, created_at, completado_en, nombre, email, origen').eq('empresa_id', perfil.empresa_id).order('created_at', { ascending: false }),
      supabase.from('invitaciones').select('id, email, nombre, area, cargo, token, usada, created_at, expira_en').eq('empresa_id', perfil.empresa_id).order('created_at', { ascending: false }),
    ]);
    setDiagInds((indRes.data as DiagnosticoInd[]) || []);
    setInvitaciones((invRes.data as Invitacion[]) || []);
  };

  const updateReferidoEstado = async (id: string, estado: string) => {
    await supabase.from('referidos' as any).update({ estado } as any).eq('id', id);
    setReferidos(prev => prev.map(r => r.id === id ? { ...r, estado } : r));
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return 'hace minutos';
    if (hours < 24) return `hace ${hours}h`;
    return `hace ${Math.floor(hours / 24)}d`;
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="text-muted-foreground">Cargando...</div></div>;
  }

  const plan = getPlan(empresa?.plan || 'free');
  const lastDiag = diagnosticos[0];
  const lastScores = lastDiag?.scores as Record<string, number> | undefined;
  const completedDiagInds = diagInds.filter(d => d.completado_en);
  const shareableLink = perfil?.empresa_id ? `${window.location.origin}/diagnostico-individual?token=${perfil.empresa_id}` : '';

  const evolutionData = diagnosticos.length > 1
    ? [...diagnosticos].reverse().map(d => ({
        fecha: new Date(d.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }),
        score: (d.scores as any)?.overall ?? 0,
      }))
    : null;

  // Team tab data
  const areas = Array.from(new Set(invitaciones.map(i => i.area).filter(Boolean) as string[])).sort();
  const matchedDiagIds = new Set<string>();
  const fromInvs = invitaciones.map(inv => {
    const estado = getEstadoColaborador(inv, diagInds);
    const match = findCompletedDiag(inv, diagInds);
    if (match) matchedDiagIds.add(match.id);
    const fecha = match?.completado_en ?? inv.created_at;
    return {
      ...inv,
      estado,
      score: (match?.scores as any)?.overall as number | undefined,
      fecha,
      isOrphan: false,
      diagId: match?.id ?? null,
      origen: (match as any)?.origen ?? null,
    };
  });
  // Diagnósticos completados sin invitación asociada (link público sin identidad)
  const orphans = diagInds
    .filter(d => d.completado_en && !matchedDiagIds.has(d.id))
    .map((d: any) => ({
      id: `orphan-${d.id}`,
      email: d.email || '—',
      nombre: d.nombre || null,
      area: d.area,
      cargo: null,
      token: '',
      usada: true as boolean | null,
      created_at: d.created_at,
      expira_en: null,
      estado: { label: 'Completado', icon: '✅', color: 'text-success' },
      score: (d.scores as any)?.overall as number | undefined,
      fecha: d.completado_en as string,
      isOrphan: !d.nombre && (!d.email || String(d.email).endsWith('@diagnostico-publico.local')),
      diagId: d.id as string,
      origen: (d.origen as string | null) ?? null,
    }));
  const enrichedInvs = [...fromInvs, ...orphans];
  const indCount = enrichedInvs.filter(e => e.estado.label === 'Completado').length;

  // Anonymous numbering map for non-token diagnostics
  const anonMapDash = (() => {
    const completados = [...diagInds]
      .filter(d => d.completado_en)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const map = new Map<string, string>();
    completados.forEach((d, i) => map.set(d.id, `Colaborador ${i + 1}`));
    return map;
  })();
  const filteredInvs = enrichedInvs.filter(e => {
    if (search) {
      const q = search.toLowerCase();
      if (!(e.email.toLowerCase().includes(q) || (e.nombre || '').toLowerCase().includes(q))) return false;
    }
    if (areaFilter !== 'todos' && e.area !== areaFilter) return false;
    if (estadoFilter !== 'todos') {
      const map: Record<string, string> = { completado: 'Completado', pendiente: 'Pendiente' };
      if (e.estado.label !== map[estadoFilter]) return false;
    }
    return true;
  });

  const copyLink = () => {
    navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Tab button styles
  const tabStyle = (active: boolean): React.CSSProperties => ({
    background: active ? '#6C46EB' : '#1E2D45',
    color: '#FFFFFF',
    border: active ? '1px solid #6C46EB' : '1px solid rgba(255,255,255,0.20)',
    borderRadius: '10px',
    padding: '10px 20px',
    fontWeight: 700,
    fontSize: '14px',
    cursor: 'pointer',
  });

  return (
    <div className="min-h-screen bg-background">
      {/* HEADER */}
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <UserMenu
            userName={perfil?.nombre || ''}
            userEmail={user?.email || ''}
            empresaNombre={empresa?.nombre}
            planNombre={plan.nombre}
            planSlug={empresa?.plan || 'free'}
          />
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Email confirmation banner */}
        {user && user.email_confirmed_at === undefined && (
          <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 flex items-center justify-between gap-4">
            <p className="text-sm text-foreground">
              ⚠️ Confirma tu correo para activar todas las funciones.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await supabase.auth.resend({ type: 'signup', email: user.email! });
                toast({ title: 'Correo de confirmación reenviado' });
              }}
            >
              Reenviar correo de confirmación
            </Button>
          </div>
        )}
        {/* Title row */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-foreground">{empresa?.nombre || 'Mi empresa'}</h2>
            <p className="text-muted-foreground text-sm">
              {productoActivo === 'ia'
                ? 'Dashboard de preparación para la IA'
                : 'Dashboard de preparación en ciberseguridad'}
            </p>
          </div>
          <Button
            onClick={() => navigate(productoActivo === 'ia' ? '/diagnostico' : '/diagnostico-ciber')}
            style={productoActivo === 'ciber' ? { background: COLOR_PRIMARIO_CIBER, borderColor: COLOR_PRIMARIO_CIBER } : undefined}
          >
            + Nuevo diagnóstico
          </Button>
        </div>

        {/* PRODUCT TOGGLE — Radar IA / Radar Ciber */}
        <div
          className="inline-flex p-1 rounded-xl border border-border bg-card w-fit"
          role="tablist"
          aria-label="Seleccionar producto"
        >
          <button
            onClick={() => setProductoActivo('ia')}
            style={{
              background: productoActivo === 'ia' ? '#6C46EB' : 'transparent',
              color: '#FFFFFF',
              borderRadius: '8px',
              padding: '8px 18px',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              border: 'none',
              transition: 'background 0.2s',
            }}
          >
            🤖 Radar IA
          </button>
          <button
            onClick={() => setProductoActivo('ciber')}
            style={{
              background: productoActivo === 'ciber' ? COLOR_PRIMARIO_CIBER : 'transparent',
              color: '#FFFFFF',
              borderRadius: '8px',
              padding: '8px 18px',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              border: 'none',
              transition: 'background 0.2s',
            }}
          >
            🛡️ Radar Ciber
          </button>
        </div>

        {/* TAB BUTTONS — custom, no shadcn Tabs */}
        <div className="flex gap-2 flex-wrap">
          <button style={tabStyle(activeTab === 'empresa')} onClick={() => setActiveTab('empresa')}>
            📊 Diagnóstico de la empresa
          </button>
          <button style={tabStyle(activeTab === 'equipo')} onClick={() => setActiveTab('equipo')}>
            👥 Diagnósticos del equipo
          </button>
          <button style={tabStyle(activeTab === 'brecha')} onClick={() => setActiveTab('brecha')}>
            🎯 Alineación Org-Equipo
          </button>
          <button style={tabStyle(activeTab === 'cursos')} onClick={() => setActiveTab('cursos')}>
            🎓 Cursos recomendados
          </button>
        </div>

        {/* ═══════════════════════════════════════════ */}
        {/* TAB 1 — Diagnóstico de la empresa          */}
        {/* ═══════════════════════════════════════════ */}
        {activeTab === 'empresa' && productoActivo === 'ia' && (
          <div className="space-y-6">
            {lastDiag && lastScores ? (
              <>
                {/* Score + Radar side by side */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="rounded-lg bg-card p-6 border border-border flex flex-col items-center justify-center">
                    <h4 className="font-heading text-base font-bold text-foreground mb-4">Score general</h4>
                    <ScoreRing score={lastScores.overall ?? 0} size={180} strokeWidth={10} />
                    <div className="mt-4">
                      <span className="text-sm font-medium text-muted-foreground">Nivel: </span>
                      <span className="text-sm font-bold text-foreground">{lastDiag.nivel}</span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-card p-6 border border-border">
                    <h4 className="font-heading text-base font-bold text-foreground mb-4">Radar de preparación para la IA</h4>
                    <RadarChart scores={lastScores} />
                  </div>
                </div>

                {/* CTA: Hablar con un asesor */}
                <div className="rounded-lg border border-primary/30 bg-card-secondary p-6 flex flex-col items-center text-center gap-3">
                  <span className="text-3xl" aria-hidden="true">📅</span>
                  <h4 className="font-heading text-lg font-bold text-foreground">¿Quieres entender mejor tus resultados?</h4>
                  <p className="text-sm text-muted-foreground max-w-xl">
                    Un asesor de BeTek puede acompañarte a interpretar el diagnóstico y definir los siguientes pasos para tu equipo.
                  </p>
                  <a
                    href="https://outlook.office.com/book/RadarIAContactaunasesor@betek.la/?ismsaljsauthenabled"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackGA('clic_asesor', { empresa_id: perfil?.empresa_id })}
                    className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 text-sm font-medium transition-colors"
                  >
                    Hablar con un asesor de BeTek_
                  </a>
                  <p className="text-xs text-muted-foreground">Sesión gratuita de 30 minutos — sin compromiso</p>
                </div>

                {/* 6 dimension cards with progress bar + status label */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {Object.entries(DIMENSIONES).map(([key, dim]) => {
                    const score = lastScores[key] ?? 0;
                    const nivel = getNivelDimension(score);
                    return (
                      <div key={key} className="rounded-lg bg-card p-4 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-lg">{dim.icon}</span>
                          <span className="text-sm font-bold text-foreground">{dim.nombre}</span>
                        </div>
                        <p className="text-2xl font-heading font-extrabold text-foreground mb-2">{score}</p>
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden mb-2">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${score}%`,
                              background: `hsl(var(--primary))`,
                            }}
                          />
                        </div>
                        <span className={`text-xs font-medium ${
                          nivel === 'Liderando' ? 'text-success' :
                          nivel === 'Adoptando' ? 'text-primary' :
                          'text-warning'
                        }`}>
                          {nivel}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* History or single-diagnostic note */}
                {diagnosticos.length > 1 ? (
                  <div className="rounded-lg bg-card p-6 border border-border space-y-6">
                    <h4 className="font-heading text-base font-bold text-foreground">Historial de diagnósticos organizacionales</h4>
                    {evolutionData && (
                      <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={evolutionData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="fecha" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                            <Tooltip />
                            <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left py-2 text-muted-foreground font-medium">Fecha</th>
                            <th className="text-left py-2 text-muted-foreground font-medium">Score</th>
                            <th className="text-left py-2 text-muted-foreground font-medium">Nivel</th>
                            <th className="text-left py-2 text-muted-foreground font-medium">Acciones</th>
                          </tr>
                        </thead>
                        <tbody>
                          {diagnosticos.map(d => {
                            const s = d.scores as Record<string, number> | null;
                            return (
                              <tr key={d.id} className="border-b border-border/50">
                                <td className="py-3 text-foreground">{new Date(d.created_at).toLocaleDateString('es-CO')}</td>
                                <td className="py-3 font-bold text-foreground">{s?.overall ?? '—'}</td>
                                <td className="py-3 text-foreground">{d.nivel}</td>
                                <td className="py-3"><Button variant="ghost" size="sm" className="text-xs h-7">Ver detalle</Button></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg bg-card/50 border border-border/50 p-4 text-center">
                    <p className="text-sm text-muted-foreground">
                      📅 Rediagnostica en 3-6 meses para ver tu evolución
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-lg bg-card p-12 border border-border text-center">
                <span className="text-4xl block mb-4">📊</span>
                <p className="text-foreground font-medium mb-2">Aún no tienes diagnósticos organizacionales</p>
                <p className="text-sm text-muted-foreground mb-6">Descubre el nivel de preparación para la IA de tu empresa en 10 minutos.</p>
                <Button onClick={() => navigate('/diagnostico')}>Hacer primer diagnóstico ›</Button>
              </div>
            )}

            {/* Benchmarking upsell */}
            {!plan.benchmarking && <UpsellBlock feature="Benchmarking sectorial" planName="Growth" />}
          </div>
        )}

        {/* ═══════════════════════════════════════════ */}
        {/* TAB 1 (CIBER) — Diagnóstico organizacional */}
        {/* ═══════════════════════════════════════════ */}
        {activeTab === 'empresa' && productoActivo === 'ciber' && (
          <div className="space-y-6">
            {ciberDiag && ciberDiag.scores ? (
              <>
                <div className="grid lg:grid-cols-2 gap-6">
                  <div
                    className="rounded-lg p-6 border flex flex-col items-center justify-center"
                    style={{
                      background: 'hsl(var(--card))',
                      borderColor: `${COLOR_PRIMARIO_CIBER}40`,
                    }}
                  >
                    <h4 className="font-heading text-base font-bold text-foreground mb-4">Score general</h4>
                    <div
                      className="flex items-center justify-center rounded-full"
                      style={{
                        width: 180,
                        height: 180,
                        background: `conic-gradient(${COLOR_PRIMARIO_CIBER} ${(ciberDiag.scores.overall ?? 0) * 3.6}deg, hsl(var(--muted)) 0deg)`,
                      }}
                    >
                      <div
                        className="flex items-center justify-center rounded-full bg-card"
                        style={{ width: 150, height: 150 }}
                      >
                        <span className="font-heading text-4xl font-extrabold text-foreground">
                          {ciberDiag.scores.overall ?? 0}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <span className="text-sm font-medium text-muted-foreground">Nivel: </span>
                      <span
                        className="text-sm font-bold"
                        style={{ color: COLORES_NIVEL_CIBER[ciberDiag.nivel ?? ''] ?? COLOR_PRIMARIO_CIBER }}
                      >
                        {ciberDiag.nivel ?? getNivelCiber(ciberDiag.scores.overall ?? 0)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-card p-6 border border-border">
                    <h4 className="font-heading text-base font-bold text-foreground mb-4">
                      Radar de preparación en ciberseguridad
                    </h4>
                    <RadarChartCiber scores={ciberDiag.scores} />
                  </div>
                </div>

                {/* 6 dimensiones Ciber */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {DIMENSIONES_CIBER.map((dim) => {
                    const score = ciberDiag.scores[dim.codigo] ?? 0;
                    return (
                      <div key={dim.codigo} className="rounded-lg bg-card p-4 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-lg">{dim.icon}</span>
                          <span className="text-sm font-bold text-foreground">{dim.nombre}</span>
                        </div>
                        <p className="text-2xl font-heading font-extrabold text-foreground mb-2">{score}</p>
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${score}%`, background: COLOR_PRIMARIO_CIBER }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* CTA asesor Ciber */}
                <div
                  className="rounded-lg border p-6 flex flex-col items-center text-center gap-3"
                  style={{
                    borderColor: `${COLOR_PRIMARIO_CIBER}50`,
                    background: 'hsl(var(--card-secondary, var(--card)))',
                  }}
                >
                  <span className="text-3xl" aria-hidden="true">🛡️</span>
                  <h4 className="font-heading text-lg font-bold text-foreground">
                    ¿Quieres fortalecer la postura ciber de tu organización?
                  </h4>
                  <p className="text-sm text-muted-foreground max-w-xl">
                    Un asesor de BeTek puede ayudarte a interpretar los resultados y diseñar un plan de formación a medida.
                  </p>
                  <a
                    href="https://outlook.office.com/book/RadarIAContactaunasesor@betek.la/?ismsaljsauthenabled"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-md h-10 px-5 text-sm font-medium transition-colors text-white hover:opacity-90"
                    style={{ background: COLOR_PRIMARIO_CIBER }}
                  >
                    Hablar con un asesor de BeTek_
                  </a>
                </div>
              </>
            ) : (
              <div className="rounded-lg bg-card p-12 border border-border text-center">
                <span className="text-4xl block mb-4">🛡️</span>
                <p className="text-foreground font-medium mb-2">
                  Aún no tienes diagnósticos de ciberseguridad
                </p>
                <p className="text-sm text-muted-foreground mb-6">
                  Mide la postura de tu organización frente a riesgos digitales y de IA en 10 minutos.
                </p>
                <Button
                  onClick={() => navigate('/diagnostico-ciber')}
                  style={{ background: COLOR_PRIMARIO_CIBER, borderColor: COLOR_PRIMARIO_CIBER }}
                >
                  Hacer diagnóstico Ciber ›
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════ */}
        {/* TAB 2 — Diagnósticos del equipo            */}
        {/* ═══════════════════════════════════════════ */}
        {activeTab === 'equipo' && productoActivo === 'ia' && (
          <div className="space-y-6">
            {/* Counter */}
            <div className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Diagnósticos completados</span>
                <span className="text-sm font-bold text-foreground">{indCount} / {plan.diagnosticos_ind === Infinity ? '∞' : plan.diagnosticos_ind}</span>
              </div>
              <Progress value={plan.diagnosticos_ind === Infinity ? 0 : Math.min((indCount / plan.diagnosticos_ind) * 100, 100)} className="h-2 mb-2" />
              <p className="text-xs text-muted-foreground">
                Los cupos se descuentan solo cuando un colaborador completa el diagnóstico, no al enviar la invitación.
              </p>
            </div>

            {indCount > 0 || invitaciones.length > 0 ? (
              <>
                {/* Invite button + link */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <Button onClick={() => setInviteOpen(true)}>+ Invitar colaboradores</Button>
                  <div className="flex items-center gap-2">
                    <code className="text-xs bg-muted px-3 py-2 rounded-md text-muted-foreground max-w-[300px] truncate">{shareableLink}</code>
                    <Button variant="outline" size="sm" onClick={copyLink}>{copied ? '✅ Copiado' : '📋 Copiar'}</Button>
                  </div>
                </div>

                {/* Filters */}
                <div className="flex gap-3 flex-wrap">
                  <Input placeholder="Buscar por nombre o correo..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
                  {areas.length > 0 && (
                    <Select value={areaFilter} onValueChange={setAreaFilter}>
                      <SelectTrigger className="w-40"><SelectValue placeholder="Área" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todos">Todas las áreas</SelectItem>
                        {areas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                  <Select value={estadoFilter} onValueChange={setEstadoFilter}>
                    <SelectTrigger className="w-40"><SelectValue placeholder="Estado" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="completado">Completado</SelectItem>
                      <SelectItem value="pendiente">Pendiente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Team table */}
                <div className="rounded-lg bg-card border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Nombre</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Área</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Estado</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Score</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Fecha</th>
                          <th className="text-left py-3 px-4 text-muted-foreground font-medium">Reporte</th>

                        </tr>
                      </thead>
                      <tbody>
                        {filteredInvs.map(row => (
                          <tr key={row.id} className="border-b border-border/50">
                            <td className="py-3 px-4">
                              <div>
                                <p className="text-foreground font-medium">
                                  {row.origen === 'token'
                                    ? (row.nombre || row.email)
                                    : (anonMapDash.get(row.diagId ?? row.id.replace('orphan-', '')) ?? <span className="italic opacity-60">Colaborador</span>)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {row.origen === 'token' ? row.email : <span className="italic opacity-60">Anonimizado</span>}
                                </p>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">{row.area || '—'}</td>
                            <td className="py-3 px-4">
                              <span className={`text-xs font-medium ${row.estado.color}`}>{row.estado.icon} {row.estado.label}</span>
                            </td>
                            <td className="py-3 px-4 font-bold text-foreground">{row.score != null ? `${row.score}/100` : '—'}</td>
                            <td className="py-3 px-4 text-muted-foreground text-xs">{new Date(row.fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</td>
                            <td className="py-3 px-4">
                              {row.diagId && diagInds.find(d => d.id === row.diagId)?.scores ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                  onClick={() => {
                                    trackGA('descargar_reporte_colaborador', { diag_id: row.diagId });
                                    setReporteIndId(row.diagId);
                                  }}
                                >
                                  📄 PDF
                                </Button>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </td>

                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              /* Empty state */
              <>
              <div className="rounded-lg bg-card p-12 border border-border text-center space-y-4">
                <span className="text-4xl block">👥</span>
                <p className="text-foreground font-medium">Nadie del equipo se ha diagnosticado aún</p>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Invita a tu equipo para ver las habilidades reales de cada persona y compararlas con la percepción directiva del diagnóstico de la empresa.
                </p>
                <Button onClick={() => setInviteOpen(true)}>+ Invitar colaboradores ›</Button>

                {shareableLink && (
                  <div className="pt-4 border-t border-border mt-4">
                    <p className="text-sm text-muted-foreground mb-2">O comparte el link directamente:</p>
                    <div className="flex gap-2 items-center justify-center">
                      <code className="text-xs bg-muted px-3 py-2 rounded-md text-muted-foreground max-w-[340px] truncate">{shareableLink}</code>
                      <Button variant="outline" size="sm" onClick={copyLink}>{copied ? '✅ Copiado' : '📋 Copiar'}</Button>
                    </div>
                  </div>
                )}
              </div>
              </>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════ */}
        {/* TAB 3 — Alineación Org-Equipo              */}
        {/* ═══════════════════════════════════════════ */}
        {activeTab === 'brecha' && productoActivo === 'ia' && (
          <div className="space-y-6">
            <AlineacionOrgEquipo
              orgScores={lastScores ?? null}
              indScores={diagInds.filter(d => d.scores).map(d => d.scores as Record<string, number>)}
              shareableLink={shareableLink}
            />
          </div>
        )}

        {/* ═══════════════════════════════════════════ */}
        {/* TAB 4 — Cursos recomendados                */}
        {/* ═══════════════════════════════════════════ */}
        {/* Placeholder Ciber para Equipo y Brecha — diagnóstico individual ciber aún no disponible */}
        {(activeTab === 'equipo' || activeTab === 'brecha') && productoActivo === 'ciber' && (
          <div
            className="rounded-lg p-12 border text-center space-y-3"
            style={{
              background: 'hsl(var(--card))',
              borderColor: `${COLOR_PRIMARIO_CIBER}40`,
            }}
          >
            <span className="text-4xl block">🛡️</span>
            <p className="text-foreground font-bold">Próximamente</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              El diagnóstico individual de ciberseguridad estará disponible pronto. Por ahora puedes evaluar la postura de la organización completa.
            </p>
          </div>
        )}

        {activeTab === 'cursos' && productoActivo === 'ciber' && (
          <div className="space-y-6">
            {ciberDiag && ciberDiag.scores ? (() => {
              const reco = recomendarFormacionCiber(ciberDiag.scores);
              return (
                <>
                  <div>
                    <h3 className="font-heading text-xl font-bold text-foreground mb-1">
                      Formación ciber recomendada para {empresa?.nombre || 'tu organización'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Basada en las brechas detectadas en su diagnóstico de ciberseguridad.
                    </p>
                  </div>
                  <div
                    className="rounded-xl border p-6 bg-card flex flex-col gap-3"
                    style={{ borderColor: `${COLOR_PRIMARIO_CIBER}50` }}
                  >
                    <span
                      className="self-start text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ background: `${COLOR_PRIMARIO_CIBER}20`, color: COLOR_PRIMARIO_CIBER }}
                    >
                      Ciberseguridad
                    </span>
                    <h4 className="text-lg font-bold text-foreground">{reco.titulo}</h4>
                    <p className="text-sm text-muted-foreground">
                      <strong className="text-foreground">Público objetivo:</strong> {reco.publico}
                    </p>
                    <a
                      href="https://outlook.office.com/book/RadarIAContactaunasesor@betek.la/?ismsaljsauthenabled"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-md h-10 px-5 text-sm font-medium text-white hover:opacity-90 transition-colors w-fit"
                      style={{ background: COLOR_PRIMARIO_CIBER }}
                    >
                      Solicitar propuesta_
                    </a>
                  </div>
                </>
              );
            })() : (
              <div className="rounded-lg bg-card p-12 border border-border text-center space-y-4">
                <span className="text-4xl block">🛡️</span>
                <p className="text-foreground font-bold text-lg">Haz primero el diagnóstico ciber</p>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Para recibir recomendaciones de formación, necesitamos conocer la postura de seguridad de tu organización.
                </p>
                <Button
                  onClick={() => navigate('/diagnostico-ciber')}
                  style={{ background: COLOR_PRIMARIO_CIBER, borderColor: COLOR_PRIMARIO_CIBER }}
                >
                  Hacer diagnóstico ciber ›
                </Button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'cursos' && productoActivo === 'ia' && (
          <div className="space-y-6">
            {lastDiag && lastScores ? (() => {
              const recommended = getProgramasRecomendados(lastScores);
              const worstLabels = getWorstDimLabels(lastScores);
              const toggleCourse = (id: string) => {
                setSelectedCourseIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
              };
              return (
                <>
                  <div>
                    <h3 className="font-heading text-xl font-bold text-foreground mb-1">
                      Programas recomendados para {empresa?.nombre || 'tu empresa'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Basados en las brechas detectadas en su diagnóstico — dimensiones más bajas: {worstLabels.join(' y ')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Selecciona varios programas y cotízalos juntos.
                    </p>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {recommended.map(p => {
                      const matchDim = p.dimLabels.find(d => worstLabels.includes(d));
                      const isSelected = selectedCourseIds.includes(p.id);
                      return (
                        <div
                          key={p.id}
                          className={`rounded-xl border bg-card p-5 flex flex-col transition-all ${
                            isSelected ? 'border-primary ring-1 ring-primary/30' : 'border-border'
                          }`}
                        >
                          {matchDim && (
                            <span className="self-start text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary mb-2">
                              Recomendado para tu brecha en {matchDim}
                            </span>
                          )}
                          <span
                            className="self-start text-[10px] font-bold px-2 py-0.5 rounded-full mb-2"
                            style={{ backgroundColor: `${p.lineaColor}20`, color: p.lineaColor }}
                          >
                            {p.linea}
                          </span>
                          <h4 className="text-base font-bold text-foreground mb-2">{p.nombre}</h4>
                          <p className="text-sm text-muted-foreground mb-3 flex-1">{p.descripcion}</p>
                          <p className="text-xs text-muted-foreground mb-1">Duración: {p.duraciones.map(d => `${d}h`).join(' / ')}</p>
                          <p className="text-sm font-bold text-foreground mb-3">Desde {formatCOP(p.precioBase)} / grupo</p>
                          <Button
                            variant={isSelected ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => toggleCourse(p.id)}
                          >
                            {isSelected ? '✓ Seleccionado' : 'Agregar a cotización'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                  <div className="sticky bottom-4 z-10 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-border bg-card/95 backdrop-blur p-4 shadow-lg">
                    <p className="text-sm text-foreground">
                      {selectedCourseIds.length === 0
                        ? 'Selecciona uno o más programas para cotizar.'
                        : `${selectedCourseIds.length} programa${selectedCourseIds.length > 1 ? 's' : ''} seleccionado${selectedCourseIds.length > 1 ? 's' : ''}.`}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => navigate('/cursos')}
                      >
                        Ver catálogo completo
                      </Button>
                      <Button
                        disabled={selectedCourseIds.length === 0}
                        onClick={() => navigate('/cursos', { state: { selectedIds: selectedCourseIds, openCotizador: true } })}
                      >
                        Cotizar {selectedCourseIds.length > 0 ? `(${selectedCourseIds.length})` : ''} ›
                      </Button>
                    </div>
                  </div>
                </>
              );
            })() : (
              <div className="rounded-lg bg-card p-12 border border-border text-center space-y-4">
                <span className="text-4xl block">🎓</span>
                <p className="text-foreground font-bold text-lg">Haz primero el diagnóstico de tu empresa</p>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Para recibir recomendaciones personalizadas, necesitamos conocer las brechas de tu organización.
                </p>
                <Button onClick={() => navigate('/diagnostico')}>Hacer diagnóstico ahora ›</Button>
              </div>
            )}
          </div>
        )}

        {/* Referidos panel for admin_betek — always visible below tabs */}
        {isAdminBetek && referidos.length > 0 && (
          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">🎯 Referidos por contactar</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 text-muted-foreground font-medium">Empresa</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Contacto</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Email</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Score</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Estado</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Fecha</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {referidos.map(r => (
                    <tr key={r.id} className="border-b border-border/50">
                      <td className="py-3 text-foreground font-medium">{r.nombre_empresa}</td>
                      <td className="py-3 text-foreground">{r.contacto_nombre || r.nombre_colaborador}</td>
                      <td className="py-3 text-muted-foreground">{r.contacto_email}</td>
                      <td className="py-3 font-bold text-foreground">
                        {r.score_colaborador !== null ? `${r.score_colaborador}/100` : '—'}
                        {r.nivel_colaborador && <span className="text-xs text-muted-foreground ml-1">— {r.nivel_colaborador}</span>}
                      </td>
                      <td className="py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          r.estado === 'pendiente' ? 'bg-warning/10 text-warning' :
                          r.estado === 'contactado' ? 'bg-primary/10 text-primary' :
                          'bg-success/10 text-success'
                        }`}>{r.estado}</span>
                      </td>
                      <td className="py-3 text-muted-foreground">{timeAgo(r.created_at)}</td>
                      <td className="py-3">
                        <div className="flex gap-1">
                          {r.estado === 'pendiente' && (
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => updateReferidoEstado(r.id, 'contactado')}>Contactado</Button>
                          )}
                          {(r.estado === 'pendiente' || r.estado === 'contactado') && (
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => updateReferidoEstado(r.id, 'convertido')}>Convertido</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Invite Panel */}
      {perfil?.empresa_id && empresa && (
        <InvitePanel
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          empresaId={perfil.empresa_id}
          empresaNombre={empresa.nombre}
          plan={empresa.plan || 'free'}
          existingAreas={areas}
          usedDiagCount={indCount}
          onInviteSent={refreshTeamData}
        />
      )}

      {/* Reporte individual imprimible */}
      {(() => {
        if (!reporteIndId) return null;
        const diag = diagInds.find(d => d.id === reporteIndId);
        if (!diag?.scores) return null;
        const rowMatch = enrichedInvs.find(r => r.diagId === diag.id);
        const nombre = rowMatch?.origen === 'token'
          ? (rowMatch.nombre || rowMatch.email)
          : (anonMapDash.get(diag.id) ?? 'Colaborador');
        return (
          <ReporteIndividualModal
            open
            onClose={() => setReporteIndId(null)}
            empresa={empresa?.nombre || ''}
            colaborador={nombre}
            area={diag.area}
            fecha={new Date(diag.completado_en || diag.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}
            scores={diag.scores as Record<string, number>}
          />
        );
      })()}

      <AppFooter />

    </div>
  );
}
