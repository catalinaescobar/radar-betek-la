import { useEffect, useMemo, useState } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Logo } from '@/components/Logo';
import { UserMenu } from '@/components/UserMenu';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowUpDown, ArrowUp, ArrowDown, Info, FileDown } from 'lucide-react';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { ReporteModal } from '@/components/ReporteModal';
import { DIMENSIONES } from '@/data/diagnostico-preguntas';
import { toast } from '@/hooks/use-toast';

const DIMENSIONES_IA_CODIGOS = Object.entries(DIMENSIONES).map(([codigo, d]) => ({
  codigo,
  nombre: d.nombre,
}));

interface ReporteState {
  open: boolean;
  tipo: 'ia' | 'ciber';
  empresa: string;
  respondiente: string;
  fecha: string;
  scoreTotal: number;
  nivel: string;
  scores: Record<string, number>;
  dimensiones: Array<{ codigo: string; nombre: string }>;
}

const REPORTE_INICIAL: ReporteState = {
  open: false,
  tipo: 'ia',
  empresa: '',
  respondiente: '',
  fecha: '',
  scoreTotal: 0,
  nivel: '',
  scores: {},
  dimensiones: [],
};

function InfoTip({ text }: { text: string }) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center ml-1 align-middle text-muted-foreground hover:text-foreground cursor-help"
          >
            <Info className="h-3.5 w-3.5" />
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-[240px] text-xs leading-snug">
          {text}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
import type { User } from '@supabase/supabase-js';

interface LeadRow {
  id: string;
  nombre: string;
  email: string;
  score: number | null;
  nivel: string | null;
  created_at: string;
}

interface LeadOrgRow {
  id: string;
  email: string;
  num_empleados: number | null;
  tipo: 'ia' | 'ciber';
  created_at: string;
}


interface CiberRow {
  id: string;
  nombre_respondiente: string | null;
  email_respondiente: string | null;
  cargo_respondiente: string | null;
  empresa_nombre: string | null;
  scores: Record<string, number> | null;
  nivel: string | null;
  created_at: string;
}

const COLORES_NIVEL_CIBER_ADMIN: Record<string, string> = {
  Expuesto: '#C0392B',
  Consciente: '#D4700A',
  Organizado: '#2980B9',
  Resiliente: '#1A6B4A',
};

const DIMENSIONES_CIBER_CODIGOS = [
  { codigo: 'CS', nombre: 'Cultura de Seguridad' },
  { codigo: 'LG', nombre: 'Liderazgo y Gobernanza' },
  { codigo: 'GA', nombre: 'Gestión de Accesos' },
  { codigo: 'RI', nombre: 'Respuesta a Incidentes' },
  { codigo: 'SA', nombre: 'Seguridad en IA' },
  { codigo: 'FC', nombre: 'Formación Continua' },
];

interface EmpresaRow {
  id: string;
  nombre: string;
  sector: string | null;
  tamano: string | null;
  created_at: string;
  registrado_por_nombre: string | null;
  registrado_por_email: string | null;
  registrado_por_whatsapp: string | null;
  tiene_cuenta: boolean;
  colaboradores_count: number;
  diagnosticos_ind_count: number;
  diagnosticos_org_count: number;
  diagnosticos_ciber_org_count: number;
}

type SortKey =
  | 'nombre'
  | 'registrado_por'
  | 'sector'
  | 'tamano'
  | 'created_at'
  | 'estado'
  | 'colaboradores_count'
  | 'diagnosticos_ind_count'
  | 'diagnosticos_org_count'
  | 'diagnosticos_ciber_org_count';

type EstadoFilter = 'todas' | 'con_cuenta' | 'sin_cuenta';

const tieneCuenta = (r: EmpresaRow): boolean => Boolean(r.tiene_cuenta);

