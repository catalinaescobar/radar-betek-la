import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { RadarChart } from '@/components/RadarChart';
import { ScoreRing } from '@/components/ScoreRing';
import { DimensionCard } from '@/components/DimensionCard';
import { DIMENSIONES } from '@/data/diagnostico-preguntas';
import { getPlan } from '@/data/planes';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { trackEvento } from '@/lib/tracking';
import { InvitePanel } from '@/components/InvitePanel';
import { Progress } from '@/components/ui/progress';
import type { User } from '@supabase/supabase-js';
import type { Json } from '@/integrations/supabase/types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface Referido {
  id: string;
  nombre_colaborador: string;
  nombre_empresa: string;
  contacto_nombre: string | null;
  contacto_email: string;
  contacto_whatsapp: string | null;
  score_colaborador: number | null;
  nivel_colaborador: string | null;
  tipo_rol: string | null;
  estado: string | null;
  created_at: string;
}

interface DiagnosticoOrg {
  id: string;
  scores: Record<string, number> | null;
  nivel: string | null;
  created_at: string;
}

interface DiagnosticoInd {
  id: string;
  scores: Record<string, number> | null;
  perfil_id: string | null;
  area: string | null;
  created_at: string;
}

interface Invitacion {
  id: string;
  email: string;
  nombre: string | null;
  area: string | null;
  cargo: string | null;
  token: string;
  usada: boolean | null;
  created_at: string;
  expira_en: string | null;
}

function UpsellBlock({ feature, planName }: { feature: string; planName: string }) {
  const navigate = useNavigate();
  useEffect(() => { trackEvento('upsell_visto', { metadata: { feature } }); }, [feature]);
  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-6 text-center">
      <span className="text-2xl mb-2 block">🔒</span>
      <p className="text-sm font-medium text-foreground mb-1">{feature} disponible en plan {planName}</p>
      <p className="text-xs text-muted-foreground mb-4">Actualiza para desbloquear esta funcionalidad.</p>
      <Button size="sm" variant="outline" onClick={() => { trackEvento('upsell_cliqueado', { metadata: { feature } }); navigate('/#planes'); }}>Ver planes ›</Button>
    </div>
  );
}

