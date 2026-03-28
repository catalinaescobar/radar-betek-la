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
import { ColaboradoresSection } from '@/components/ColaboradoresSection';
import type { User } from '@supabase/supabase-js';
import type { Json } from '@/integrations/supabase/types';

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

function UpsellBlock({ feature, planName }: { feature: string; planName: string }) {
  const navigate = useNavigate();

  useEffect(() => {
    trackEvento('upsell_visto', { metadata: { feature } });
  }, [feature]);

  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-6 text-center">
      <span className="text-2xl mb-2 block">🔒</span>
      <p className="text-sm font-medium text-foreground mb-1">
        {feature} disponible en plan {planName}
      </p>
      <p className="text-xs text-muted-foreground mb-4">
        Actualiza para desbloquear esta funcionalidad.
      </p>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          trackEvento('upsell_cliqueado', { metadata: { feature } });
          navigate('/#planes');
        }}
      >
        Ver planes ›
      </Button>
    </div>
  );
}

function DiagCounter({ used, limit }: { used: number; limit: number }) {
  const pct = Math.min((used / limit) * 100, 100);
  const navigate = useNavigate();
  const atLimit = used >= limit;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">Diagnósticos individuales</span>
        <span className="text-sm font-bold text-foreground">{used} / {limit} usados</span>
      </div>
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-2">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: atLimit ? 'hsl(var(--destructive))' : 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--secondary)))',
          }}
        />
      </div>
      {atLimit ? (
        <div className="text-center mt-3">
          <p className="text-xs text-destructive font-medium mb-2">Has alcanzado el límite de tu plan Free.</p>
          <div className="flex gap-2 justify-center">
            <Button size="sm" onClick={() => navigate('/#planes')}>Actualizar ahora</Button>
            <Button size="sm" variant="outline" onClick={() => window.open('https://wa.me/573005171997?text=Hola%20Ingrid%2C%20quiero%20actualizar%20mi%20plan%20BeTek%20Radar', '_blank')}>
              Hablar con un especialista
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Cuando llegues a {limit}, actualiza para seguir creciendo.</p>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<{ nombre: string; empresa_id: string } | null>(null);
  const [empresa, setEmpresa] = useState<{ nombre: string; plan: string } | null>(null);
  const [diagnosticos, setDiagnosticos] = useState<DiagnosticoOrg[]>([]);
  const [diagInds, setDiagInds] = useState<DiagnosticoInd[]>([]);
  const [invitaciones, setInvitaciones] = useState<any[]>([]);
  const [referidos, setReferidos] = useState<Referido[]>([]);
  const [isAdminBetek, setIsAdminBetek] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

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
      const { data: perfilData } = await supabase
        .from('perfiles')
        .select('nombre, empresa_id')
        .eq('id', user.id)
        .single();

      console.log('user:', user);
      console.log('perfil:', perfilData);
      if (perfilData) {
        setPerfil(perfilData);
        if (perfilData.empresa_id) {
          const { data: empData } = await supabase
            .from('empresas')
            .select('nombre, plan')
            .eq('id', perfilData.empresa_id)
            .single();
          console.log('empresa:', empData);
          setEmpresa(empData);

          const { data: diagData } = await supabase
            .from('diagnosticos_org')
            .select('id, scores, nivel, created_at')
            .eq('empresa_id', perfilData.empresa_id)
            .order('created_at', { ascending: false });
          setDiagnosticos((diagData as DiagnosticoOrg[]) || []);

          const { data: indData } = await supabase
            .from('diagnosticos_ind')
            .select('id, scores, perfil_id, area, created_at')
            .eq('empresa_id', perfilData.empresa_id)
            .order('created_at', { ascending: false });
          setDiagInds((indData as DiagnosticoInd[]) || []);

          const { data: invData } = await supabase
            .from('invitaciones')
            .select('id, email, nombre, area, cargo, token, usada, created_at, expira_en')
            .eq('empresa_id', perfilData.empresa_id)
            .order('created_at', { ascending: false });
          setInvitaciones(invData || []);
        }
      }

      // Check if admin_betek and fetch referidos
      const { data: roles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id);
      const isBetek = roles?.some(r => r.role === 'admin_betek') ?? false;
      setIsAdminBetek(isBetek);
      if (isBetek) {
        const { data: refData } = await supabase
          .from('referidos' as any)
          .select('*')
          .order('created_at', { ascending: false });
        setReferidos((refData as unknown as Referido[]) || []);
      }

      setLoading(false);
    };
    fetchData();
  }, [user]);

  const refreshData = useCallback(() => {
    if (user) {
      // Re-trigger the effect by toggling a refresh flag
      setLoading(true);
      const refetch = async () => {
        if (!perfil?.empresa_id) return;
        const { data: indData } = await supabase
          .from('diagnosticos_ind')
          .select('id, scores, perfil_id, area, created_at')
          .eq('empresa_id', perfil.empresa_id)
          .order('created_at', { ascending: false });
        setDiagInds((indData as DiagnosticoInd[]) || []);
        const { data: invData } = await supabase
          .from('invitaciones')
          .select('id, email, nombre, area, cargo, token, usada, created_at, expira_en')
          .eq('empresa_id', perfil.empresa_id)
          .order('created_at', { ascending: false });
        setInvitaciones(invData || []);
        setLoading(false);
      };
      refetch();
    }
  }, [user, perfil]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return 'hace minutos';
    if (hours < 24) return `hace ${hours}h`;
    const days = Math.floor(hours / 24);
    return `hace ${days}d`;
  };

  const updateReferidoEstado = async (id: string, estado: string) => {
    await supabase.from('referidos' as any).update({ estado } as any).eq('id', id);
    setReferidos(prev => prev.map(r => r.id === id ? { ...r, estado } : r));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  const plan = getPlan(empresa?.plan || 'free');
  const lastDiag = diagnosticos[0];
  const lastScores = lastDiag?.scores as Record<string, number> | undefined;
  const indCount = diagInds.length;
  const avgIndScore = indCount > 0
    ? Math.round(diagInds.reduce((sum, d) => sum + ((d.scores as any)?.overall || 0), 0) / indCount)
    : null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <div className="flex items-center gap-4">
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{plan.nombre}</span>
            <button onClick={() => navigate('/perfil')} className="text-sm text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2">{perfil?.nombre}</button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>Cerrar sesión</Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-foreground">{empresa?.nombre || 'Mi empresa'}</h2>
            <p className="text-muted-foreground text-sm">Dashboard de preparación para la IA</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => navigate('/diagnostico')}>Diagnóstico empresa</Button>
            <Button variant="outline" onClick={() => navigate('/diagnostico-individual')}>Diagnóstico personal</Button>
          </div>
        </div>

        {/* Diagnostic counter */}
        {plan.diagnosticos_ind !== Infinity && (
          <DiagCounter used={indCount} limit={plan.diagnosticos_ind} />
        )}

        {lastDiag && lastScores ? (
          <>
            {/* Main score + radar */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-lg bg-card p-6 border border-border flex flex-col items-center justify-center">
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">Score general</h3>
                <ScoreRing score={lastScores.overall ?? 0} size={180} strokeWidth={10} />
                <div className="mt-4">
                  <span className="text-sm font-medium text-muted-foreground">Nivel: {lastDiag.nivel}</span>
                </div>
              </div>
              <div className="rounded-lg bg-card p-6 border border-border">
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">Radar de preparación para la IA</h3>
                <RadarChart scores={lastScores} />
              </div>
            </div>

            {/* Dimension cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(DIMENSIONES).map(([key, dim]) => (
                <DimensionCard key={key} icon={dim.icon} nombre={dim.nombre} score={lastScores[key] ?? 0} accentColor={dim.color} />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-lg bg-card p-12 border border-border text-center">
            <p className="text-muted-foreground mb-4">Aún no tienes diagnósticos organizacionales</p>
            <Button onClick={() => navigate('/diagnostico')}>Hacer primer diagnóstico</Button>
          </div>
        )}

        {/* Individual diagnostics section */}
        <div className="rounded-lg bg-card p-6 border border-border">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h3 className="font-heading text-lg font-bold text-foreground">Diagnósticos individuales del equipo</h3>
            {perfil?.empresa_id && (
              <Button size="sm" onClick={() => {
                const section = document.getElementById('colaboradores-section');
                if (section) {
                  section.scrollIntoView({ behavior: 'smooth' });
                  // Trigger the invite panel open via a custom event
                  window.dispatchEvent(new CustomEvent('open-invite-panel'));
                }
              }}>+ Invitar colaboradores</Button>
            )}
          </div>
          {indCount > 0 ? (
            <>
              {avgIndScore !== null && (
                <div className="mb-4 p-4 rounded-lg bg-background border border-border text-center">
                  <p className="text-sm text-muted-foreground mb-1">Score promedio del equipo</p>
                  <p className="text-3xl font-heading font-extrabold text-foreground">{avgIndScore}</p>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 text-muted-foreground font-medium">Colaborador</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Score</th>
                      <th className="text-left py-2 text-muted-foreground font-medium">Fecha</th>
                      {plan.dashboard === 'completo' && (
                        <th className="text-left py-2 text-muted-foreground font-medium">Área</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {diagInds.map(d => {
                      const s = d.scores as Record<string, number> | null;
                      return (
                        <tr key={d.id} className="border-b border-border/50">
                          <td className="py-3 text-foreground">{d.perfil_id?.slice(0, 8) || 'Anónimo'}</td>
                          <td className="py-3 font-bold text-foreground">{s?.overall ?? '—'}</td>
                          <td className="py-3 text-muted-foreground">{new Date(d.created_at).toLocaleDateString('es-CO')}</td>
                          {plan.dashboard === 'completo' && (
                            <td className="py-3 text-muted-foreground">{d.area || '—'}</td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Upsell for area segmentation on free */}
              {plan.dashboard === 'basico' && (
                <div className="mt-6">
                  <UpsellBlock feature="Vista por área y dimensiones" planName="Starter" />
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-6">
              <p className="text-muted-foreground text-sm mb-4">Aún no hay diagnósticos individuales. Invita a tu equipo a diagnosticarse.</p>
              {perfil?.empresa_id && (
                <Button onClick={() => {
                  const section = document.getElementById('colaboradores-section');
                  if (section) {
                    section.scrollIntoView({ behavior: 'smooth' });
                    window.dispatchEvent(new CustomEvent('open-invite-panel'));
                  }
                }}>+ Invitar colaboradores</Button>
              )}
            </div>
          )}
        </div>

        {/* Colaboradores section */}
        {perfil?.empresa_id && empresa && (
          <ColaboradoresSection
            empresaId={perfil.empresa_id}
            empresaNombre={empresa.nombre}
            plan={empresa.plan || 'free'}
            invitaciones={invitaciones}
            diagnosticosInd={diagInds as any}
            onRefresh={refreshData}
          />
        )}

        {/* Benchmarking upsell */}
        {!plan.benchmarking && (
          <UpsellBlock feature="Benchmarking sectorial" planName="Growth" />
        )}

        {/* Historial org */}
        {diagnosticos.length > 0 && (
          <div className="rounded-lg bg-card p-6 border border-border">
            <h3 className="font-heading text-lg font-bold text-foreground mb-4">Historial de diagnósticos</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 text-muted-foreground font-medium">Fecha</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Score</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Nivel</th>
                    {Object.values(DIMENSIONES).map(d => (
                      <th key={d.nombre} className="text-left py-2 text-muted-foreground font-medium">{d.icon}</th>
                    ))}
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
                        {Object.keys(DIMENSIONES).map(key => (
                          <td key={key} className="py-3 text-muted-foreground">{s?.[key] ?? '—'}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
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
                        }`}>
                          {r.estado}
                        </span>
                      </td>
                      <td className="py-3 text-muted-foreground">{timeAgo(r.created_at)}</td>
                      <td className="py-3">
                        <div className="flex gap-1">
                          {r.estado === 'pendiente' && (
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => updateReferidoEstado(r.id, 'contactado')}>
                              Contactado
                            </Button>
                          )}
                          {(r.estado === 'pendiente' || r.estado === 'contactado') && (
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => updateReferidoEstado(r.id, 'convertido')}>
                              Convertido
                            </Button>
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
    </div>
  );
}
