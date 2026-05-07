import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ResponsiveContainer,
  Radar,
  RadarChart as RechartsRadar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Tooltip,
} from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AppFooter } from '@/components/AppFooter';

type EquipoData = {
  empresaNombre: string;
  totalCompletados: number;
  promedioGlobal: number;
  promedioPorDimension: {
    delegacion: number;
    descripcion: number;
    discernimiento: number;
    diligencia: number;
  };
  distribucionNiveles: Record<string, number>;
};

const NIVELES: { key: string; variant: 'destructive' | 'secondary' | 'default' | 'outline'; className?: string }[] = [
  { key: 'IA Ausente', variant: 'destructive' },
  { key: 'Explorando IA', variant: 'secondary' },
  { key: 'Adoptando IA', variant: 'default' },
  { key: 'Liderando con IA', variant: 'default', className: 'bg-green-600 text-white hover:bg-green-600/90' },
];

function RadarEquipo({ data, dimmed }: { data: { label: string; value: number }[]; dimmed?: boolean }) {
  const chartData = data.map((d) => ({ dimension: d.label, score: d.value, fullMark: 100 }));
  return (
    <div className={dimmed ? 'opacity-30 pointer-events-none' : ''}>
      <ResponsiveContainer width="100%" height={340}>
        <RechartsRadar cx="50%" cy="50%" outerRadius="60%" data={chartData}>
          <PolarGrid stroke="hsl(217, 35%, 15%)" />
          <PolarAngleAxis dataKey="dimension" tick={{ fill: '#A0B0C8', fontSize: 11, fontFamily: 'DM Sans' }} />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar name="Score" dataKey="score" stroke="hsl(255, 82%, 60%)" fill="hsl(255, 82%, 60%)" fillOpacity={0.25} strokeWidth={2} />
          <Tooltip contentStyle={{ backgroundColor: 'hsl(216, 40%, 7%)', border: '1px solid hsl(255, 82%, 60%, 0.2)', borderRadius: '8px', color: '#fff', fontFamily: 'DM Sans' }} />
        </RechartsRadar>
      </ResponsiveContainer>
    </div>
  );
}

export default function EquipoPublico() {
  const { empresaId } = useParams<{ empresaId: string }>();
  const [data, setData] = useState<EquipoData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!empresaId) {
        setError(true);
        setLoading(false);
        return;
      }
      try {
        const { data: res, error: err } = await supabase.functions.invoke('get-equipo-publico', {
          body: { empresaId },
        });
        console.log('response de edge function:', res, err);
        if (!active) return;
        if (err || !res || typeof res.totalCompletados === 'undefined') {
          setError(true);
        } else {
          setData(res as EquipoData);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [empresaId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-lg text-foreground">No encontramos este equipo.</p>
        <Link to="/" className="text-primary hover:underline text-sm">← Volver al inicio</Link>
      </div>
    );
  }

  const radarData = [
    { label: 'Delegación', value: data.promedioPorDimension.delegacion },
    { label: 'Descripción', value: data.promedioPorDimension.descripcion },
    { label: 'Discernimiento', value: data.promedioPorDimension.discernimiento },
    { label: 'Diligencia', value: data.promedioPorDimension.diligencia },
  ];
  const enoughData = data.totalCompletados >= 3;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 max-w-3xl w-full mx-auto px-6 pt-16 pb-12 space-y-8">
        {/* Encabezado */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground">Equipo {data.empresaNombre}</h1>
          <p className="text-muted-foreground mt-2">
            {data.totalCompletados} {data.totalCompletados === 1 ? 'persona ha medido sus' : 'personas han medido sus'} competencias en IA
          </p>
        </div>

        {/* Radar */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Competencias promedio del equipo</CardTitle>
          </CardHeader>
          <CardContent>
            {!data.promedioPorDimension ? (
              <p className="text-sm text-muted-foreground text-center">Cargando datos del equipo...</p>
            ) : (
              <>
                <RadarEquipo data={radarData} dimmed={!enoughData} />
                {enoughData ? (
                  <p className="text-xs text-muted-foreground mt-3 text-center">
                    Datos anonimizados — ningún resultado individual es visible.
                  </p>
                ) : (
                  <p className="text-sm text-foreground/80 mt-4 text-center">
                    Se necesitan al menos 3 diagnósticos para mostrar el radar del equipo. Actualmente hay {data.totalCompletados}. Invita a tus colegas para desbloquearlo.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Distribución */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Distribución del equipo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {NIVELES.map((n) => {
                const count = data.distribucionNiveles[n.key] ?? 0;
                const isZero = count === 0;
                return (
                  <div
                    key={n.key}
                    className={`flex flex-col items-center gap-2 rounded-lg border border-border p-3 ${isZero ? 'opacity-40' : ''}`}
                  >
                    <Badge variant={n.variant} className={n.className}>{n.key}</Badge>
                    <span className="text-2xl font-bold text-foreground">{count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-6 text-center space-y-3">
            <h3 className="font-heading text-xl font-bold text-foreground">¿Aún no hiciste el tuyo?</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              El diagnóstico toma 5 minutos. Tu resultado se vincula automáticamente a este equipo si usas tu correo corporativo.
            </p>
            <Button asChild>
              <Link to="/diagnostico-individual">Hacer mi diagnóstico</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
      <AppFooter />
    </div>
  );
}
