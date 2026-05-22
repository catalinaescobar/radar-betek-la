import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Logo } from '@/components/Logo';
import { UserMenu } from '@/components/UserMenu';
import { AppFooter } from '@/components/AppFooter';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid, LineChart, Line,
} from 'recharts';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { fetchCsv, type CsvRow } from '@/lib/csv';
import type { User } from '@supabase/supabase-js';

// ── Data sources (BETEK_Data) ────────────────────────────────────────────────
const CSV = {
  daily: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTF1nvP3y56b6y8N6aKZakwTDs7LH01rP8Cljhe6ri9Ghre_UuzutNtdHVtFd2YzfRjhgBv6-EUp1k0/pub?gid=1156145932&single=true&output=csv',
  sourceMedium: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTF1nvP3y56b6y8N6aKZakwTDs7LH01rP8Cljhe6ri9Ghre_UuzutNtdHVtFd2YzfRjhgBv6-EUp1k0/pub?gid=2129236128&single=true&output=csv',
  topEvents: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTF1nvP3y56b6y8N6aKZakwTDs7LH01rP8Cljhe6ri9Ghre_UuzutNtdHVtFd2YzfRjhgBv6-EUp1k0/pub?gid=1961153204&single=true&output=csv',
  topPages: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTF1nvP3y56b6y8N6aKZakwTDs7LH01rP8Cljhe6ri9Ghre_UuzutNtdHVtFd2YzfRjhgBv6-EUp1k0/pub?gid=2039444487&single=true&output=csv',
  conversions: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTF1nvP3y56b6y8N6aKZakwTDs7LH01rP8Cljhe6ri9Ghre_UuzutNtdHVtFd2YzfRjhgBv6-EUp1k0/pub?gid=752751184&single=true&output=csv',
  // Optional tab. Will gracefully fall back to an empty-state message if missing.
  funnelSteps: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTF1nvP3y56b6y8N6aKZakwTDs7LH01rP8Cljhe6ri9Ghre_UuzutNtdHVtFd2YzfRjhgBv6-EUp1k0/pub?gid=funnel_steps_radar&single=true&output=csv',
};

const PRIMARY = '#7C3AED';
const PIE_COLORS = ['#7C3AED', '#A78BFA', '#C4B5FD', '#DDD6FE', '#F59E0B', '#10B981', '#3B82F6', '#EF4444'];

type DiagFilter = 'empresa' | 'individual';
type Period = 7 | 30 | 90;

