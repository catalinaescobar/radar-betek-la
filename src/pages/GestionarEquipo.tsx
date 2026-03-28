import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Logo } from '@/components/Logo';
import { useToast } from '@/hooks/use-toast';
import { UserMenu } from '@/components/UserMenu';
import { InvitePanel } from '@/components/InvitePanel';
import { getPlan } from '@/data/planes';

interface Invitacion {
  id: string; email: string; nombre: string | null; area: string | null;
  cargo: string | null; token: string; usada: boolean | null; created_at: string; expira_en: string | null;
}
interface DiagInd {
  id: string; scores: Record<string, any> | null; perfil_id: string | null; area: string | null;
  created_at: string; empresa_id: string | null;
}

function getEstado(inv: Invitacion) {
  if (inv.usada) return { label: 'Completado', icon: '✅', color: 'text-success' };
  const age = Date.now() - new Date(inv.created_at).getTime();
  if (age > 3600000) return { label: 'Pendiente', icon: '⏳', color: 'text-warning' };
  return { label: 'Invitación enviada', icon: '📧', color: 'text-muted-foreground' };
}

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
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('todos');
  const [estadoFilter, setEstadoFilter] = useState('todos');
  const [selected, setSelected] = useState<Set<string>>(new Set());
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

    const { data: indData } = await supabase.from('diagnosticos_ind').select('id, scores, perfil_id, area, created_at, empresa_id').eq('empresa_id', perfil.empresa_id).order('created_at', { ascending: false });
    setDiagInds((indData as DiagInd[]) || []);

    setLoading(false);
  }, [navigate]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const plan = getPlan(planSlug);
  const indCount = diagInds.length;
  const shareableLink = `${window.location.origin}/diagnostico-individual?token=${empresaId}`;
  const areas = useMemo(() => Array.from(new Set(invitaciones.map(i => i.area).filter(Boolean) as string[])).sort(), [invitaciones]);

  const enriched = useMemo(() => invitaciones.map(inv => {
    const estado = getEstado(inv);
    const match = diagInds.find(d => d.area === inv.area && inv.usada);
    return { ...inv, estado, score: (match?.scores as any)?.overall as number | undefined };
  }), [invitaciones, diagInds]);

  const filtered = useMemo(() => enriched.filter(e => {
    if (search) {
      const q = search.toLowerCase();
      if (!(e.email.toLowerCase().includes(q) || (e.nombre || '').toLowerCase().includes(q))) return false;
    }
    if (areaFilter !== 'todos' && e.area !== areaFilter) return false;
    if (estadoFilter !== 'todos') {
      const map: Record<string, string> = { completado: 'Completado', pendiente: 'Pendiente', sin_abrir: 'Invitación enviada' };
      if (e.estado.label !== map[estadoFilter]) return false;
    }
    return true;
  }), [enriched, search, areaFilter, estadoFilter]);

  const toggleSelect = (id: string) => {
    setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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

        {/* Counter */}
        {plan.diagnosticos_ind !== Infinity && (
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Diagnósticos individuales</span>
              <span className="text-sm font-bold text-foreground">{indCount} / {plan.diagnosticos_ind} usados</span>
            </div>
            <Progress value={Math.min((indCount / plan.diagnosticos_ind) * 100, 100)} className="h-2" />
          </div>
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
              <SelectItem value="sin_abrir">Sin abrir</SelectItem>
            </SelectContent>
          </Select>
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

        {/* Table */}
        {invitaciones.length > 0 ? (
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
                      <td className="py-3 px-4"><Checkbox checked={selected.has(row.id)} onCheckedChange={() => toggleSelect(row.id)} /></td>
                      <td className="py-3 px-4 text-foreground font-medium">{row.nombre || '—'}</td>
                      <td className="py-3 px-4 text-muted-foreground">{row.email}</td>
                      <td className="py-3 px-4 text-muted-foreground">{row.area || '—'}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-medium ${row.estado.color}`}>{row.estado.icon} {row.estado.label}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-foreground">{row.score != null ? `${row.score}/100` : '—'}</td>
                      <td className="py-3 px-4 text-muted-foreground text-xs">{new Date(row.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</td>
                      <td className="py-3 px-4">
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
        usedDiagCount={indCount}
        onInviteSent={fetchData}
      />
    </div>
  );
}