function formatDate(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export default function AdminPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'denied' | 'ok'>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [rows, setRows] = useState<EmpresaRow[]>([]);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('todas');
  const [sortKey, setSortKey] = useState<SortKey>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [error, setError] = useState<string | null>(null);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [leadsSearch, setLeadsSearch] = useState('');
  const [leadsOrg, setLeadsOrg] = useState<LeadOrgRow[]>([]);
  const [leadsOrgSearch, setLeadsOrgSearch] = useState('');
  const [leadsOrgTipo, setLeadsOrgTipo] = useState<'todos' | 'ia' | 'ciber'>('todos');
  const [ciberRows, setCiberRows] = useState<CiberRow[]>([]);
  const [ciberSearch, setCiberSearch] = useState('');
  const [reporte, setReporte] = useState<ReporteState>(REPORTE_INICIAL);
  const [loadingReporte, setLoadingReporte] = useState<string | null>(null);

  const cerrarReporte = () => setReporte((r) => ({ ...r, open: false }));

  const abrirReporteEmpresa = async (empresa: EmpresaRow) => {
    setLoadingReporte(empresa.id);
    try {
      const { data, error } = await supabase
        .from('diagnosticos_org')
        .select('scores, nivel, created_at, nombre_respondiente, nombre_empresa')
        .eq('empresa_id', empresa.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        toast({ title: 'Sin diagnóstico', description: 'No se encontró un diagnóstico para esta empresa.' });
        return;
      }
      const scores = (data.scores ?? {}) as Record<string, number>;
      const total = Number(scores.overall ?? scores.total ?? 0);
      setReporte({
        open: true,
        tipo: 'ia',
        empresa: data.nombre_empresa || empresa.nombre,
        respondiente: data.nombre_respondiente || empresa.registrado_por_nombre || '—',
        fecha: formatDate(data.created_at),
        scoreTotal: Math.round(total),
        nivel: data.nivel || '',
        scores,
        dimensiones: DIMENSIONES_IA_CODIGOS,
      });
    } catch (e) {
      toast({
        title: 'Error al cargar el reporte',
        description: e instanceof Error ? e.message : 'Inténtalo de nuevo.',
        variant: 'destructive',
      });
    } finally {
      setLoadingReporte(null);
    }
  };

  const abrirReporteCiber = (row: CiberRow) => {
    const scores = (row.scores ?? {}) as Record<string, number>;
    setReporte({
      open: true,
      tipo: 'ciber',
      empresa: row.empresa_nombre || '—',
      respondiente: row.nombre_respondiente || '—',
      fecha: formatDateTime(row.created_at),
      scoreTotal: Math.round(Number(scores.overall ?? 0)),
      nivel: row.nivel || '',
      scores,
      dimensiones: DIMENSIONES_CIBER_CODIGOS,
    });
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        navigate('/login', { replace: true });
        return;
      }
      setUser(session.user);
      const { data: perfil } = await supabase
        .from('perfiles')
        .select('nombre')
        .eq('id', session.user.id)
        .maybeSingle();
      setUserName(perfil?.nombre || session.user.email || '');
      const { data: roles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id);
      const isAdmin = roles?.some(r => r.role === 'admin_betek') ?? false;
      if (!mounted) return;
      if (!isAdmin) {
        setStatus('denied');
        return;
      }
      const { data, error } = await supabase.rpc('admin_list_empresas');
      if (!mounted) return;
      if (error) {
        setError(error.message);
        setStatus('ok');
        return;
      }
      setRows((data ?? []) as EmpresaRow[]);

      const { data: leadsData } = await supabase
        .from('leads_individuales')
        .select('id, nombre, email, score, nivel, created_at')
        .order('created_at', { ascending: false });
      if (mounted) setLeads((leadsData ?? []) as LeadRow[]);

      const { data: leadsOrgData } = await supabase
        .from('leads_org')
        .select('id, email, num_empleados, tipo, created_at')
        .order('created_at', { ascending: false });
      if (mounted) setLeadsOrg((leadsOrgData ?? []) as unknown as LeadOrgRow[]);


      const { data: ciberData } = await supabase
        .from('ciber_diagnosticos_org' as any)
        .select('id, nombre_respondiente, email_respondiente, cargo_respondiente, empresa_nombre, scores, nivel, created_at')
        .order('created_at', { ascending: false });
      if (mounted) setCiberRows((ciberData ?? []) as unknown as CiberRow[]);

      setStatus('ok');
    })();
    return () => { mounted = false; };
  }, [navigate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = q ? rows.filter(r => r.nombre.toLowerCase().includes(q)) : rows;
    if (estadoFilter === 'con_cuenta') list = list.filter(tieneCuenta);
    else if (estadoFilter === 'sin_cuenta') list = list.filter(r => !tieneCuenta(r));
    const sorted = [...list].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      const get = (r: EmpresaRow) => {
        switch (sortKey) {
          case 'nombre': return r.nombre.toLowerCase();
          case 'registrado_por': return (r.registrado_por_nombre || r.registrado_por_email || '').toLowerCase();
          case 'sector': return (r.sector || '').toLowerCase();
          case 'tamano': return (r.tamano || '').toLowerCase();
          case 'created_at': return new Date(r.created_at).getTime();
          case 'estado': return tieneCuenta(r) ? 1 : 0;
          case 'colaboradores_count': return Number(r.colaboradores_count) || 0;
          case 'diagnosticos_ind_count': return Number(r.diagnosticos_ind_count) || 0;
          case 'diagnosticos_org_count': return Number(r.diagnosticos_org_count) || 0;
          case 'diagnosticos_ciber_org_count': return Number(r.diagnosticos_ciber_org_count) || 0;
        }
      };
      const av = get(a); const bv = get(b);
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
    return sorted;
  }, [rows, search, estadoFilter, sortKey, sortDir]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setSortDir(k === 'created_at' || k === 'colaboradores_count' || k === 'diagnosticos_ind_count' || k === 'diagnosticos_org_count' ? 'desc' : 'asc'); }
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ArrowUpDown className="inline h-3 w-3 opacity-40 ml-1" />;
    return sortDir === 'asc'
      ? <ArrowUp className="inline h-3 w-3 ml-1" />
      : <ArrowDown className="inline h-3 w-3 ml-1" />;
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Cargando…</p>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border/50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <a href="/"><Logo size="sm" /></a>
            <UserMenu userName={userName} userEmail={user?.email || ""} />
          </div>
        </header>
        <main className="max-w-2xl mx-auto px-6 py-24 text-center">
          <h1 className="text-3xl font-extrabold mb-3">Acceso denegado</h1>
          <p className="text-muted-foreground mb-8">No tienes permisos para ver el panel de administración.</p>
          <Button onClick={() => navigate('/dashboard')}>Volver al dashboard_</Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/"><Logo size="sm" /></a>
          <UserMenu userName={userName} userEmail={user?.email || ""} />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold mb-2">Panel de administración</h1>
          <p className="text-sm text-muted-foreground">BeTek Radar</p>
        </div>

        <Tabs defaultValue="empresas" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="empresas">Empresas</TabsTrigger>
            <TabsTrigger value="leads">Leads individuales</TabsTrigger>
            <TabsTrigger value="leads-org">Leads org</TabsTrigger>
            <TabsTrigger value="ciber">Diagnósticos Ciber</TabsTrigger>
          </TabsList>

          <TabsContent value="empresas">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <p className="text-sm text-muted-foreground">
            <span className="font-bold text-foreground">{filtered.length}</span> {filtered.length === 1 ? 'empresa registrada' : 'empresas registradas'}
            {(search || estadoFilter !== 'todas') && rows.length !== filtered.length && (
              <span className="opacity-70"> · de {rows.length} totales</span>
            )}
          </p>
          <Input
            placeholder="Buscar por nombre de empresa…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="md:w-80"
          />
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {([
            { key: 'todas', label: 'Todas' },
            { key: 'con_cuenta', label: 'Con cuenta' },
            { key: 'sin_cuenta', label: 'Sin cuenta' },
          ] as { key: EstadoFilter; label: string }[]).map(opt => (
            <Button
              key={opt.key}
              type="button"
              size="sm"
              variant={estadoFilter === opt.key ? 'default' : 'outline'}
              onClick={() => setEstadoFilter(opt.key)}
            >
              {opt.label}
            </Button>
          ))}
        </div>

        {error && (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive mb-4">
            {error}
          </div>
        )}

        <div className="rounded-lg border border-border/60 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('nombre')}>Empresa<SortIcon k="nombre" /></TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('registrado_por')}>Registrada por<SortIcon k="registrado_por" /></TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('sector')}>Sector<SortIcon k="sector" /></TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('tamano')}>Tamaño<SortIcon k="tamano" /></TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('created_at')}>Fecha de registro<SortIcon k="created_at" /></TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('estado')}>Estado<SortIcon k="estado" /></TableHead>
                <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort('colaboradores_count')}>
                  Colaboradores vinculados<InfoTip text="Número de personas que usaron el link de invitación para vincularse a esta empresa" /><SortIcon k="colaboradores_count" />
                </TableHead>
                <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort('diagnosticos_ind_count')}>
                  Diagnósticos individuales completados<InfoTip text="Número de diagnósticos individuales (12 preguntas) completados por colaboradores de esta empresa" /><SortIcon k="diagnosticos_ind_count" />
                </TableHead>
                <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort('diagnosticos_org_count')}>
                  Diagnósticos organizacionales<InfoTip text="Número de veces que se ha completado el diagnóstico organizacional (6 dimensiones) para esta empresa" /><SortIcon k="diagnosticos_org_count" />
                </TableHead>
                <TableHead className="cursor-pointer select-none text-right" onClick={() => toggleSort('diagnosticos_ciber_org_count')}>
                  Diag. org Ciber<InfoTip text="Número de diagnósticos organizacionales de ciberseguridad completados para esta empresa" /><SortIcon k="diagnosticos_ciber_org_count" />
                </TableHead>
                <TableHead className="text-right">Reporte</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-12 text-muted-foreground text-sm">
                    {rows.length === 0 ? 'Aún no hay empresas registradas.' : 'No hay empresas que coincidan con los filtros.'}
                  </TableCell>
                </TableRow>
              ) : filtered.map((r) => {
                const conCuenta = tieneCuenta(r);
                return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.nombre}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm">{r.registrado_por_nombre || '—'}</span>
                      <span className="text-xs text-muted-foreground">{r.registrado_por_email || '—'}</span>
                      {r.registrado_por_whatsapp && (
                        <span className="text-xs text-muted-foreground">{r.registrado_por_whatsapp}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{r.sector || '—'}</TableCell>
                  <TableCell className="text-sm">{r.tamano || '—'}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">{formatDate(r.created_at)}</TableCell>
                  <TableCell>
                    {conCuenta ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Con cuenta
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-400 whitespace-nowrap">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Sin cuenta
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.colaboradores_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.diagnosticos_ind_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.diagnosticos_org_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.diagnosticos_ciber_org_count}</TableCell>
                  <TableCell className="text-right">
                    {r.diagnosticos_org_count > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => abrirReporteEmpresa(r)}
                        disabled={loadingReporte === r.id}
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        {loadingReporte === r.id ? 'Cargando…' : 'Ver reporte'}
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              );})}
            </TableBody>
          </Table>
        </div>
        </TabsContent>

        <TabsContent value="leads">
          <LeadsPanel leads={leads} search={leadsSearch} onSearchChange={setLeadsSearch} />
        </TabsContent>

        <TabsContent value="leads-org">
          <LeadsOrgPanel
            leads={leadsOrg}
            search={leadsOrgSearch}
            onSearchChange={setLeadsOrgSearch}
            tipo={leadsOrgTipo}
            onTipoChange={setLeadsOrgTipo}
          />
        </TabsContent>

        <TabsContent value="ciber">
          <CiberPanel rows={ciberRows} search={ciberSearch} onSearchChange={setCiberSearch} onVerReporte={abrirReporteCiber} />
        </TabsContent>
        </Tabs>
      </main>

      <ReporteModal
        open={reporte.open}
        onClose={cerrarReporte}
        tipo={reporte.tipo}
        empresa={reporte.empresa}
        respondiente={reporte.respondiente}
        fecha={reporte.fecha}
        scoreTotal={reporte.scoreTotal}
        nivel={reporte.nivel}
        scores={reporte.scores}
        dimensiones={reporte.dimensiones}
      />
    </div>
  );
}

