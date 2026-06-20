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

interface DimensionScore {
  id: string
  nombre: string
  score: number
}

interface DimensionInsight {
  nombre: string
  score: number
  insight: string
}

interface DiagnosticoResultadosProps {
  nombre?: string
  scoreGeneral?: number
  nivel?: string
  nivelFrase?: string
  dimensiones?: DimensionScore[]
  dimensionMasBaja?: DimensionInsight
  dimensionMasAlta?: DimensionInsight
  diagId?: string
  resultadosUrl?: string
  isAuthenticated?: boolean
}

const SITE_URL = 'https://radar.betek.la'

const DiagnosticoResultadosEmail = ({
  nombre = 'Colaborador',
  scoreGeneral = 0,
  nivel = '—',
  nivelFrase = '',
  dimensiones = [],
  dimensionMasBaja,
  dimensionMasAlta,
  diagId,
  resultadosUrl,
  isAuthenticated = false,
}: DiagnosticoResultadosProps) => {
  // Saludo solo con primer nombre
  const primerNombre = (nombre || 'Colaborador').trim().split(/\s+/)[0]

  const shareMsg = `Acabo de medir mi nivel de IA y soy ${nivel} con ${scoreGeneral}/100 🚀 ¿Sabes cuál es el tuyo? Mídelo gratis en radar.betek.la`
  const linkedInUrl = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(shareMsg)}`

  // Link para volver a ver resultados (solo si está autenticado)
  const verResultadosUrl = diagId
    ? `${SITE_URL}/diagnostico-individual?resultado=${diagId}`
    : (resultadosUrl ?? SITE_URL)

  const diagnosticoOrgUrl = `${SITE_URL}/diagnostico`

  return (
    <Html lang="es" dir="ltr">
      <Head />
      <Preview>{`Tu resultado: ${scoreGeneral}/100 — nivel ${nivel}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={brand}>
            <Text style={brandText}>BeTek <span style={brandAccent}>Radar IA</span></Text>
          </Section>

          <Heading style={h1}>¡Hola, {primerNombre}! 👋</Heading>
          <Text style={text}>
            Completaste tu diagnóstico de AI Fluency. Estos son tus resultados:
          </Text>

          {/* Score general */}
          <Section style={scoreCard}>
            <Text style={scoreLabel}>Tu score general</Text>
            <Text style={scoreNumber}>{scoreGeneral}<span style={scoreSuffix}>/100</span></Text>
            <Text style={nivelText}>Nivel: <strong style={nivelStrong}>{nivel}</strong></Text>
            {nivelFrase ? <Text style={nivelFraseText}>{nivelFrase}</Text> : null}
          </Section>

          {/* CTA: Ver resultados completos (autenticado) o Diagnóstico de empresa (anónimo) */}
          <Section style={ctaRow}>
            {isAuthenticated ? (
              <Button style={button} href={verResultadosUrl}>Ver mis resultados completos →</Button>
            ) : (
              <Button style={button} href={diagnosticoOrgUrl}>Hacer el diagnóstico de mi empresa →</Button>
            )}
          </Section>

          {/* Dimensiones */}
          <Heading as="h2" style={h2}>Tus 4 dimensiones</Heading>
          {dimensiones.map((dim) => {
            const pct = Math.max(0, Math.min(100, dim.score))
            return (
              <Section key={dim.id} style={dimBlock}>
                <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={dimTable}>
                  <tbody>
                    <tr>
                      <td style={dimNombreCell}>{dim.nombre}</td>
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

          {/* Bloque verde: Mayor fortaleza */}
          {dimensionMasAlta ? (
            <Section style={fortalezaBox}>
              <Text style={fortalezaLabel}>💪 Tu mayor fortaleza</Text>
              <Text style={insightTitle}>{dimensionMasAlta.nombre} ({dimensionMasAlta.score}/100)</Text>
              <Text style={insightText}>{dimensionMasAlta.insight}</Text>
            </Section>
          ) : null}

          {/* Bloque amarillo: Mayor oportunidad de mejora */}
          {dimensionMasBaja ? (
            <Section style={insightBox}>
              <Text style={insightLabel}>🎯 Tu mayor oportunidad de mejora</Text>
              <Text style={insightTitle}>{dimensionMasBaja.nombre} ({dimensionMasBaja.score}/100)</Text>
              <Text style={insightText}>{dimensionMasBaja.insight}</Text>
            </Section>
          ) : null}

          <Hr style={hr} />

          {/* Compartir */}
          <Heading as="h2" style={h2}>¿Lo compartes en LinkedIn?</Heading>
          <Text style={text}>
            Reta a tu red a descubrir su nivel de AI Fluency
          </Text>
          <Section style={ctaRow}>
            <Button style={button} href={linkedInUrl}>Compartir en LinkedIn</Button>
          </Section>
          <Text style={shareNote}>
            Descarga tu tarjeta de competencias desde radar.betek.la y adjúntala al post para más alcance
          </Text>

          <Text style={footer}>
            Si tienes preguntas sobre tu resultado, responde a este correo.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: DiagnosticoResultadosEmail,
  subject: (data: Record<string, any>) =>
    `Tu resultado: ${data?.scoreGeneral ?? 0}/100 — nivel ${data?.nivel ?? ''}`.trim(),
  displayName: 'Resultados diagnóstico individual',
  previewData: {
    nombre: 'Ana Martínez',
    scoreGeneral: 68,
    nivel: 'Usuario efectivo',
    nivelFrase: 'Integras IA en tu trabajo con criterio',
    dimensiones: [
      { id: 'DEL', nombre: 'Delegación', score: 72 },
      { id: 'DES', nombre: 'Descripción', score: 70 },
      { id: 'DIS', nombre: 'Discernimiento', score: 55 },
      { id: 'DIL', nombre: 'Diligencia', score: 75 },
    ],
    dimensionMasAlta: {
      nombre: 'Diligencia',
      score: 75,
      insight: 'Aplicas prácticas sólidas de privacidad, ética y transparencia en tu uso de IA.',
    },
    dimensionMasBaja: {
      nombre: 'Discernimiento',
      score: 55,
      insight: 'Desarrolla el hábito de verificar y cuestionar lo que la IA te entrega.',
    },
    diagId: '00000000-0000-0000-0000-000000000000',
    resultadosUrl: 'https://radar.betek.la/diagnostico-individual',
  },
} satisfies TemplateEntry

export default DiagnosticoResultadosEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const container = { padding: '32px 28px', maxWidth: '560px' }
const brand = { paddingBottom: '24px', borderBottom: '1px solid #E5E7EB', marginBottom: '28px' }
const brandText = { fontSize: '18px', fontWeight: 700 as const, color: '#0B0B0F', margin: 0, letterSpacing: '-0.01em' }
const brandAccent = { color: '#A78BFA', fontWeight: 700 as const }
const h1 = { fontSize: '24px', fontWeight: 700 as const, color: '#0B0B0F', margin: '0 0 12px', letterSpacing: '-0.01em' }
const h2 = { fontSize: '17px', fontWeight: 700 as const, color: '#0B0B0F', margin: '28px 0 12px' }
const text = { fontSize: '15px', color: '#4B5563', lineHeight: '1.6', margin: '0 0 16px' }
const scoreCard = {
  backgroundColor: '#F5F3FF',
  border: '1px solid #DDD6FE',
  borderRadius: '12px',
  padding: '24px',
  textAlign: 'center' as const,
  margin: '20px 0 8px',
}
const scoreLabel = { fontSize: '12px', color: '#6B7280', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: '0 0 8px', fontWeight: 600 as const }
const scoreNumber = { fontSize: '48px', fontWeight: 800 as const, color: '#0B0B0F', margin: '0 0 8px', lineHeight: '1' }
const scoreSuffix = { fontSize: '20px', color: '#6B7280', fontWeight: 600 as const }
const nivelText = { fontSize: '15px', color: '#4B5563', margin: '8px 0 4px' }
const nivelStrong = { color: '#7C3AED' }
const nivelFraseText = { fontSize: '13px', color: '#6B7280', fontStyle: 'italic' as const, margin: '4px 0 0' }
const ctaRow = { textAlign: 'center' as const, margin: '16px 0 8px' }
const dimBlock = {
  padding: '12px 14px',
  backgroundColor: '#F9FAFB',
  borderRadius: '8px',
  margin: '0 0 8px',
}
const dimTable = { width: '100%' }
const dimNombreCell = { fontSize: '14px', color: '#0B0B0F', fontWeight: 600 as const, padding: '0 0 6px', textAlign: 'left' as const }
const dimScoreCell = { fontSize: '14px', color: '#7C3AED', fontWeight: 700 as const, padding: '0 0 6px', textAlign: 'right' as const }
const barTrack = { width: '100%', height: '6px', backgroundColor: '#E5E7EB', borderRadius: '999px', overflow: 'hidden' as const }
const barFill = { height: '6px', backgroundColor: '#7C3AED', borderRadius: '999px' }
const fortalezaBox = {
  backgroundColor: '#DCFCE7',
  border: '1px solid #86EFAC',
  borderRadius: '12px',
  padding: '18px',
  margin: '24px 0 8px',
}
const fortalezaLabel = { fontSize: '12px', color: '#166534', textTransform: 'uppercase' as const, letterSpacing: '0.05em', fontWeight: 700 as const, margin: '0 0 6px' }
const insightBox = {
  backgroundColor: '#FEF3C7',
  border: '1px solid #FCD34D',
  borderRadius: '12px',
  padding: '18px',
  margin: '12px 0 8px',
}
const insightLabel = { fontSize: '12px', color: '#92400E', textTransform: 'uppercase' as const, letterSpacing: '0.05em', fontWeight: 700 as const, margin: '0 0 6px' }
const insightTitle = { fontSize: '15px', color: '#0B0B0F', fontWeight: 700 as const, margin: '0 0 6px' }
const insightText = { fontSize: '14px', color: '#4B5563', lineHeight: '1.5', margin: 0 }
const button = {
  backgroundColor: '#7C3AED',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 600 as const,
  borderRadius: '10px',
  padding: '14px 28px',
  textDecoration: 'none',
  display: 'inline-block',
}
const hr = { borderColor: '#E5E7EB', margin: '32px 0' }
const shareNote = { fontSize: '12px', color: '#6B7280', margin: '8px 0 0', lineHeight: '1.5', textAlign: 'center' as const }
const footer = { fontSize: '12px', color: '#9CA3AF', margin: '32px 0 0', lineHeight: '1.5' }
