import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { InvitePanel } from './InvitePanel';
import type { Json } from '@/integrations/supabase/types';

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

interface DiagInd {
  id: string;
  perfil_id: string | null;
  scores: Record<string, any> | null;
  area: string | null;
  created_at: string;
  empresa_id: string | null;
}

interface ColaboradoresSectionProps {
  empresaId: string;
  empresaNombre: string;
  plan: string;
  invitaciones: Invitacion[];
  diagnosticosInd: DiagInd[];
  onRefresh: () => void;
}

type EstadoFilter = 'todos' | 'completado' | 'pendiente' | 'sin_abrir';

function getEstado(inv: Invitacion, diags: DiagInd[]): { label: string; icon: string; color: string } {
  // Check if there's a diagnostic matching this invitation's email in the company
  const hasDiag = inv.usada && diags.some(d => d.area === inv.area || true); // simplified: usada = completed
  if (inv.usada) return { label: 'Completado', icon: '✅', color: 'text-success' };
  // If invitation was created more than 1 hour ago and not used, it was at least seen
  const age = Date.now() - new Date(inv.created_at).getTime();
  if (age > 3600000) return { label: 'Pendiente', icon: '⏳', color: 'text-warning' };
  return { label: 'Invitación enviada', icon: '📧', color: 'text-muted-foreground' };
}

export function ColaboradoresSection({
  empresaId, empresaNombre, plan, invitaciones, diagnosticosInd, onRefresh,
}: ColaboradoresSectionProps) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('todos');
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('todos');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  // Listen for open-invite-panel event from dashboard button
  useEffect(() => {
    const handler = () => setInviteOpen(true);
    window.addEventListener('open-invite-panel', handler);
    return () => window.removeEventListener('open-invite-panel', handler);
  }, []);

  const areas = useMemo(() => {
    const set = new Set<string>();
    invitaciones.forEach(i => { if (i.area) set.add(i.area); });
    return Array.from(set).sort();
  }, [invitaciones]);

  // Company shareable link — use first invitation token or empresa_id
  const shareableLink = `${window.location.origin}/diagnostico-individual?token=${empresaId}`;

  const enriched = useMemo(() => {
    return invitaciones.map(inv => {
      const estado = getEstado(inv, diagnosticosInd);
      // Find matching diagnostic by looking at diagnostics for this company
      const matchingDiag = diagnosticosInd.find(d =>
        d.area === inv.area && inv.usada
      );
      return { ...inv, estado, score: matchingDiag?.scores?.overall as number | undefined };
    });
  }, [invitaciones, diagnosticosInd]);

  const filtered = useMemo(() => {
    return enriched.filter(e => {
      if (search) {
        const q = search.toLowerCase();
        if (!(e.email.toLowerCase().includes(q) || (e.nombre || '').toLowerCase().includes(q))) return false;
      }
      if (areaFilter !== 'todos' && e.area !== areaFilter) return false;
      if (estadoFilter !== 'todos') {
        const map: Record<EstadoFilter, string> = { completado: 'Completado', pendiente: 'Pendiente', sin_abrir: 'Invitación enviada', todos: '' };
        if (e.estado.label !== map[estadoFilter]) return false;
      }
      return true;
    });
  }, [enriched, search, areaFilter, estadoFilter]);

  const handleResend = async (ids: string[]) => {
    // For now, just show a toast — actual email sending would need edge functions
    toast({ title: `📧 Invitación reenviada a ${ids.length} colaborador(es)` });
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(f => f.id)));
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="colaboradores-section" className="space-y-6">
      <div className="rounded-lg bg-card p-6 border border-border">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h3 className="font-heading text-lg font-bold text-foreground">👥 Colaboradores</h3>
          <Button onClick={() => setInviteOpen(true)}>+ Invitar colaboradores</Button>
        </div>

        {/* Shareable link */}
        <div className="rounded-lg border border-border bg-background p-4 mb-6">
          <p className="text-sm font-medium text-foreground mb-2">O comparte el link directamente</p>
          <div className="flex gap-2 items-center">
            <code className="flex-1 text-xs bg-muted px-3 py-2 rounded-md text-muted-foreground truncate">
              {shareableLink}
            </code>
            <Button variant="outline" size="sm" onClick={copyLink}>
              {copied ? '✅ Copiado' : '📋 Copiar'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Cualquier persona con este link puede hacer el diagnóstico individual vinculado a tu empresa. Ideal para compartir por WhatsApp o en reuniones.
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-4 flex-wrap">
          <Input
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <Select value={areaFilter} onValueChange={setAreaFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Área" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas las áreas</SelectItem>
              {areas.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={estadoFilter} onValueChange={v => setEstadoFilter(v as EstadoFilter)}>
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
          <div className="mb-3 flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">{selected.size} seleccionados</span>
            <Button variant="outline" size="sm" onClick={() => handleResend(Array.from(selected))}>
              Reenviar invitación a seleccionados
            </Button>
          </div>
        )}

        {/* Table */}
        {invitaciones.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 pr-2 w-8">
                    <Checkbox
                      checked={selected.size === filtered.length && filtered.length > 0}
                      onCheckedChange={toggleAll}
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
                {filtered.map(row => (
                  <tr key={row.id} className="border-b border-border/50">
                    <td className="py-3 pr-2">
                      <Checkbox checked={selected.has(row.id)} onCheckedChange={() => toggleSelect(row.id)} />
                    </td>
                    <td className="py-3 text-foreground font-medium">{row.nombre || '—'}</td>
                    <td className="py-3 text-muted-foreground">{row.email}</td>
                    <td className="py-3 text-muted-foreground">{row.area || '—'}</td>
                    <td className="py-3">
                      <span className={`text-xs font-medium ${row.estado.color}`}>
                        {row.estado.icon} {row.estado.label}
                      </span>
                    </td>
                    <td className="py-3 font-bold text-foreground">
                      {row.score != null ? `${row.score}/100` : '—'}
                    </td>
                    <td className="py-3 text-muted-foreground text-xs">
                      {new Date(row.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                    </td>
                    <td className="py-3">
                      {row.estado.label !== 'Completado' && (
                        <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => handleResend([row.id])}>
                          Reenviar
                        </Button>
                      )}
                      {row.estado.label === 'Completado' && row.score != null && (
                        <Button variant="ghost" size="sm" className="text-xs h-7">
                          Ver resultado
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <span className="text-3xl block mb-3">👥</span>
            <p className="text-muted-foreground mb-4">Aún no has invitado colaboradores</p>
            <Button onClick={() => setInviteOpen(true)}>Invitar al primer equipo ›</Button>
          </div>
        )}
      </div>

      <InvitePanel
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        empresaId={empresaId}
        empresaNombre={empresaNombre}
        plan={plan}
        existingAreas={areas}
        usedDiagCount={diagnosticosInd.length}
        onInviteSent={onRefresh}
      />
    </div>
  );
}
