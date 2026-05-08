import { useMemo, useState } from 'react';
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
import { Button } from '@/components/ui/button';

interface Props {
  orgScores: Record<string, number> | null;
  indScores: Record<string, number>[];
  shareableLink?: string;
}

const ORG_KEYS = ['L', 'C', 'D', 'I', 'T', 'F'] as const;
const IND_DIMENSIONS: { key: string; label: string }[] = [
  { key: 'DEL', label: 'Delegación' },
  { key: 'DES', label: 'Descripción' },
  { key: 'DIS', label: 'Discernimiento' },
  { key: 'DIL', label: 'Diligencia' },
];

function avg(nums: number[]): number {
  if (!nums.length) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

function averageByDimension(indScores: Record<string, number>[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const { key } of IND_DIMENSIONS) {
    const vals = indScores
      .map(s => s?.[key])
      .filter((v): v is number => typeof v === 'number' && !isNaN(v));
    if (vals.length) result[key] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  return result;
}

type QuadrantKey = 'iaLista' | 'inversion' | 'talento' | 'partida';
const QUADRANTS: Record<QuadrantKey, { name: string; icon: string; bg: string; bgActive: string; description: string }> = {
  iaLista: {
    name: 'Organización IA-lista',
    icon: '🟢',
    bg: 'hsl(var(--success) / 0.08)',
    bgActive: 'hsl(var(--success) / 0.22)',
    description: 'Tu organización y tu equipo están alineados. Las condiciones que has creado se reflejan en las capacidades reales de tus colaboradores. Es el momento de escalar.',
  },
  inversion: {
    name: 'Inversión sin retorno aún',
    icon: '🟡',
    bg: 'hsl(var(--warning) / 0.08)',
    bgActive: 'hsl(var(--warning) / 0.22)',
    description: 'Tu organización ha creado condiciones favorables para la IA, pero tu equipo aún no ha desarrollado las habilidades para aprovecharlas. La brecha está en la formación individual.',
  },
  talento: {
    name: 'Talento atrapado',
    icon: '🟠',
    bg: 'hsl(25 90% 55% / 0.08)',
    bgActive: 'hsl(25 90% 55% / 0.22)',
    description: 'Tus colaboradores tienen más capacidad de la que la organización les permite usar. La barrera no es el talento — es el entorno: cultura, procesos o liderazgo.',
  },
  partida: {
    name: 'Punto de partida',
    icon: '🔴',
    bg: 'hsl(var(--destructive) / 0.08)',
    bgActive: 'hsl(var(--destructive) / 0.22)',
    description: 'Tanto la organización como el equipo están en etapas iniciales. Hay una oportunidad de construir con un enfoque coherente en ambas capas.',
  },
};

function getQuadrant(org: number, team: number): QuadrantKey {
  if (org >= 50 && team >= 50) return 'iaLista';
  if (org >= 50 && team < 50) return 'inversion';
  if (org < 50 && team >= 50) return 'talento';
  return 'partida';
}

interface Insight {
  type: 'brecha' | 'alineacion';
  title: string;
  text: string;
}

function buildInsights(orgScores: Record<string, number>, teamAvg: Record<string, number>): Insight[] {
  const insights: Insight[] = [];
  const team4D = avg(IND_DIMENSIONS.map(d => teamAvg[d.key]).filter(v => typeof v === 'number'));

  // Insight 1: Talento Preparado (T) vs promedio 4D
  const t = orgScores['T'] ?? 0;
  const diff1 = t - team4D;
  if (diff1 > 20) {
    insights.push({ type: 'brecha', title: 'Talento Preparado vs fluencia IA del equipo',
      text: 'Tu organización invierte en desarrollo de talento digital, pero los diagnósticos individuales muestran brechas concretas en fluencia IA. Considera rutas de formación personalizadas por rol.' });
  } else if (diff1 < -20) {
    insights.push({ type: 'brecha', title: 'Talento Preparado vs fluencia IA del equipo',
      text: 'Tu equipo tiene más capacidades de las que la organización reconoce. Revisa si tus procesos de talento reflejan esta realidad.' });
  } else {
    insights.push({ type: 'alineacion', title: 'Talento Preparado vs fluencia IA del equipo',
      text: 'Hay coherencia entre cómo la organización gestiona el talento y las capacidades reales del equipo. Buen punto de partida para escalar.' });
  }

  // Insight 2: IA en Operación (I) vs promedio DEL+DES
  const i = orgScores['I'] ?? 0;
  const opTeam = avg([teamAvg['DEL'], teamAvg['DES']].filter(v => typeof v === 'number'));
  const diff2 = i - opTeam;
  if (diff2 > 20) {
    insights.push({ type: 'brecha', title: 'IA en Operación vs práctica del equipo',
      text: 'Tienes herramientas y procesos de IA en operación, pero tu equipo tiene dificultades para delegar tareas a la IA o formular bien lo que necesita. El cuello de botella es la habilidad práctica.' });
  } else if (diff2 < -20) {
    insights.push({ type: 'brecha', title: 'IA en Operación vs práctica del equipo',
      text: 'Tu equipo sabe usar la IA en la práctica, pero la organización no ha formalizado su uso operacional. Hay usos informales que podrían institucionalizarse.' });
  } else {
    insights.push({ type: 'alineacion', title: 'IA en Operación vs práctica del equipo',
      text: 'El uso operacional de IA está respaldado por las habilidades reales del equipo.' });
  }

  // Insight 3: Cultura (C) vs Diligencia (DIL)
  const c = orgScores['C'] ?? 0;
  const dil = teamAvg['DIL'] ?? 0;
  const diff3 = c - dil;
  if (diff3 > 20) {
    insights.push({ type: 'brecha', title: 'Cultura de Adopción vs Diligencia del equipo',
      text: 'La organización promueve la experimentación con IA, pero el equipo aún no ha incorporado criterios de uso responsable. Complementa la cultura de innovación con formación en ética y riesgos de IA.' });
  } else if (diff3 < -20) {
    insights.push({ type: 'brecha', title: 'Cultura de Adopción vs Diligencia del equipo',
      text: 'Tu equipo es cuidadoso y responsable con la IA, pero la cultura organizacional no está creando espacio para experimentar. El exceso de control puede estar frenando la adopción.' });
  } else {
    insights.push({ type: 'alineacion', title: 'Cultura de Adopción vs Diligencia del equipo',
      text: 'La cultura de adopción está alineada con el nivel de responsabilidad del equipo. Buena base para iniciativas más ambiciosas.' });
  }

  return insights;
}

export function AlineacionOrgEquipo({ orgScores, indScores, shareableLink }: Props) {
  const [copied, setCopied] = useState(false);
  const teamCount = indScores.length;
  const unlocked = teamCount >= 3 && !!orgScores;

  const teamAvg = useMemo(() => averageByDimension(indScores), [indScores]);

  const orgAvg = useMemo(() => {
    if (!orgScores) return 0;
    return avg(ORG_KEYS.map(k => orgScores[k]).filter(v => typeof v === 'number'));
  }, [orgScores]);

  const team4DAvg = useMemo(
    () => avg(IND_DIMENSIONS.map(d => teamAvg[d.key]).filter(v => typeof v === 'number')),
    [teamAvg]
  );

  const orgRadarData = useMemo(() => {
    if (!orgScores) return [];
    return ORG_KEYS.map(k => ({
      dimension: DIMENSIONES[k].nombre,
      score: orgScores[k] ?? 0,
      fullMark: 100,
    }));
  }, [orgScores]);

  const teamRadarData = useMemo(
    () => IND_DIMENSIONS.map(d => ({ dimension: d.label, score: teamAvg[d.key] ?? 0, fullMark: 100 })),
    [teamAvg]
  );

  const activeQ = getQuadrant(orgAvg, team4DAvg);
  const insights = useMemo(() => (orgScores ? buildInsights(orgScores, teamAvg) : []), [orgScores, teamAvg]);

  const copyLink = async () => {
    if (!shareableLink) return;
    await navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ─── LOCKED STATE ───
  if (!unlocked) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center space-y-4">
        <span className="text-4xl block">🔒</span>
        <h3 className="font-heading text-lg font-bold text-foreground">Alineación Org-Equipo</h3>
        <p className="text-sm text-foreground max-w-xl mx-auto">
          Este panel se desbloquea cuando al menos 3 colaboradores completen su diagnóstico individual.
        </p>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          Comparte el enlace del diagnóstico con tu equipo para ver cómo se alinean las capacidades reales con lo que la organización está construyendo.
        </p>
        <p className="text-xs text-muted-foreground">
          Progreso: {teamCount} / 3 diagnósticos individuales
        </p>
        {shareableLink && (
          <Button onClick={copyLink} variant="outline">
            {copied ? '✅ Enlace copiado' : '📋 Copiar enlace del diagnóstico'}
          </Button>
        )}
      </div>
    );
  }

  // ─── ACTIVE STATE ───
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground">Alineación Org-Equipo</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          Cómo se alinea lo que la organización está construyendo con las capacidades reales del equipo.
        </p>
      </div>

      {/* ── SECTION 1 — Two radars ── */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-border bg-card p-5">
          <h4 className="text-sm font-bold text-foreground mb-1">Organización</h4>
          <p className="text-xs text-muted-foreground mb-4">Diagnóstico organizacional · 6 dimensiones</p>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={orgRadarData} cx="50%" cy="50%" outerRadius="60%">
              <PolarGrid stroke="hsl(217, 35%, 15%)" />
              <PolarAngleAxis dataKey="dimension" tick={{ fill: '#A0B0C8', fontSize: 10, fontFamily: 'DM Sans' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar name="Org" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} strokeWidth={2} />
              <Tooltip contentStyle={{ backgroundColor: 'hsl(216, 40%, 7%)', border: '1px solid hsl(var(--primary) / 0.2)', borderRadius: '8px', color: '#E8EDF5' }} formatter={(v: number) => [`${v}/100`, 'Score']} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="text-center mt-2">
            <p className="text-xs text-muted-foreground">Promedio organizacional</p>
            <p className="text-2xl font-heading font-bold text-foreground">{orgAvg}%</p>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <h4 className="text-sm font-bold text-foreground mb-1">Equipo</h4>
          <p className="text-xs text-muted-foreground mb-4">Habilidades reales · 4 dimensiones 4D</p>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={teamRadarData} cx="50%" cy="50%" outerRadius="60%">
              <PolarGrid stroke="hsl(217, 35%, 15%)" />
              <PolarAngleAxis dataKey="dimension" tick={{ fill: '#A0B0C8', fontSize: 10, fontFamily: 'DM Sans' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar name="Equipo" dataKey="score" stroke="#F9B32A" fill="#F9B32A" fillOpacity={0.2} strokeWidth={2} />
              <Tooltip contentStyle={{ backgroundColor: 'hsl(216, 40%, 7%)', border: '1px solid rgba(249, 179, 42, 0.2)', borderRadius: '8px', color: '#E8EDF5' }} formatter={(v: number) => [`${v}/100`, 'Score']} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="text-center mt-2">
            <p className="text-xs text-muted-foreground">Promedio del equipo</p>
            <p className="text-2xl font-heading font-bold text-foreground">{team4DAvg}%</p>
            <p className="text-xs text-muted-foreground mt-1">Promedio de {teamCount} colaborador{teamCount !== 1 ? 'es' : ''}</p>
          </div>
        </div>
      </div>

      {/* ── SECTION 2 — Alignment matrix ── */}
      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div>
          <h4 className="text-sm font-bold text-foreground">Matriz de alineación</h4>
          <p className="text-xs text-muted-foreground mt-1">
            Posición de tu empresa según habilitación organizacional y capacidad real del equipo.
          </p>
        </div>

        <div className="flex justify-center">
          <div className="relative" style={{ width: '100%', maxWidth: 480 }}>
            {/* Y axis label */}
            <div
              className="absolute text-[11px] font-medium text-muted-foreground"
              style={{ left: -8, top: '50%', transform: 'translate(-100%, -50%) rotate(-90deg)', transformOrigin: 'center', whiteSpace: 'nowrap' }}
            >
              Habilitación organizacional →
            </div>

            {/* Matrix */}
            <div
              className="relative grid grid-cols-2 grid-rows-2 rounded-lg overflow-hidden border border-border"
              style={{ aspectRatio: '1 / 1' }}
            >
              {/* Top-left: inversion (org high, team low) */}
              <div className="p-3 flex flex-col justify-start" style={{ background: activeQ === 'inversion' ? QUADRANTS.inversion.bgActive : QUADRANTS.inversion.bg }}>
                <span className="text-base">{QUADRANTS.inversion.icon}</span>
                <span className="text-[11px] font-bold text-foreground leading-tight mt-1">{QUADRANTS.inversion.name}</span>
              </div>
              {/* Top-right: iaLista (org high, team high) */}
              <div className="p-3 flex flex-col justify-start items-end text-right" style={{ background: activeQ === 'iaLista' ? QUADRANTS.iaLista.bgActive : QUADRANTS.iaLista.bg }}>
                <span className="text-base">{QUADRANTS.iaLista.icon}</span>
                <span className="text-[11px] font-bold text-foreground leading-tight mt-1">{QUADRANTS.iaLista.name}</span>
              </div>
              {/* Bottom-left: partida (org low, team low) */}
              <div className="p-3 flex flex-col justify-end" style={{ background: activeQ === 'partida' ? QUADRANTS.partida.bgActive : QUADRANTS.partida.bg }}>
                <span className="text-base">{QUADRANTS.partida.icon}</span>
                <span className="text-[11px] font-bold text-foreground leading-tight mt-1">{QUADRANTS.partida.name}</span>
              </div>
              {/* Bottom-right: talento (org low, team high) */}
              <div className="p-3 flex flex-col justify-end items-end text-right" style={{ background: activeQ === 'talento' ? QUADRANTS.talento.bgActive : QUADRANTS.talento.bg }}>
                <span className="text-base">{QUADRANTS.talento.icon}</span>
                <span className="text-[11px] font-bold text-foreground leading-tight mt-1">{QUADRANTS.talento.name}</span>
              </div>

              {/* Divider lines at 50% */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 bottom-0 border-l border-dashed border-border" style={{ left: '50%' }} />
                <div className="absolute left-0 right-0 border-t border-dashed border-border" style={{ top: '50%' }} />
              </div>

              {/* Active dot */}
              <div
                className="absolute pointer-events-none z-20"
                style={{
                  left: `${team4DAvg}%`,
                  bottom: `${orgAvg}%`,
                  transform: 'translate(-50%, 50%)',
                }}
              >
                <div
                  className="rounded-full border-2 border-background"
                  style={{
                    width: 22,
                    height: 22,
                    background: 'hsl(var(--primary))',
                    boxShadow: '0 0 0 6px hsl(0 0% 100% / 0.6), 0 4px 12px hsl(var(--primary) / 0.5)',
                  }}
                  title={`Org ${orgAvg}% / Equipo ${team4DAvg}%`}
                />
              </div>
            </div>

            {/* X axis label */}
            <p className="text-center text-[11px] font-medium text-muted-foreground mt-2">
              Capacidad del equipo →
            </p>
          </div>
        </div>

        {/* Active quadrant description */}
        <div className="rounded-md border border-border bg-muted/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span>{QUADRANTS[activeQ].icon}</span>
            <span className="text-sm font-bold text-foreground">{QUADRANTS[activeQ].name}</span>
            <span className="text-xs text-muted-foreground ml-auto">Org {orgAvg}% · Equipo {team4DAvg}%</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">{QUADRANTS[activeQ].description}</p>
        </div>
      </div>

      {/* ── SECTION 3 — Insights ── */}
      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <h4 className="text-sm font-bold text-foreground">Insights del cruce Org × Equipo</h4>
        <div className="space-y-3">
          {insights.map((insight, i) => {
            const isBrecha = insight.type === 'brecha';
            return (
              <div
                key={i}
                className={`border-l-2 pl-4 py-2 ${isBrecha ? 'border-l-warning' : 'border-l-success'}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm">{isBrecha ? '⚠️' : '✅'}</span>
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {isBrecha ? 'Brecha' : 'Alineación'}
                  </span>
                  <span className="text-xs font-medium text-foreground ml-1">· {insight.title}</span>
                </div>
                <p className="text-sm text-foreground">{insight.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
