import { useMemo } from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { DIMENSIONES } from '@/data/diagnostico-preguntas';
import { InsightItem } from '@/components/InsightItem';

interface OrgVsTeamComparisonProps {
  orgScores: Record<string, number>;
  indScores: Record<string, number>[]; // array of individual score objects
}

// Org dimensions: I, L, C, D, T, F
// We use all org dimensions for comparison, averaging individual scores
// that map to the same conceptual area

const DIM_LABELS: Record<string, string> = {};
Object.entries(DIMENSIONES).forEach(([key, dim]) => {
  DIM_LABELS[key] = dim.nombre;
});

// 4D AI Fluency dimensions — only these are valid for the team radar
const IND_DIMENSIONS: { key: string; label: string }[] = [
  { key: 'DEL', label: 'Delegación' },
  { key: 'DES', label: 'Descripción' },
  { key: 'DIS', label: 'Discernimiento' },
  { key: 'DIL', label: 'Diligencia' },
];

function averageByDimension(indScores: Record<string, number>[]): Record<string, number> {
  if (indScores.length === 0) return {};
  const avg: Record<string, number> = {};
  for (const { key } of IND_DIMENSIONS) {
    const vals = indScores
      .map(s => s?.[key])
      .filter((v): v is number => typeof v === 'number' && !isNaN(v));
    if (vals.length > 0) {
      avg[key] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    }
  }
  return avg;
}

export function OrgVsTeamComparison({ orgScores, indScores }: OrgVsTeamComparisonProps) {
  const teamAvg = useMemo(() => averageByDimension(indScores), [indScores]);
  const hasIndividuals = indScores.length > 0;

  // Build data for org radar
  const orgData = useMemo(() => {
    return Object.entries(DIMENSIONES).map(([key, dim]) => ({
      dimension: dim.nombre,
      score: orgScores[key] ?? 0,
      fullMark: 100,
    }));
  }, [orgScores]);

  // Build data for team radar — map ind dimensions to display
  // Individual diagnostics use different dimension keys (HDB, DIA, ADP, LID, TEC)
  // We show org dimensions on org radar, and ind dimensions on team radar
  const teamData = useMemo(() => {
    if (!hasIndividuals) return [];
    const indDimNames: Record<string, string> = {
      HDB: 'Habilidades Digitales',
      DIA: 'Datos & IA',
      ADP: 'Adaptabilidad',
      LID: 'Liderazgo Digital',
      TEC: 'Habilidades Técnicas',
    };
    return Object.entries(teamAvg)
      .filter(([key]) => key !== 'overall')
      .map(([key, score]) => ({
        dimension: indDimNames[key] || key,
        score,
        fullMark: 100,
      }));
  }, [teamAvg, hasIndividuals]);

  // Generate insights — compare conceptual overlaps
  const insights = useMemo(() => {
    if (!hasIndividuals) return [];

    // Conceptual mapping: org dimension → ind dimension
    const mapping: [string, string, string][] = [
      ['L', 'LID', 'Liderazgo'],
      ['D', 'DIA', 'Datos & IA'],
      ['T', 'HDB', 'Habilidades Digitales'],
      ['F', 'ADP', 'Adaptabilidad & Aprendizaje'],
    ];

    const result: { type: 'brecha' | 'fortaleza' | 'oportunidad'; text: string }[] = [];

    for (const [orgKey, indKey, label] of mapping) {
      const orgVal = orgScores[orgKey];
      const indVal = teamAvg[indKey];
      if (orgVal == null || indVal == null) continue;
      const diff = orgVal - indVal;

      if (Math.abs(diff) > 15) {
        if (diff > 0) {
          result.push({
            type: 'brecha',
            text: `En ${label}, el liderazgo estima ${orgVal}/100 pero el equipo promedia ${indVal}/100. Hay una brecha de ${diff} puntos que puede requerir formación.`,
          });
        } else {
          result.push({
            type: 'oportunidad',
            text: `En ${label}, el equipo tiene ${indVal}/100 pero el liderazgo estima solo ${orgVal}/100. El talento existe — puede que no se esté aprovechando.`,
          });
        }
      }
    }

    return result;
  }, [orgScores, teamAvg, hasIndividuals]);

  if (!hasIndividuals) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center space-y-3">
        <span className="text-3xl block">🔍</span>
        <h3 className="font-heading text-lg font-bold text-foreground">Percepción directiva vs realidad del equipo</h3>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto">
          Invita a tu equipo para descubrir si la percepción del liderazgo coincide con las habilidades reales.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground">Percepción directiva vs realidad del equipo</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          El diagnóstico organizacional muestra cómo percibe el liderazgo el nivel de la empresa.
          Los diagnósticos individuales muestran las habilidades reales del equipo.
          La diferencia entre ambos es el insight más valioso.
        </p>
      </div>

      {/* Two radars side by side */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Org radar */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h4 className="text-sm font-bold text-foreground mb-1">Percepción directiva</h4>
          <p className="text-xs text-muted-foreground mb-4">Diagnóstico organizacional</p>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={orgData} cx="50%" cy="50%" outerRadius="60%">
              <PolarGrid stroke="hsl(217, 35%, 15%)" />
              <PolarAngleAxis
                dataKey="dimension"
                tick={{ fill: '#A0B0C8', fontSize: 10, fontFamily: 'DM Sans' }}
              />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="Percepción"
                dataKey="score"
                stroke="#6C46EB"
                fill="#6C46EB"
                fillOpacity={0.2}
                strokeWidth={2}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(216, 40%, 7%)',
                  border: '1px solid rgba(108, 70, 235, 0.2)',
                  borderRadius: '8px',
                  color: '#E8EDF5',
                  fontFamily: 'DM Sans',
                }}
                formatter={(value: number) => [`${value}/100`, 'Score']}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Team radar */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h4 className="text-sm font-bold text-foreground mb-1">Habilidades reales del equipo</h4>
          <p className="text-xs text-muted-foreground mb-4">{indScores.length} diagnóstico{indScores.length !== 1 ? 's' : ''} individual{indScores.length !== 1 ? 'es' : ''}</p>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={teamData} cx="50%" cy="50%" outerRadius="60%">
              <PolarGrid stroke="hsl(217, 35%, 15%)" />
              <PolarAngleAxis
                dataKey="dimension"
                tick={{ fill: '#A0B0C8', fontSize: 10, fontFamily: 'DM Sans' }}
              />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="Equipo"
                dataKey="score"
                stroke="#F9B32A"
                fill="#F9B32A"
                fillOpacity={0.2}
                strokeWidth={2}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(216, 40%, 7%)',
                  border: '1px solid rgba(249, 179, 42, 0.2)',
                  borderRadius: '8px',
                  color: '#E8EDF5',
                  fontFamily: 'DM Sans',
                }}
                formatter={(value: number) => [`${value}/100`, 'Score']}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Insights */}
      {insights.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h4 className="text-sm font-bold text-foreground">Insights automáticos</h4>
          {insights.map((insight, i) => (
            <InsightItem key={i} type={insight.type} text={insight.text} />
          ))}
        </div>
      )}
    </div>
  );
}