function getEstado(inv: Invitacion, diags: DiagnosticoInd[]): { label: string; icon: string; color: string } {
  if (inv.usada) return { label: 'Completado', icon: '✅', color: 'text-success' };
  const age = Date.now() - new Date(inv.created_at).getTime();
  if (age > 3600000) return { label: 'Pendiente', icon: '⏳', color: 'text-warning' };
  return { label: 'Invitación enviada', icon: '📧', color: 'text-muted-foreground' };
}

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
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('todos');
  const [selected, setSelected] = useState<Set<string>>(new Set());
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

  useEffect(() => {
    if (!user) return;
    trackEvento('dashboard_visitado', { perfil_id: user.id });
    const fetchData = async () => {
      const { data: perfilData } = await supabase.from('perfiles').select('nombre, empresa_id').eq('id', user.id).single();
      if (perfilData) {
        setPerfil(perfilData);
        if (perfilData.empresa_id) {
          const { data: empData } = await supabase.from('empresas').select('nombre, plan').eq('id', perfilData.empresa_id).single();
          setEmpresa(empData);
          const { data: diagData } = await supabase.from('diagnosticos_org').select('id, scores, nivel, created_at').eq('empresa_id', perfilData.empresa_id).order('created_at', { ascending: false });
          setDiagnosticos((diagData as DiagnosticoOrg[]) || []);
          const { data: indData } = await supabase.from('diagnosticos_ind').select('id, scores, perfil_id, area, created_at').eq('empresa_id', perfilData.empresa_id).order('created_at', { ascending: false });
          setDiagInds((indData as DiagnosticoInd[]) || []);
          const { data: invData } = await supabase.from('invitaciones').select('id, email, nombre, area, cargo, token, usada, created_at, expira_en').eq('empresa_id', perfilData.empresa_id).order('created_at', { ascending: false });
          setInvitaciones((invData as Invitacion[]) || []);
        }
      }
      const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
      const isBetek = roles?.some(r => r.role === 'admin_betek') ?? false;
      setIsAdminBetek(isBetek);
      if (isBetek) {
        const { data: refData } = await supabase.from('referidos' as any).select('*').order('created_at', { ascending: false });
        setReferidos((refData as unknown as Referido[]) || []);
      }
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const refreshData = useCallback(async () => {
    if (!perfil?.empresa_id) return;
    const { data: indData } = await supabase.from('diagnosticos_ind').select('id, scores, perfil_id, area, created_at').eq('empresa_id', perfil.empresa_id).order('created_at', { ascending: false });
    setDiagInds((indData as DiagnosticoInd[]) || []);
    const { data: invData } = await supabase.from('invitaciones').select('id, email, nombre, area, cargo, token, usada, created_at, expira_en').eq('empresa_id', perfil.empresa_id).order('created_at', { ascending: false });
    setInvitaciones((invData as Invitacion[]) || []);
  }, [perfil]);

  const handleLogout = async () => { await supabase.auth.signOut(); navigate('/login'); };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return 'hace minutos';
    if (hours < 24) return `hace ${hours}h`;
    return `hace ${Math.floor(hours / 24)}d`;
  };

  const updateReferidoEstado = async (id: string, estado: string) => {
    await supabase.from('referidos' as any).update({ estado } as any).eq('id', id);
    setReferidos(prev => prev.map(r => r.id === id ? { ...r, estado } : r));
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="text-muted-foreground">Cargando...</div></div>;
  }

  const plan = getPlan(empresa?.plan || 'free');
  const lastDiag = diagnosticos[0];
  const lastScores = lastDiag?.scores as Record<string, number> | undefined;
  const indCount = diagInds.length;
  const shareableLink = perfil?.empresa_id ? `${window.location.origin}/diagnostico-individual?token=${perfil.empresa_id}` : '';

  // Areas for filter
  const areas = Array.from(new Set(invitaciones.map(i => i.area).filter(Boolean) as string[])).sort();

  // Enriched invitations with status
  const enrichedInvs = invitaciones.map(inv => {
    const estado = getEstado(inv, diagInds);
    const matchingDiag = diagInds.find(d => d.area === inv.area && inv.usada);
    return { ...inv, estado, score: (matchingDiag?.scores as any)?.overall as number | undefined };
  });

  const filteredInvs = enrichedInvs.filter(e => {
    if (search) {
      const q = search.toLowerCase();
      if (!(e.email.toLowerCase().includes(q) || (e.nombre || '').toLowerCase().includes(q))) return false;
    }
    if (areaFilter !== 'todos' && e.area !== areaFilter) return false;
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelected(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Evolution chart data
  const evolutionData = diagnosticos.length > 1
    ? [...diagnosticos].reverse().map(d => ({
        fecha: new Date(d.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }),
        score: (d.scores as any)?.overall ?? 0,
      }))
    : null;

  return (
    <div className="min-h-screen bg-background">
      {/* HEADER */}
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <div className="flex items-center gap-4">
            <Button size="sm" onClick={() => navigate('/diagnostico')}>+ Nuevo diagnóstico</Button>
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{plan.nombre}</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="text-sm text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2">
                  {perfil?.nombre || 'Mi cuenta'}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => navigate('/perfil')}>Mi perfil</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/diagnostico-individual')}>Diagnóstico personal</DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout}>Cerrar sesión</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-8">
        {/* Title */}
        <div>
          <h2 className="font-heading text-2xl font-bold text-foreground">{empresa?.nombre || 'Mi empresa'}</h2>
          <p className="text-muted-foreground text-sm">Dashboard de preparación para la IA</p>
        </div>

        {/* ═══════════════════════════════════════════════ */}
        {/* SECCIÓN 1 — Diagnóstico de la empresa          */}
        {/* ═══════════════════════════════════════════════ */}
        <section className="space-y-6">
          <h3 className="font-heading text-lg font-bold text-foreground border-b border-border pb-2">📊 Diagnóstico de la empresa</h3>

          {lastDiag && lastScores ? (
            <>
              {/* Score + Radar */}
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

              {/* Dimension cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Object.entries(DIMENSIONES).map(([key, dim]) => (
                  <DimensionCard key={key} icon={dim.icon} nombre={dim.nombre} score={lastScores[key] ?? 0} accentColor={dim.color} />
                ))}
              </div>

              {/* New diagnostic button */}
              <div className="text-center">
                <Button variant="outline" onClick={() => navigate('/diagnostico')}>🔄 Nuevo diagnóstico organizacional</Button>
              </div>

              {/* History + Evolution (only if >1 diagnostic) */}
              {diagnosticos.length > 1 && (
                <div className="rounded-lg bg-card p-6 border border-border space-y-6">
                  <h4 className="font-heading text-base font-bold text-foreground">Historial de diagnósticos organizacionales</h4>

                  {/* Evolution chart */}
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

                  {/* History table */}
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
                              <td className="py-3">
                                <Button variant="ghost" size="sm" className="text-xs h-7">Ver detalle</Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-lg bg-card p-12 border border-border text-center">
              <p className="text-muted-foreground mb-4">Aún no tienes diagnósticos organizacionales</p>
              <Button onClick={() => navigate('/diagnostico')}>Hacer primer diagnóstico</Button>
            </div>
          )}
        </section>

        {/* ═══════════════════════════════════════════════ */}
        {/* SECCIÓN 2 — Diagnósticos del equipo            */}
        {/* ═══════════════════════════════════════════════ */}
        <section className="space-y-6">
          <h3 className="font-heading text-lg font-bold text-foreground border-b border-border pb-2">👥 Diagnósticos del equipo</h3>

          {/* Counter */}
          {plan.diagnosticos_ind !== Infinity && (
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Diagnósticos individuales</span>
                <span className="text-sm font-bold text-foreground">{indCount} / {plan.diagnosticos_ind} usados</span>
              </div>
              <Progress value={Math.min((indCount / plan.diagnosticos_ind) * 100, 100)} className="h-2" />
              {indCount >= plan.diagnosticos_ind ? (
                <div className="text-center mt-3">
                  <p className="text-xs text-destructive font-medium mb-2">Has alcanzado el límite de tu plan.</p>
                  <div className="flex gap-2 justify-center">
                    <Button size="sm" onClick={() => navigate('/#planes')}>Actualizar ahora</Button>
                    <Button size="sm" variant="outline" onClick={() => window.open('https://wa.me/573005171997?text=Hola%20Ingrid%2C%20quiero%20actualizar%20mi%20plan%20BeTek%20Radar', '_blank')}>
                      Hablar con un especialista
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground mt-2">Cuando llegues a {plan.diagnosticos_ind}, actualiza para seguir creciendo.</p>
              )}
            </div>
          )}

          {/* Invite button + shareable link */}
          {perfil?.empresa_id && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Button onClick={() => setInviteOpen(true)}>+ Invitar colaboradores</Button>
              </div>

              {/* Shareable link */}
              <div className="rounded-lg border border-border bg-background p-4">
                <p className="text-sm font-medium text-foreground mb-2">O comparte el link directamente</p>
                <div className="flex gap-2 items-center">
                  <code className="flex-1 text-xs bg-muted px-3 py-2 rounded-md text-muted-foreground truncate">{shareableLink}</code>
                  <Button variant="outline" size="sm" onClick={copyLink}>{copied ? '✅ Copiado' : '📋 Copiar'}</Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Ideal para compartir por WhatsApp o en reuniones de equipo.</p>
              </div>
            </div>
          )}

          {/* Team table */}
          {invitaciones.length > 0 || indCount > 0 ? (
            <div className="rounded-lg bg-card p-6 border border-border space-y-4">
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
              </div>

              {/* Bulk actions */}
              {selected.size > 0 && (
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-muted-foreground">{selected.size} seleccionados</span>
                  <Button variant="outline" size="sm" onClick={() => toast({ title: `📧 Invitación reenviada a ${selected.size} colaborador(es)` })}>
                    Reenviar invitación
                  </Button>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-2 pr-2 w-8">
                        <Checkbox
                          checked={selected.size === filteredInvs.length && filteredInvs.length > 0}
                          onCheckedChange={() => {
                            if (selected.size === filteredInvs.length) setSelected(new Set());
                            else setSelected(new Set(filteredInvs.map(f => f.id)));
                          }}
                        />
                      </th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Nombre</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Correo</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Área</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Estado</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Score</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Fecha</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInvs.map(row => (
                      <tr key={row.id} className="border-b border-border/50">
                        <td className="py-3 pr-2"><Checkbox checked={selected.has(row.id)} onCheckedChange={() => toggleSelect(row.id)} /></td>
                        <td className="py-3 text-foreground font-medium">{row.nombre || '—'}</td>
                        <td className="py-3 text-muted-foreground">{row.email}</td>
                        <td className="py-3 text-muted-foreground">{row.area || '—'}</td>
                        <td className="py-3">
                          <span className={`text-xs font-medium ${row.estado.color}`}>{row.estado.icon} {row.estado.label}</span>
                        </td>
                        <td className="py-3 font-bold text-foreground">{row.score != null ? `${row.score}/100` : '—'}</td>
                        <td className="py-3 text-muted-foreground text-xs">{new Date(row.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</td>
                        <td className="py-3">
                          {row.estado.label !== 'Completado' && (
                            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => toast({ title: '📧 Invitación reenviada' })}>Reenviar</Button>
                          )}
                          {row.estado.label === 'Completado' && row.score != null && (
                            <Button variant="ghost" size="sm" className="text-xs h-7">Ver resultado</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-card p-12 border border-border text-center">
              <span className="text-3xl block mb-3">👥</span>
              <p className="text-muted-foreground mb-4">Aún no has invitado colaboradores</p>
              {perfil?.empresa_id && (
                <Button onClick={() => setInviteOpen(true)}>Invitar al primer equipo ›</Button>
              )}
            </div>
          )}
        </section>

        {/* Benchmarking upsell */}
        {!plan.benchmarking && (
          <UpsellBlock feature="Benchmarking sectorial" planName="Growth" />
        )}

        {/* Referidos panel for admin_betek */}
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
          onInviteSent={refreshData}
        />
      )}
    </div>
  );
}
