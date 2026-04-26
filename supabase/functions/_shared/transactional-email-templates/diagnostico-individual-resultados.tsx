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
  Link,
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

interface DiagnosticoResultadosProps {
  nombre?: string
  scoreGeneral?: number
  nivel?: string
  nivelFrase?: string
  dimensiones?: DimensionScore[]
  dimensionMasBaja?: { nombre: string; score: number; insight: string }
  resultadosUrl?: string
}

const SITE_URL = 'https://radar.betek.la'

const DiagnosticoResultadosEmail = ({
  nombre = 'Colaborador',
  scoreGeneral = 0,
  nivel = '—',
  nivelFrase = '',
  dimensiones = [],
  dimensionMasBaja,
  resultadosUrl = SITE_URL,
}: DiagnosticoResultadosProps) => {
  const linkedInMsg = `Acabo de medir mi uso estratégico de la IA y obtuve ${scoreGeneral}/100 — nivel ${nivel}. ¿En qué nivel estás tú? Descúbrelo aquí → ${SITE_URL}`
  const whatsappMsg = `Acabo de medir mi uso estratégico de la IA y obtuve ${scoreGeneral}/100 — nivel ${nivel}. ¿Quieres saber en qué nivel estás? Hazlo aquí → ${SITE_URL}`
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SITE_URL)}&summary=${encodeURIComponent(linkedInMsg)}`
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappMsg)}`

  return (
    <Html lang="es" dir="ltr">
      <Head />
      <Preview>{`Tu resultado: ${scoreGeneral}/100 — nivel ${nivel}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={brand}>
            <Text style={brandText}>BeTek <span style={brandAccent}>Radar IA</span></Text>
          </Section>

          <Heading style={h1}>¡Hola, {nombre}! 👋</Heading>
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

          {/* Dimensiones */}
          <Heading as="h2" style={h2}>Tus 4 dimensiones</Heading>
          {dimensiones.map((dim) => (
            <Section key={dim.id} style={dimRow}>
              <Text style={dimNombre}>{dim.nombre}</Text>
              <Text style={dimScore}>{dim.score}/100</Text>
            </Section>
          ))}

          {/* Insight incómodo */}
          {dimensionMasBaja ? (
            <Section style={insightBox}>
              <Text style={insightLabel}>🎯 Tu mayor oportunidad de mejora</Text>
              <Text style={insightTitle}>{dimensionMasBaja.nombre} ({dimensionMasBaja.score}/100)</Text>
              <Text style={insightText}>{dimensionMasBaja.insight}</Text>
            </Section>
          ) : null}

          {/* CTA */}
          <Section style={{ textAlign: 'center', margin: '32px 0' }}>
            <Button style={button} href={resultadosUrl}>
              Ver mis resultados completos
            </Button>
          </Section>

          <Hr style={hr} />

          {/* Compartir */}
          <Heading as="h2" style={h2}>Comparte tu resultado</Heading>
          <Text style={text}>
            Reta a tu red a medir su nivel de AI Fluency:
          </Text>
          <Section style={shareRow}>
            <Link style={shareLink} href={linkedInUrl}>🔗 Compartir en LinkedIn</Link>
          </Section>
          <Section style={shareRow}>
            <Link style={shareLink} href={whatsappUrl}>💬 Compartir por WhatsApp</Link>
          </Section>

          <Text style={footer}>
            Tu resultado quedó vinculado a tu empresa. Si tienes preguntas, responde a este correo.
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
    nombre: 'Ana',
    scoreGeneral: 68,
    nivel: 'Usuario efectivo',
    nivelFrase: 'Integras IA en tu trabajo con criterio',
    dimensiones: [
      { id: 'DEL', nombre: 'Delegación', score: 72 },
      { id: 'DES', nombre: 'Descripción', score: 70 },
      { id: 'DIS', nombre: 'Discernimiento', score: 55 },
      { id: 'DIL', nombre: 'Diligencia', score: 75 },
    ],
    dimensionMasBaja: {
      nombre: 'Discernimiento',
      score: 55,
      insight: 'Desarrolla el hábito de verificar y cuestionar lo que la IA te entrega.',
    },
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
const dimRow = {
  display: 'block',
  padding: '10px 14px',
  backgroundColor: '#F9FAFB',
  borderRadius: '8px',
  margin: '0 0 8px',
}
const dimNombre = { fontSize: '14px', color: '#0B0B0F', fontWeight: 600 as const, margin: 0, display: 'inline-block' }
const dimScore = { fontSize: '14px', color: '#7C3AED', fontWeight: 700 as const, margin: 0, display: 'inline-block', float: 'right' as const }
const insightBox = {
  backgroundColor: '#FEF3C7',
  border: '1px solid #FCD34D',
  borderRadius: '12px',
  padding: '18px',
  margin: '24px 0 8px',
}
const insightLabel = { fontSize: '12px', color: '#92400E', textTransform: 'uppercase' as const, letterSpacing: '0.05em', fontWeight: 700 as const, margin: '0 0 6px' }
const insightTitle = { fontSize: '15px', color: '#0B0B0F', fontWeight: 700 as const, margin: '0 0 6px' }
const insightText = { fontSize: '14px', color: '#4B5563', lineHeight: '1.5', margin: 0 }
const button = {
  backgroundColor: '#A78BFA',
  color: '#0B0B0F',
  fontSize: '15px',
  fontWeight: 600 as const,
  borderRadius: '10px',
  padding: '14px 28px',
  textDecoration: 'none',
  display: 'inline-block',
}
const hr = { borderColor: '#E5E7EB', margin: '32px 0' }
const shareRow = { margin: '8px 0' }
const shareLink = { fontSize: '14px', color: '#7C3AED', fontWeight: 600 as const, textDecoration: 'none' }
const footer = { fontSize: '12px', color: '#9CA3AF', margin: '32px 0 0', lineHeight: '1.5' }
