import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { RadarChart } from '@/components/RadarChart';
import { ScoreRing } from '@/components/ScoreRing';
import { DimensionCard } from '@/components/DimensionCard';
import { DIMENSIONES } from '@/data/diagnostico-preguntas';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import type { User } from '@supabase/supabase-js';

interface DiagnosticoOrg {
  id: string;
  scores: Record<string, number> | null;
  nivel: string | null;
  created_at: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<{ nombre: string; empresa_id: string } | null>(null);
  const [empresa, setEmpresa] = useState<{ nombre: string } | null>(null);
  const [diagnosticos, setDiagnosticos] = useState<DiagnosticoOrg[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigate('/login');
        return;
      }
      setUser(session.user);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate('/login');
        return;
      }
      setUser(session.user);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      // Get perfil
      const { data: perfilData } = await supabase
        .from('perfiles')
        .select('nombre, empresa_id')
        .eq('id', user.id)
        .single();

      if (perfilData) {
        setPerfil(perfilData);

        if (perfilData.empresa_id) {
          // Get empresa
          const { data: empData } = await supabase
            .from('empresas')
            .select('nombre')
            .eq('id', perfilData.empresa_id)
            .single();
          setEmpresa(empData);

          // Get diagnosticos
          const { data: diagData } = await supabase
            .from('diagnosticos_org')
            .select('id, scores, nivel, created_at')
            .eq('empresa_id', perfilData.empresa_id)
            .order('created_at', { ascending: false });

          setDiagnosticos((diagData as DiagnosticoOrg[]) || []);
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [user]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Cargando...</div>
      </div>
    );
  }

  const lastDiag = diagnosticos[0];
  const lastScores = lastDiag?.scores as Record<string, number> | undefined;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/dashboard" />
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{perfil?.nombre}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>Cerrar sesión</Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-8">
        {/* Title */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold text-foreground">{empresa?.nombre || 'Mi empresa'}</h2>
            <p className="text-muted-foreground text-sm">Dashboard de madurez digital</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => navigate('/diagnostico')}>Diagnóstico empresa</Button>
            <Button variant="outline" onClick={() => navigate('/diagnostico-individual')}>Diagnóstico personal</Button>
          </div>
        </div>

        {lastDiag && lastScores ? (
          <>
            {/* Main score + radar */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-lg bg-card p-6 border border-border flex flex-col items-center justify-center">
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">Score general</h3>
                <div className="relative inline-flex">
                  <ScoreRing score={lastScores.overall ?? 0} size={180} strokeWidth={10} />
                </div>
                <div className="mt-4">
                  <span className="text-sm font-medium text-muted-foreground">Nivel: {lastDiag.nivel}</span>
                </div>
              </div>

              <div className="rounded-lg bg-card p-6 border border-border">
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">Radar de madurez</h3>
                <RadarChart scores={lastScores} />
              </div>
            </div>

            {/* Dimension cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(DIMENSIONES).map(([key, dim]) => (
                <DimensionCard
                  key={key}
                  icon={dim.icon}
                  nombre={dim.nombre}
                  score={lastScores[key] ?? 0}
                  accentColor={dim.color}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-lg bg-card p-12 border border-border text-center">
            <p className="text-muted-foreground mb-4">Aún no tienes diagnósticos organizacionales</p>
            <Button onClick={() => navigate('/diagnostico')}>Hacer primer diagnóstico</Button>
          </div>
        )}

        {/* Historial */}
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
      </main>
    </div>
  );
}
