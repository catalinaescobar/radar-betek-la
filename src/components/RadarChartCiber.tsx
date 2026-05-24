import { useMemo } from 'react';
import {
  Radar,
  RadarChart as RechartsRadar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { DIMENSIONES_CIBER, COLOR_PRIMARIO_CIBER } from '@/utils/scoringCiber';

interface Props {
  scores: Record<string, number>;
}

export function RadarChartCiber({ scores }: Props) {
  const data = useMemo(
    () =>
      DIMENSIONES_CIBER.map((d) => ({
        dimension: d.nombre,
        short: d.codigo,
        score: scores[d.codigo] ?? 0,
        fullMark: 100,
      })),
    [scores],
  );

  return (
    <ResponsiveContainer width="100%" height={350}>
      <RechartsRadar data={data} cx="50%" cy="50%" outerRadius="75%">
        <PolarGrid stroke="hsl(217, 35%, 15%)" />
        <PolarAngleAxis
          dataKey="dimension"
          tick={{ fill: 'hsl(220, 40%, 95%)', fontSize: 11, fontFamily: 'DM Sans' }}
        />
        <PolarRadiusAxis
          angle={30}
          domain={[0, 100]}
          tick={{ fill: 'hsl(215, 30%, 54%)', fontSize: 10 }}
          axisLine={false}
        />
        <Radar
          name="Madurez Ciber"
          dataKey="score"
          stroke={COLOR_PRIMARIO_CIBER}
          fill={COLOR_PRIMARIO_CIBER}
          fillOpacity={0.25}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(216, 40%, 7%)',
            border: `1px solid ${COLOR_PRIMARIO_CIBER}66`,
            borderRadius: '8px',
            color: 'hsl(220, 40%, 95%)',
            fontFamily: 'DM Sans',
          }}
          formatter={(value: number) => [`${value}/100`, 'Score']}
        />
      </RechartsRadar>
    </ResponsiveContainer>
  );
}
