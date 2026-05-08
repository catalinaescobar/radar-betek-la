import { useEffect, useState, useMemo, useCallback } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { safeErrorMessage, logError } from '@/lib/safe-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Logo } from '@/components/Logo';
import { useToast } from '@/hooks/use-toast';
import { UserMenu } from '@/components/UserMenu';
import { InvitePanel } from '@/components/InvitePanel';
import { PaseDeMandoBanner } from '@/components/PaseDeMandoBanner';
import { getPlan } from '@/data/planes';
import { DIMENSIONES_IND, getNivelInd } from '@/data/diagnostico-individual';

interface Invitacion {
  id: string; email: string; nombre: string | null; area: string | null;
  cargo: string | null; token: string; usada: boolean | null; created_at: string; expira_en: string | null;
}
interface DiagInd {
  id: string; scores: Record<string, any> | null; perfil_id: string | null; area: string | null;
  created_at: string; empresa_id: string | null; completado_en: string | null;
  nombre?: string | null; email?: string | null;
}

function findCompletedDiag(inv: Invitacion, diagInds: DiagInd[]): DiagInd | undefined {
  const invEmail = (inv.email || '').toLowerCase().trim();
  if (invEmail.endsWith('@diagnostico-publico.local')) {
    const m = invEmail.match(/^anonimo\+([0-9a-f-]+)@/);
    if (m) {
      const byId = diagInds.find(d => d.completado_en && d.id === m[1]);
      if (byId) return byId;
    }
    return undefined;
  }
  if (invEmail) {
    return diagInds.find(d => d.completado_en && (d.email || '').toLowerCase().trim() === invEmail);
  }
  return undefined;
}

