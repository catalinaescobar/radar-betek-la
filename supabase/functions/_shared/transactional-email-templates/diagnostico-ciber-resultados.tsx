/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface DimensionCiber {
  codigo: string
  nombre: string
  score: number
}

interface RecomendacionCiber {
  codigo: string
  nombre: string
  score: number
  items: string[]
}

interface DiagnosticoCiberProps {
  nombre?: string
  scoreGeneral?: number
  nivel?: string
  nivelFrase?: string
  dimensiones?: DimensionCiber[]
  recomendaciones?: RecomendacionCiber[]
  diagId?: string
  resultadosUrl?: string
}

const SITE_URL = 'https://radar.betek.la'
const CIBER_COLOR = '#0E4D7B'
const NIVEL_COLORS: Record<string, string> = {
  Expuesto: '#C0392B',
  Consciente: '#D4700A',
  Organizado: '#2980B9',
  Resiliente: '#1A6B4A',
}

const DiagnosticoCiberEmail = ({
  nombre = 'Colaborador',
  scoreGeneral = 0,
  nivel = '—',
  nivelFrase = '',
  dimensiones = [],
  diagId,
  resultadosUrl,
  recomendaciones = [],
}: DiagnosticoCiberProps) => {
  const primerNombre = (nombre || 'Colaborador').trim().split(/\s+/)[0]
  const nivelColor = NIVEL_COLORS[nivel] ?? CIBER_COLOR
  const verUrl = diagId
    ? `${SITE_URL}/diagnostico-ciber?resultado=${diagId}`
    : (resultadosUrl ?? `${SITE_URL}/diagnostico-ciber`)

  return (
    <Html lang="es" dir="ltr">
      <Head />
      <Preview>{`Tu diagnóstico de ciberseguridad: ${scoreGeneral}/100 — nivel ${nivel}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={brand}>
            <Text style={brandText}>BeTek <span style={brandAccent}>Radar Ciber</span></Text>
          </Section>

          <Heading style={h1}>¡Hola, {primerNombre}! 👋</Heading>
          <Text style={text}>
            Completaste tu diagnóstico de ciberseguridad organizacional. Estos son tus resultados:
          </Text>

          <Section style={scoreCard}>
            <Text style={scoreLabel}>Tu score general</Text>
            <Text style={scoreNumber}>{scoreGeneral}<span style={scoreSuffix}>/100</span></Text>
            <Text style={nivelText}>Nivel: <strong style={{ color: nivelColor }}>{nivel}</strong></Text>
            {nivelFrase ? <Text style={nivelFraseText}>{nivelFrase}</Text> : null}
          </Section>

          <Section style={ctaRow}>
            <Button style={button} href={verUrl}>Ver mi reporte completo →</Button>
          </Section>

          <Heading as="h2" style={h2}>Tus 6 dimensiones</Heading>
          {dimensiones.map((dim) => {
            const pct = Math.max(0, Math.min(100, dim.score))
            return (
              <Section key={dim.codigo} style={dimBlock}>
                <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
                  <tbody>
                    <tr>
                      <td style={dimNombreCell}>{dim.codigo} · {dim.nombre}</td>
                      <td style={dimScoreCell}>{dim.score}/100</td>
                    </tr>
                  </tbody>
                </table>
                <div style={barTrack}>
                  <div style={{ ...barFill, width: `${pct}%` }} />
                </div>
              </Section>
            )
          })}

          {recomendaciones.length > 0 ? (
            <>
              <Hr style={hr} />
              <Heading as="h2" style={h2}>Tu plan de acción prioritario</Heading>
              <Text style={text}>
                Basado en tu nivel <strong>{nivel}</strong> y tus dimensiones con mayor oportunidad:
              </Text>
              {recomendaciones.map((rec) => (
                <Section key={rec.codigo} style={recBlock}>
                  <Text style={recHeader}>
                    📌 {rec.nombre} <span style={recScore}>— {rec.score}/100</span>
                  </Text>
                  {rec.items.map((item, i) => (
                    <Text key={i} style={recItem}>• {item}</Text>
                  ))}
                </Section>
              ))}
            </>
          ) : null}

          <Hr style={hr} />

          <Text style={footer}>
            Si tienes preguntas sobre tu resultado, responde a este correo.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: DiagnosticoCiberEmail,
  subject: (data: Record<string, any>) =>
    `Tu diagnóstico de ciberseguridad: ${data?.scoreGeneral ?? 0}/100 — nivel ${data?.nivel ?? ''}`.trim(),
  displayName: 'Resultados diagnóstico Ciber organizacional',
  previewData: {
    nombre: 'Ana Martínez',
    scoreGeneral: 54,
    nivel: 'Consciente',
    nivelFrase: 'Hay conciencia del problema pero sin estructura. Las acciones son reactivas, no preventivas.',
    dimensiones: [
      { codigo: 'CS', nombre: 'Cultura de Seguridad', score: 60 },
      { codigo: 'LG', nombre: 'Liderazgo y Gobernanza', score: 55 },
      { codigo: 'GA', nombre: 'Gestión de Accesos', score: 70 },
      { codigo: 'RI', nombre: 'Respuesta a Incidentes', score: 45 },
      { codigo: 'SA', nombre: 'Seguridad en IA', score: 30 },
      { codigo: 'FC', nombre: 'Formación Continua', score: 65 },
    ],
    diagId: '00000000-0000-0000-0000-000000000000',
    recomendaciones: [
      { codigo: 'SA', nombre: 'Seguridad en IA', score: 30, items: [
        'Hacer esta semana un inventario de qué herramientas de IA usa el equipo.',
        'Comunicar qué información NO debe compartirse con herramientas de IA.',
        'Incluir el uso responsable de IA en la próxima reunión de equipo.',
      ] },
      { codigo: 'RI', nombre: 'Respuesta a Incidentes', score: 45, items: [
        'Realizar un ejercicio tabletop de 2 horas con el equipo directivo.',
        'Documentar y probar el proceso de recuperación de backups.',
        'Crear un árbol de comunicación de crisis.',
      ] },
    ],
  },
} satisfies TemplateEntry

export default DiagnosticoCiberEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const container = { padding: '32px 28px', maxWidth: '560px' }
const brand = { paddingBottom: '24px', borderBottom: '1px solid #E5E7EB', marginBottom: '28px' }
const brandText = { fontSize: '18px', fontWeight: 700 as const, color: '#0B0B0F', margin: 0, letterSpacing: '-0.01em' }
const brandAccent = { color: CIBER_COLOR, fontWeight: 700 as const }
const h1 = { fontSize: '24px', fontWeight: 700 as const, color: '#0B0B0F', margin: '0 0 12px', letterSpacing: '-0.01em' }
const h2 = { fontSize: '17px', fontWeight: 700 as const, color: '#0B0B0F', margin: '28px 0 12px' }
const text = { fontSize: '15px', color: '#4B5563', lineHeight: '1.6', margin: '0 0 16px' }
const scoreCard = {
  backgroundColor: '#EFF6FB',
  border: `1px solid ${CIBER_COLOR}33`,
  borderRadius: '12px',
  padding: '24px',
  textAlign: 'center' as const,
  margin: '20px 0 8px',
}
const scoreLabel = { fontSize: '12px', color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: '0 0 8px', fontWeight: 600 as const }
const scoreNumber = { fontSize: '48px', fontWeight: 800 as const, color: '#0B0B0F', margin: '0 0 8px', lineHeight: '1' }
const scoreSuffix = { fontSize: '20px', color: '#6B7280', fontWeight: 600 as const }
const nivelText = { fontSize: '15px', color: '#4B5563', margin: '8px 0 4px' }
const nivelFraseText = { fontSize: '13px', color: '#6B7280', fontStyle: 'italic' as const, margin: '4px 0 0' }
const ctaRow = { textAlign: 'center' as const, margin: '16px 0 8px' }
const dimBlock = { padding: '12px 14px', backgroundColor: '#F9FAFB', borderRadius: '8px', margin: '0 0 8px' }
const dimNombreCell = { fontSize: '14px', color: '#0B0B0F', fontWeight: 600 as const, padding: '0 0 6px', textAlign: 'left' as const }
const dimScoreCell = { fontSize: '14px', color: CIBER_COLOR, fontWeight: 700 as const, padding: '0 0 6px', textAlign: 'right' as const }
const barTrack = { width: '100%', height: '6px', backgroundColor: '#E5E7EB', borderRadius: '999px', overflow: 'hidden' as const }
const barFill = { height: '6px', backgroundColor: CIBER_COLOR, borderRadius: '999px' }
const button = {
  backgroundColor: CIBER_COLOR,
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 600 as const,
  borderRadius: '10px',
  padding: '14px 28px',
  textDecoration: 'none',
  display: 'inline-block',
}
const hr = { borderColor: '#E5E7EB', margin: '32px 0' }
const footer = { fontSize: '12px', color: '#9CA3AF', margin: '32px 0 0', lineHeight: '1.5' }
const recBlock = { padding: '14px 16px', backgroundColor: '#F9FAFB', borderRadius: '8px', borderLeft: `3px solid ${CIBER_COLOR}`, margin: '0 0 12px' }
const recHeader = { fontSize: '14px', color: '#0B0B0F', fontWeight: 700 as const, margin: '0 0 8px' }
const recScore = { color: CIBER_COLOR, fontWeight: 700 as const }
const recItem = { fontSize: '13px', color: '#4B5563', lineHeight: '1.6', margin: '0 0 6px', paddingLeft: '4px' }
