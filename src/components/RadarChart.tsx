import { useMemo } from 'react';
import { Radar, RadarChart as RechartsRadar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { DIMENSIONES } from '@/data/diagnostico-preguntas';

interface RadarChartProps {
  scores: Record<string, number>;
  size?: number;
}

export function RadarChart({ scores }: RadarChartProps) {
  const data = useMemo(() => {
    return Object.entries(DIMENSIONES).map(([key, dim]) => ({
      dimension: dim.nombre,
      short: key,
      score: scores[key] ?? 0,
      fullMark: 100,
    }));
  }, [scores]);

  return (
    <ResponsiveContainer width="100%" height={350}>
      <RechartsRadar data={data} cx="50%" cy="50%" outerRadius="75%">
        <PolarGrid stroke="hsl(215, 30%, 20%)" />
        <PolarAngleAxis
          dataKey="dimension"
          tick={{ fill: 'hsl(218, 60%, 95%)', fontSize: 11, fontFamily: 'DM Sans' }}
        />
        <PolarRadiusAxis
          angle={30}
          domain={[0, 100]}
          tick={{ fill: 'hsl(215, 30%, 54%)', fontSize: 10 }}
          axisLine={false}
        />
        <Radar
          name="Madurez"
          dataKey="score"
          stroke="hsl(190, 100%, 50%)"
          fill="hsl(190, 100%, 50%)"
          fillOpacity={0.15}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(216, 40%, 9%)',
            border: '1px solid hsl(190, 100%, 50%, 0.2)',
            borderRadius: '8px',
            color: 'hsl(218, 60%, 95%)',
            fontFamily: 'DM Sans',
          }}
          formatter={(value: number) => [`${value}/100`, 'Score']}
        />
      </RechartsRadar>
    </ResponsiveContainer>
  );
}