function getEstado(inv: Invitacion, diagInds: DiagInd[]) {
  const matchedDiag = findCompletedDiag(inv, diagInds);
  if (matchedDiag) return { label: 'Completado', icon: '✅', color: 'text-success', date: matchedDiag.completado_en };
  if (inv.usada) return { label: 'Completado', icon: '✅', color: 'text-success', date: inv.created_at };
  if (inv.expira_en && new Date(inv.expira_en) < new Date()) {
    return { label: 'Expirada', icon: '⏰', color: '', date: inv.expira_en };
  }
  return { label: 'Invitación enviada', icon: '📧', color: 'text-muted-foreground', date: inv.created_at };
}

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export default function GestionarEquipoPage() {
  const [loading, setLoading] = useState(true);
  const [invitaciones, setInvitaciones] = useState<Invitacion[]>([]);
  const [diagInds, setDiagInds] = useState<DiagInd[]>([]);
  const [empresaId, setEmpresaId] = useState('');
  const [empresaNombre, setEmpresaNombre] = useState('');
  const [planSlug, setPlanSlug] = useState('free');
  const [userInfo, setUserInfo] = useState({ nombre: '', email: '', planNombre: '' });
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showExpired, setShowExpired] = useState(false);
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('todos');
  const [estadoFilter, setEstadoFilter] = useState('todos');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detalle, setDetalle] = useState<{ nombre: string; area: string | null; scores: Record<string, any>; fecha: string | null } | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate('/login'); return; }

    const { data: perfil } = await supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single();
    if (!perfil?.empresa_id) { navigate('/dashboard'); return; }
    setEmpresaId(perfil.empresa_id);

    const { data: emp } = await supabase.from('empresas').select('nombre, plan').eq('id', perfil.empresa_id).single();
    if (emp) {
      setEmpresaNombre(emp.nombre);
      setPlanSlug(emp.plan || 'free');
      const plan = getPlan(emp.plan || 'free');
      setUserInfo({ nombre: perfil.nombre || '', email: session.user.email || '', planNombre: plan.nombre });
    }

    const { data: invData } = await supabase.from('invitaciones').select('*').eq('empresa_id', perfil.empresa_id).order('created_at', { ascending: false });
    setInvitaciones((invData as Invitacion[]) || []);

    const { data: indData } = await supabase.from('diagnosticos_ind').select('id, scores, perfil_id, area, created_at, empresa_id, completado_en, nombre, email, origen').eq('empresa_id', perfil.empresa_id).order('created_at', { ascending: false });
    setDiagInds((indData as DiagInd[]) || []);

    setLoading(false);
  }, [navigate]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const plan = getPlan(planSlug);
  const shareableLink = `${window.location.origin}/diagnostico-individual?token=${empresaId}`;
  const areas = useMemo(() => Array.from(new Set(invitaciones.map(i => i.area).filter(Boolean) as string[])).sort(), [invitaciones]);

  const enriched = useMemo(() => {
    const matchedDiagIds = new Set<string>();
    const fromInv = invitaciones.map(inv => {
      const estado = getEstado(inv, diagInds);
      const match = findCompletedDiag(inv, diagInds);
      if (match) matchedDiagIds.add(match.id);
      return {
        ...inv,
        estado,
        score: (match?.scores as any)?.overall as number | undefined,
        scoresFull: (match?.scores as Record<string, any> | null) ?? null,
        completadoEn: match?.completado_en ?? null,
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
        usada: true,
        created_at: d.created_at,
        expira_en: null,
        estado: { label: 'Completado', icon: '✅', color: 'text-success', date: d.completado_en } as ReturnType<typeof getEstado>,
        score: (d.scores as any)?.overall as number | undefined,
        scoresFull: (d.scores as Record<string, any> | null) ?? null,
        completadoEn: d.completado_en,
        isOrphan: !d.nombre && (!d.email || String(d.email).endsWith('@diagnostico-publico.local')),
        diagId: d.id as string,
        origen: (d.origen as string | null) ?? null,
      }));

    return [...fromInv, ...orphans];
  }, [invitaciones, diagInds]);

  const completedCount = enriched.filter(e => e.estado.label === 'Completado').length;

  const anonMap = useMemo(() => {
    const completados = diagInds
      .filter(d => d.completado_en)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const map = new Map<string, string>();
    completados.forEach((d, i) => map.set(d.id, `Colaborador ${i + 1}`));
    return map;
  }, [diagInds]);

  const filtered = useMemo(() => enriched.filter(e => {
    // Hide old expired (90+ days) unless showExpired is on
    if (e.estado.label === 'Expirada' && !showExpired) {
      const expiredDate = e.expira_en ? new Date(e.expira_en).getTime() : 0;
      if (Date.now() - expiredDate > NINETY_DAYS_MS) return false;
    }
    if (search) {
      const q = search.toLowerCase();
      if (!(e.email.toLowerCase().includes(q) || (e.nombre || '').toLowerCase().includes(q))) return false;
    }
    if (areaFilter !== 'todos' && e.area !== areaFilter) return false;
    if (estadoFilter !== 'todos') {
      const map: Record<string, string> = { completado: 'Completado', pendiente: 'Invitación enviada', en_progreso: 'En progreso', expirada: 'Expirada' };
      if (e.estado.label !== map[estadoFilter]) return false;
    }
    return true;
  }), [enriched, search, areaFilter, estadoFilter, showExpired]);

  const toggleSelect = (id: string) => {
    setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReenviar = async (inv: Invitacion) => {
    const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const { error } = await supabase.from('invitaciones').update({ expira_en: newExpiry } as never).eq('id', inv.id);
    if (error) {
      toast({ title: 'Error al reenviar', variant: 'destructive' });
    } else {
      toast({ title: `📧 Invitación reenviada a ${inv.email}` });
      fetchData();
    }
  };

  const handleBulkReenviar = async () => {
    const pending = enriched.filter(e => selected.has(e.id) && e.estado.label !== 'Completado');
    if (pending.length === 0) { toast({ title: 'No hay invitaciones pendientes seleccionadas' }); return; }
    const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    for (const inv of pending) {
      await supabase.from('invitaciones').update({ expira_en: newExpiry } as never).eq('id', inv.id);
    }
    toast({ title: `📧 Invitación reenviada a ${pending.length} colaborador(es)` });
    setSelected(new Set());
    fetchData();
  };

  const handleEliminar = async (inv: Invitacion) => {
    const { error } = await supabase.from('invitaciones').delete().eq('id', inv.id);
    if (error) {
      logError('GestionarEquipo.invitaciones.delete', error);
      toast({ title: 'Error al eliminar', description: safeErrorMessage(error), variant: 'destructive' });
    } else {
      toast({ title: `🗑 Invitación a ${inv.email} eliminada` });
      fetchData();
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Cargando...</p></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <UserMenu userName={userInfo.nombre} userEmail={userInfo.email} empresaNombre={empresaNombre} planNombre={userInfo.planNombre} planSlug={planSlug} />
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">Gestionar equipo</h1>
            <p className="text-sm text-muted-foreground mt-1">{empresaNombre}</p>
          </div>
          <Button onClick={() => setInviteOpen(true)}>+ Invitar colaboradores</Button>
        </div>

        {/* Counter - only counts COMPLETED diagnostics */}
        {plan.diagnosticos_ind !== Infinity && (
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Diagnósticos completados</span>
              <span className="text-sm font-bold text-foreground">{completedCount} / {plan.diagnosticos_ind} usados</span>
            </div>
            <Progress value={Math.min((completedCount / plan.diagnosticos_ind) * 100, 100)} className="h-2" />
            <p className="text-xs text-muted-foreground mt-2">Los cupos se descuentan solo cuando un colaborador completa el diagnóstico.</p>
          </div>
        )}

        {completedCount >= 3 && (
          <PaseDeMandoBanner
            empresaNombre={empresaNombre}
            completedCount={completedCount}
          />
        )}

        {/* Shareable link */}
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-foreground mb-2">Link de invitación</p>
          <div className="flex gap-2 items-center">
            <code className="flex-1 text-xs bg-muted px-3 py-2 rounded-md text-muted-foreground truncate">{shareableLink}</code>
            <Button variant="outline" size="sm" onClick={copyLink}>{copied ? '✅ Copiado' : '📋 Copiar'}</Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Ideal para compartir por WhatsApp o en reuniones de equipo.</p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap items-center">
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
            <SelectTrigger className="w-44"><SelectValue placeholder="Estado" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="completado">Completado</SelectItem>
              <SelectItem value="en_progreso">En progreso</SelectItem>
              <SelectItem value="pendiente">Invitación enviada</SelectItem>
              <SelectItem value="expirada">Expirada</SelectItem>
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <Checkbox checked={showExpired} onCheckedChange={(v) => setShowExpired(!!v)} />
            Mostrar expiradas antiguas
          </label>
        </div>

        {/* Bulk actions */}
        {selected.size > 0 && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">{selected.size} seleccionados</span>
            <Button variant="outline" size="sm" onClick={handleBulkReenviar}>
              Reenviar invitación
            </Button>
          </div>
        )}

        {/* Table */}
        {enriched.length > 0 ? (
          <div className="rounded-lg bg-card border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-3 px-4 w-8">
                      <Checkbox
                        checked={selected.size === filtered.length && filtered.length > 0}
                        onCheckedChange={() => {
                          if (selected.size === filtered.length) setSelected(new Set());
                          else setSelected(new Set(filtered.map(f => f.id)));
                        }}
                      />
                    </th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Nombre</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Correo</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Área</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Estado</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Score</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Fecha</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(row => (
                    <tr key={row.id} className="border-b border-border/50">
                      <td className="py-3 px-4">
                        {!(row as any).isOrphan && <Checkbox checked={selected.has(row.id)} onCheckedChange={() => toggleSelect(row.id)} />}
                      </td>
                      <td className="py-3 px-4 text-foreground font-medium">
                        {(row as any).origen === 'token'
                          ? <span>{(row as any).nombre || row.email}</span>
                          : (anonMap.get((row as any).diagId ?? row.id.replace('orphan-', ''))
                              ?? <span className="italic opacity-60">Colaborador</span>)
                        }
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {(row as any).origen === 'token'
                          ? <span>{row.email}</span>
                          : <span className="italic opacity-60 text-xs">Anonimizado</span>
                        }
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{row.area || '—'}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-medium ${row.estado.color}`}
                          style={row.estado.label === 'Expirada' ? { color: '#F9B32A' } : undefined}
                        >
                          {row.estado.icon} {row.estado.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-foreground">
                        {row.score != null && row.scoresFull ? (
                          <button
                            type="button"
                            onClick={() => setDetalle({
                              nombre: (row as any).isOrphan ? 'Anónimo' : (row.nombre || row.email || 'Colaborador'),
                              area: row.area,
                              scores: row.scoresFull!,
                              fecha: row.completadoEn,
                            })}
                            className="text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary/40 rounded px-1"
                            title="Ver desglose"
                          >
                            {row.score}/100 ›
                          </button>
                        ) : (row.score != null ? `${row.score}/100` : '—')}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-xs">
                        {row.estado.date
                          ? new Date(row.estado.date).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
                          : new Date(row.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                      </td>
                      <td className="py-3 px-4 space-x-1">
                        {/* Reenviar: for non-completed (including expired) */}
                        {row.estado.label !== 'Completado' && (
                          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => handleReenviar(row)}>Reenviar</Button>
                        )}
                        {/* Ver resultado: only for completed */}
                        {row.estado.label === 'Completado' && row.score != null && row.scoresFull && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7"
                            onClick={() => setDetalle({
                              nombre: (row as any).isOrphan ? 'Anónimo' : (row.nombre || row.email || 'Colaborador'),
                              area: row.area,
                              scores: row.scoresFull!,
                              fecha: row.completadoEn,
                            })}
                          >
                            Ver resultado
                          </Button>
                        )}
                        {/* Eliminar: only for pending/sent — NOT for expired or completed */}
                        {row.estado.label === 'Invitación enviada' && (
                          <Button variant="ghost" size="sm" className="text-xs h-7 text-destructive hover:text-destructive" onClick={() => handleEliminar(row)}>Eliminar</Button>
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
            <Button onClick={() => setInviteOpen(true)}>Invitar al primer equipo ›</Button>
          </div>
        )}
      </main>

      <InvitePanel
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        empresaId={empresaId}
        empresaNombre={empresaNombre}
        plan={planSlug}
        existingAreas={areas}
        usedDiagCount={completedCount}
        onInviteSent={fetchData}
      />

      <Dialog open={!!detalle} onOpenChange={(o) => !o && setDetalle(null)}>
        <DialogContent className="max-w-md">
          {detalle && (() => {
            const overall = Number(detalle.scores.overall ?? 0);
            const nivel = getNivelInd(overall);
            // Soporta ambos formatos: scores.dimensiones.DEL o scores.DEL
            const dims = (detalle.scores.dimensiones ?? detalle.scores) as Record<string, number>;
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="font-heading">{detalle.nombre}</DialogTitle>
                  <DialogDescription>
                    {detalle.area || 'Sin área'}
                    {detalle.fecha && ` • ${new Date(detalle.fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                  </DialogDescription>
                </DialogHeader>

                <div className="text-center py-4 border-y border-border">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Score general</p>
                  <div className="text-4xl font-extrabold text-foreground">{overall}<span className="text-lg text-muted-foreground">/100</span></div>
                  <p className={`mt-2 font-bold ${nivel.color}`}>
                    <span className="mr-1">{nivel.emoji}</span>{nivel.nivel}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{nivel.frase}</p>
                </div>

                <div className="space-y-3">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Por dimensión</p>
                  {DIMENSIONES_IND.map(dim => {
                    const v = Number(dims[dim.id] ?? 0);
                    return (
                      <div key={dim.id}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-foreground">
                            <span className="mr-2">{dim.icono}</span>{dim.nombre}
                          </span>
                          <span className="text-sm font-bold text-foreground">{v}%</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${v}%`, backgroundColor: dim.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
      <AppFooter />

    </div>
  );
}