function LeadsPanel({
  leads,
  search,
  onSearchChange,
}: {
  leads: LeadRow[];
  search: string;
  onSearchChange: (v: string) => void;
}) {
  const q = search.trim().toLowerCase();
  const filtered = q
    ? leads.filter(l =>
        l.nombre.toLowerCase().includes(q) || l.email.toLowerCase().includes(q)
      )
    : leads;

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-bold text-foreground">{filtered.length}</span> {filtered.length === 1 ? 'lead' : 'leads'}
          {q && leads.length !== filtered.length && (
            <span className="opacity-70"> · de {leads.length} totales</span>
          )}
        </p>
        <Input
          placeholder="Buscar por nombre o correo…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="md:w-80"
        />
      </div>

      <div className="rounded-lg border border-border/60 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Nombre</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Nivel</TableHead>
              <TableHead className="text-right">Score</TableHead>
              <TableHead>Fecha</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground text-sm">
                  {leads.length === 0 ? 'Aún no hay leads registrados.' : 'No hay leads que coincidan con la búsqueda.'}
                </TableCell>
              </TableRow>
            ) : filtered.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-medium">{l.nombre}</TableCell>
                <TableCell className="text-sm">{l.email}</TableCell>
                <TableCell className="text-sm">{l.nivel || '—'}</TableCell>
                <TableCell className="text-right tabular-nums">{l.score ?? '—'}</TableCell>
                <TableCell className="text-sm whitespace-nowrap">{formatDate(l.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <AppFooter />

    </div>
  );
}