// ── Helpers ──────────────────────────────────────────────────────────────────
const num = (v: string | undefined): number => {
  if (!v) return 0;
  const n = Number(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const pickKey = (row: CsvRow | undefined, candidates: string[]): string | undefined => {
  if (!row) return undefined;
  const keys = Object.keys(row);
  for (const c of candidates) {
    const k = keys.find(k => k.toLowerCase() === c.toLowerCase());
    if (k) return k;
  }
  return undefined;
};

// Filter rows by pagePath using EXACT match (never includes/startsWith because
// '/diagnostico-individual' contains '/diagnostico'). Falls back to event_name
// or page_title if pagePath is unavailable in the Sheet.
function filterByDiagnostico(rows: CsvRow[], filter: DiagFilter): CsvRow[] {
  if (rows.length === 0) return rows;
  const target = filter === 'empresa' ? '/diagnostico' : '/diagnostico-individual';
  const pathKey = pickKey(rows[0], ['pagePath', 'page_path', 'page path']);
  if (pathKey) return rows.filter(r => r[pathKey] === target);
  // Fallback: try page_title or tipo column (e.g. funnel_steps_radar.tipo)
  const tipoKey = pickKey(rows[0], ['tipo', 'diagnostico_tipo']);
  if (tipoKey) return rows.filter(r => (r[tipoKey] || '').toLowerCase() === filter);
  return rows;
}

// Filter daily rows by last N days, using a date column if present
function filterByPeriod(rows: CsvRow[], days: Period): CsvRow[] {
  if (rows.length === 0) return rows;
  const dateKey = pickKey(rows[0], ['date', 'fecha', 'day']);
  if (!dateKey) return rows;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return rows.filter(r => {
    const raw = r[dateKey];
    if (!raw) return true;
    // GA4 date format YYYYMMDD
    const m = raw.match(/^(\d{4})(\d{2})(\d{2})$/);
    const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(raw);
    return !isNaN(d.getTime()) && d.getTime() >= cutoff;
  });
}

// Sum a numeric column by event name
function sumEvent(events: CsvRow[], eventName: string): number {
  if (events.length === 0) return 0;
  const nameKey = pickKey(events[0], ['eventName', 'event_name', 'evento']);
  const countKey = pickKey(events[0], ['eventCount', 'event_count', 'count', 'total']);
  if (!nameKey || !countKey) return 0;
  return events
    .filter(r => (r[nameKey] || '').toLowerCase() === eventName.toLowerCase())
    .reduce((acc, r) => acc + num(r[countKey]), 0);
}

// ── Component ────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'denied' | 'ok'>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');

  const [filter, setFilter] = useState<DiagFilter>('empresa');
  const [period, setPeriod] = useState<Period>(30);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [daily, setDaily] = useState<CsvRow[]>([]);
  const [sourceMedium, setSourceMedium] = useState<CsvRow[]>([]);
  const [topEvents, setTopEvents] = useState<CsvRow[]>([]);
  const [topPages, setTopPages] = useState<CsvRow[]>([]);
  const [, setConversions] = useState<CsvRow[]>([]);
  const [funnelSteps, setFunnelSteps] = useState<CsvRow[] | null>(null); // null = not available

  // ── Auth guard (admin_betek only) ──────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        navigate('/login', { replace: true });
        return;
      }
      if (!mounted) return;
      setUser(session.user);
      setUserEmail(session.user.email || '');
      const { data: perfil } = await supabase
        .from('perfiles').select('nombre').eq('id', session.user.id).maybeSingle();
      if (mounted) setUserName(perfil?.nombre || session.user.email || '');
      const { data: roles } = await supabase
        .from('user_roles').select('role').eq('user_id', session.user.id);
      const isAdmin = roles?.some(r => r.role === 'admin_betek') ?? false;
      if (!mounted) return;
      setStatus(isAdmin ? 'ok' : 'denied');
    })();
    return () => { mounted = false; };
  }, [navigate]);

  // ── Load CSV data ──────────────────────────────────────────────────────────
  const loadData = async () => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [d, sm, te, tp, cv] = await Promise.all([
        fetchCsv(CSV.daily),
        fetchCsv(CSV.sourceMedium),
        fetchCsv(CSV.topEvents),
        fetchCsv(CSV.topPages),
        fetchCsv(CSV.conversions),
      ]);
      setDaily(d); setSourceMedium(sm); setTopEvents(te); setTopPages(tp); setConversions(cv);
      // Optional: funnel_steps_radar — fail silently if the tab does not exist yet.
      try {
        const fs = await fetchCsv(CSV.funnelSteps);
        setFunnelSteps(fs);
      } catch {
        setFunnelSteps(null);
      }
    } catch (e) {
      setDataError(e instanceof Error ? e.message : 'Error cargando datos');
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'ok') loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // ── Derived data ───────────────────────────────────────────────────────────
  const eventsFiltered = useMemo(
    () => filterByDiagnostico(filterByPeriod(topEvents, period), filter),
    [topEvents, filter, period],
  );
  const dailyFiltered = useMemo(
    () => filterByDiagnostico(filterByPeriod(daily, period), filter),
    [daily, filter, period],
  );
  const sourceFiltered = useMemo(
    () => filterByDiagnostico(filterByPeriod(sourceMedium, period), filter),
    [sourceMedium, filter, period],
  );
  const pagesFiltered = useMemo(
    () => filterByDiagnostico(filterByPeriod(topPages, period), filter),
    [topPages, filter, period],
  );

  // KPIs
  const kpis = useMemo(() => {
    const landing = sumEvent(eventsFiltered, 'radar_landing_view');
    const iniciados = sumEvent(eventsFiltered, 'diagnostico_iniciado');
    const emails = sumEvent(eventsFiltered, 'email_capturado');
    const completados = sumEvent(eventsFiltered, 'diagnostico_completado');
    const compartidos = sumEvent(eventsFiltered, 'compartir_linkedin');
    return { landing, iniciados, emails, completados, compartidos };
  }, [eventsFiltered]);

  const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '—');

  // Funnel
  const funnelData = useMemo(() => ([
    { step: 'Landing', value: kpis.landing },
    { step: 'Iniciaron', value: kpis.iniciados },
    { step: 'Email', value: kpis.emails },
    { step: 'Completaron', value: kpis.completados },
    { step: 'Reporte visto', value: sumEvent(eventsFiltered, 'reporte_visualizado') },
    { step: 'Compartidos', value: kpis.compartidos },
  ]), [kpis, eventsFiltered]);

  // Daily series (sessions/users over time)
  const dailySeries = useMemo(() => {
    if (dailyFiltered.length === 0) return [];
    const dateKey = pickKey(dailyFiltered[0], ['date', 'fecha', 'day']);
    const sessionsKey = pickKey(dailyFiltered[0], ['sessions', 'sesiones']);
    const usersKey = pickKey(dailyFiltered[0], ['activeUsers', 'totalUsers', 'users', 'usuarios']);
    if (!dateKey) return [];
    return dailyFiltered
      .map(r => {
        const raw = r[dateKey];
        const m = raw?.match(/^(\d{4})(\d{2})(\d{2})$/);
        const label = m ? `${m[3]}/${m[2]}` : raw;
        return {
          date: label,
          sessions: sessionsKey ? num(r[sessionsKey]) : 0,
          users: usersKey ? num(r[usersKey]) : 0,
        };
      })
      .reverse();
  }, [dailyFiltered]);

  // Source/medium pie
  const sourcePie = useMemo(() => {
    if (sourceFiltered.length === 0) return [];
    const srcKey = pickKey(sourceFiltered[0], ['sessionSourceMedium', 'sourceMedium', 'source_medium', 'source', 'fuente']);
    const sessKey = pickKey(sourceFiltered[0], ['sessions', 'sesiones', 'eventCount', 'count']);
    if (!srcKey || !sessKey) return [];
    const agg: Record<string, number> = {};
    sourceFiltered.forEach(r => {
      const k = r[srcKey] || '(none)';
      agg[k] = (agg[k] || 0) + num(r[sessKey]);
    });
    return Object.entries(agg)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [sourceFiltered]);

  // Events table
  const CUSTOM_EVENTS = [
    'radar_landing_view',
    'diagnostico_iniciado',
    'diagnostico_paso',
    'email_capturado',
    'diagnostico_completado',
    'diagnostico_abandonado',
    'reporte_visualizado',
    'compartir_linkedin',
    'descargar_tarjeta',
  ];
  const eventsTable = useMemo(
    () => CUSTOM_EVENTS.map(e => ({ name: e, count: sumEvent(eventsFiltered, e) })),
    [eventsFiltered],
  );

  // Top pages
  const pagesTable = useMemo(() => {
    if (pagesFiltered.length === 0) return [];
    const pathKey = pickKey(pagesFiltered[0], ['pagePath', 'page_path', 'page']);
    const viewsKey = pickKey(pagesFiltered[0], ['screenPageViews', 'pageviews', 'views', 'eventCount']);
    if (!pathKey || !viewsKey) return [];
    return pagesFiltered
      .map(r => ({ path: r[pathKey], views: num(r[viewsKey]) }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);
  }, [pagesFiltered]);

  // Funnel steps (optional tab funnel_steps_radar)
  const funnelStepsData = useMemo(() => {
    if (!funnelSteps || funnelSteps.length === 0) return [];
    const stepKey = pickKey(funnelSteps[0], ['nombre_paso', 'paso_nombre', 'step_name', 'paso']);
    const numKey = pickKey(funnelSteps[0], ['paso_numero', 'step_number', 'numero']);
    const totalKey = pickKey(funnelSteps[0], ['total_usuarios', 'usuarios', 'total']);
    const abandonKey = pickKey(funnelSteps[0], ['abandonaron', 'abandonos', 'drop_off']);
    const tipoKey = pickKey(funnelSteps[0], ['tipo', 'diagnostico_tipo']);
    if (!stepKey || !abandonKey) return [];
    const rows = tipoKey
      ? funnelSteps.filter(r => (r[tipoKey] || '').toLowerCase() === filter)
      : funnelSteps;
    return rows
      .map(r => ({
        paso: r[stepKey],
        numero: numKey ? num(r[numKey]) : 0,
        total: totalKey ? num(r[totalKey]) : 0,
        abandonaron: num(r[abandonKey]),
      }))
      .sort((a, b) => a.numero - b.numero);
  }, [funnelSteps, filter]);
  const maxAbandono = useMemo(
    () => funnelStepsData.reduce((m, r) => Math.max(m, r.abandonaron), 0),
    [funnelStepsData],
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Cargando…</div>
      </div>
    );
  }
  if (status === 'denied') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-heading font-bold">Acceso restringido</h1>
          <p className="text-muted-foreground">Esta sección está disponible solo para administradores BeTek.</p>
          <Button onClick={() => navigate('/')}>Volver al inicio</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border px-6 py-4 sticky top-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          {user && <UserMenu userName={userName} userEmail={userEmail} />}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-6">
        {/* Title + filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-heading font-extrabold tracking-tight">Radar IA · Analytics</h1>
            <p className="text-muted-foreground mt-1">Diagnósticos de preparación para IA</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Tabs value={filter} onValueChange={v => setFilter(v as DiagFilter)}>
              <TabsList>
                <TabsTrigger value="empresa">Empresas</TabsTrigger>
                <TabsTrigger value="individual">Individual</TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs value={String(period)} onValueChange={v => setPeriod(Number(v) as Period)}>
              <TabsList>
                <TabsTrigger value="7">7 días</TabsTrigger>
                <TabsTrigger value="30">30 días</TabsTrigger>
                <TabsTrigger value="90">90 días</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button variant="outline" size="sm" onClick={loadData} disabled={dataLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${dataLoading ? 'animate-spin' : ''}`} />
              Refrescar
            </Button>
          </div>
        </div>

        {dataError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-destructive">No pudimos cargar los datos</p>
              <p className="text-sm text-muted-foreground mt-1">{dataError}</p>
            </div>
            <Button size="sm" onClick={loadData}>Reintentar</Button>
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <KpiCard label="Visitas landing" value={kpis.landing} loading={dataLoading} />
          <KpiCard label="Iniciaron" value={kpis.iniciados} hint={`${pct(kpis.iniciados, kpis.landing)} de visitas`} loading={dataLoading} />
          <KpiCard label="Email capturado" value={kpis.emails} hint={`${pct(kpis.emails, kpis.iniciados)} de inicios`} loading={dataLoading} primary />
          <KpiCard label="Completaron" value={kpis.completados} hint={`${pct(kpis.completados, kpis.iniciados)} de inicios`} loading={dataLoading} primary />
          <KpiCard label="Compartidos LinkedIn" value={kpis.compartidos} hint={`${pct(kpis.compartidos, kpis.completados)} de completados`} loading={dataLoading} />
        </div>

        {/* Funnel */}
        <Card title="Embudo del diagnóstico">
          {dataLoading ? <Skeleton className="h-64 w-full" /> : funnelData.every(d => d.value === 0) ? (
            <Empty msg="Sin datos de eventos custom todavía. Los eventos comenzarán a llegar después del próximo sync nocturno del Sheet." />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={funnelData} margin={{ top: 16, right: 16, bottom: 8, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="step" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill={PRIMARY} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Daily activity */}
        <Card title="Actividad por día">
          {dataLoading ? <Skeleton className="h-64 w-full" /> : dailySeries.length === 0 ? (
            <Empty msg="No hay datos diarios disponibles." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={dailySeries} margin={{ top: 16, right: 16, bottom: 8, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="sessions" name="Sesiones" stroke={PRIMARY} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="users" name="Usuarios" stroke="#10B981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* 2 columns: drop-off + tiempo por paso */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="¿En qué paso se quedan?">
            {dataLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : funnelStepsData.length === 0 ? (
              <Empty msg="Esta sección estará disponible próximamente. Los datos de abandono por paso se actualizan cada noche." />
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(220, funnelStepsData.length * 44)}>
                <BarChart
                  data={funnelStepsData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, bottom: 8, left: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="paso" tick={{ fontSize: 12 }} width={140} />
                  <Tooltip />
                  <Bar dataKey="abandonaron" radius={[0, 6, 6, 0]}>
                    {funnelStepsData.map((d, i) => (
                      <Cell key={i} fill={d.abandonaron === maxAbandono ? '#EF4444' : PRIMARY} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
          <Card title="Tiempo promedio por paso">
            <Empty msg="TODO: requiere pestaña funnel_steps_radar con tiempo_total_segundos." />
          </Card>
        </div>

        {/* 2 columns: ciudades + source/medium */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Top ciudades">
            <Empty msg="TODO: requiere pestaña cities_radar." />
          </Card>
          <Card title="Fuente / Medio">
            {dataLoading ? <Skeleton className="h-64 w-full" /> : sourcePie.length === 0 ? (
              <Empty msg="Sin datos de fuente/medio." />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={sourcePie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={(d) => d.name}>
                    {sourcePie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>

        {/* Email capture by channel */}
        <Card title="Captura de email por canal">
          <Empty msg="TODO: requiere pestaña email_capture_radar (visitas, inicios, emails, completos por canal)." />
        </Card>

        {/* Top pages */}
        <Card title="Páginas más visitadas">
          {dataLoading ? <Skeleton className="h-40 w-full" /> : pagesTable.length === 0 ? (
            <Empty msg="Sin datos de páginas." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ruta</TableHead>
                  <TableHead className="text-right">Vistas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagesTable.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono text-xs">{r.path}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.views.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {/* Custom events detail */}
        <Card title="Eventos custom · detalle">
          {dataLoading ? <Skeleton className="h-64 w-full" /> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Evento</TableHead>
                  <TableHead className="text-right">Conteo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {eventsTable.map(r => (
                  <TableRow key={r.name}>
                    <TableCell className="font-mono text-xs">{r.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.count.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </main>

      <AppFooter />
    </div>
  );
}

// ── Small UI bits ────────────────────────────────────────────────────────────
function KpiCard({ label, value, hint, loading, primary }: { label: string; value: number; hint?: string; loading?: boolean; primary?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 ${primary ? 'bg-primary/10 border-primary/30' : 'bg-card border-border'}`}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
      {loading ? (
        <Skeleton className="h-8 w-20 mt-2" />
      ) : (
        <div className={`text-3xl font-extrabold mt-1 tabular-nums ${primary ? 'text-primary' : 'text-foreground'}`}>
          {value.toLocaleString()}
        </div>
      )}
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Empty({ msg }: { msg: string }) {
  return (
    <div className="h-32 flex items-center justify-center text-center text-sm text-muted-foreground px-4">
      {msg}
    </div>
  );
}