function LeadsOrgPanel({
  leads,
  search,
  onSearchChange,
  tipo,
  onTipoChange,
}: {
  leads: LeadOrgRow[];
  search: string;
  onSearchChange: (v: string) => void;
  tipo: 'todos' | 'ia' | 'ciber';
  onTipoChange: (v: 'todos' | 'ia' | 'ciber') => void;
}) {
  const q = search.trim().toLowerCase();
  const filtered = leads
    .filter(l => tipo === 'todos' ? true : l.tipo === tipo)
    .filter(l => q ? l.email.toLowerCase().includes(q) : true);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-bold text-foreground">{filtered.length}</span> {filtered.length === 1 ? 'lead' : 'leads'} captados (sin completar)
          {(q || tipo !== 'todos') && leads.length !== filtered.length && (
            <span className="opacity-70"> · de {leads.length} totales</span>
          )}
        </p>
        <Input
          placeholder="Buscar por correo…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="md:w-80"
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {([
          { key: 'todos', label: 'Todos' },
          { key: 'ia', label: 'Radar IA' },
          { key: 'ciber', label: 'Radar Ciber' },
        ] as { key: 'todos' | 'ia' | 'ciber'; label: string }[]).map(opt => (
          <Button
            key={opt.key}
            type="button"
            size="sm"
            variant={tipo === opt.key ? 'default' : 'outline'}
            onClick={() => onTipoChange(opt.key)}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      <div className="rounded-lg border border-border/60 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Correo</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">N° empleados</TableHead>
              <TableHead>Fecha</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground text-sm">
                  {leads.length === 0 ? 'Aún no hay leads organizacionales registrados.' : 'No hay leads que coincidan con los filtros.'}
                </TableCell>
              </TableRow>
            ) : filtered.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-medium">{l.email}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    l.tipo === 'ia'
                      ? 'bg-purple-500/10 text-purple-300 border border-purple-500/30'
                      : 'bg-blue-500/10 text-blue-300 border border-blue-500/30'
                  }`}>
                    {l.tipo === 'ia' ? 'Radar IA' : 'Radar Ciber'}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{l.num_empleados ?? '—'}</TableCell>
                <TableCell className="text-sm whitespace-nowrap">{formatDateTime(l.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}

function CiberPanel({
  rows,
  search,
  onSearchChange,
  onVerReporte,
}: {
  rows: CiberRow[];
  search: string;
  onSearchChange: (v: string) => void;
  onVerReporte: (row: CiberRow) => void;
}) {
  const q = search.trim().toLowerCase();
  const filtered = q
    ? rows.filter(r =>
        (r.nombre_respondiente || '').toLowerCase().includes(q) ||
        (r.email_respondiente || '').toLowerCase().includes(q)
      )
    : rows;

  const exportCSV = () => {
    const header = [
      'Fecha', 'Nombre', 'Email', 'Cargo', 'Empresa', 'Score general', 'Nivel',
      ...DIMENSIONES_CIBER_CODIGOS.map(d => d.codigo),
    ];
    const escape = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [header.join(',')];
    rows.forEach(r => {
      const scores = r.scores || {};
      lines.push([
        formatDateTime(r.created_at),
        r.nombre_respondiente || '',
        r.email_respondiente || '',
        r.cargo_respondiente || '',
        r.empresa_nombre || '',
        scores.overall ?? '',
        r.nivel || '',
        ...DIMENSIONES_CIBER_CODIGOS.map(d => scores[d.codigo] ?? ''),
      ].map(escape).join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diagnosticos-ciber-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const dimensionMasBaja = (scores: Record<string, number> | null) => {
    if (!scores) return null;
    const ordenadas = DIMENSIONES_CIBER_CODIGOS
      .map(d => ({ ...d, score: scores[d.codigo] ?? 0 }))
      .sort((a, b) => a.score - b.score);
    return ordenadas[0];
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-bold text-foreground">{rows.length}</span>{' '}
          {rows.length === 1 ? 'diagnóstico completado' : 'diagnósticos completados'}
          {q && rows.length !== filtered.length && (
            <span className="opacity-70"> · mostrando {filtered.length}</span>
          )}
        </p>
        <div className="flex gap-2">
          <Input
            placeholder="Buscar por nombre o correo…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="md:w-72"
          />
          <Button type="button" variant="outline" size="sm" onClick={exportCSV} disabled={rows.length === 0}>
            Exportar CSV
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border/60 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Fecha</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Score</TableHead>
              <TableHead>Nivel</TableHead>
              <TableHead>Dimensión más baja</TableHead>
              <TableHead className="text-right">Reporte</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground text-sm">
                  {rows.length === 0 ? 'Aún no hay diagnósticos Ciber.' : 'No hay diagnósticos que coincidan con la búsqueda.'}
                </TableCell>
              </TableRow>
            ) : filtered.map((r) => {
              const overall = r.scores?.overall ?? 0;
              const color = COLORES_NIVEL_CIBER_ADMIN[r.nivel || ''] ?? '#0E4D7B';
              const baja = dimensionMasBaja(r.scores);
              return (
                <TableRow key={r.id}>
                  <TableCell className="text-sm whitespace-nowrap">{formatDateTime(r.created_at)}</TableCell>
                  <TableCell className="font-medium">{r.nombre_respondiente || '—'}</TableCell>
                  <TableCell className="text-sm">
                    <button
                      type="button"
                      className="hover:underline"
                      onClick={() => {
                        if (r.email_respondiente) navigator.clipboard?.writeText(r.email_respondiente);
                      }}
                      title="Click para copiar"
                    >
                      {r.email_respondiente || '—'}
                    </button>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-bold">{overall}/100</span>
                      <div className="h-1.5 w-20 bg-muted rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${overall}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {r.nivel ? (
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold text-white whitespace-nowrap"
                        style={{ backgroundColor: color }}
                      >
                        {r.nivel}
                      </span>
                    ) : '—'}
                  </TableCell>
                  <TableCell className="text-sm">
                    {baja ? `${baja.codigo} · ${baja.nombre} — ${baja.score}` : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.scores ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => onVerReporte(r)}>
                        <FileDown className="h-3.5 w-3.5" />
                        Ver reporte
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <AppFooter />
    </div>
  );
}
