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

interface DimScore {
  id: string
  nombre: string
  icon: string
  score: number
}

interface DebilDim {
  nombre: string
  score: number
  mensaje: string
}

interface DiagnosticoOrgResultadosProps {
  empresa?: string
  emoji?: string
  nivel?: string
  scoreGeneral?: number
  nivelMensaje?: string
  dimensiones?: DimScore[]
  debiles?: DebilDim[]
  cursosUrl?: string
  whatsappUrl?: string
  evaluacionUrl?: string
}

const SITE_URL = 'https://radar.betek.la'

const DiagnosticoOrgResultadosEmail = ({
  empresa = 'tu organización',
  emoji = '🔵',
  nivel = 'IA Adoptando',
  scoreGeneral = 0,
  nivelMensaje = '',
  dimensiones = [],
  debiles = [],
  cursosUrl = `${SITE_URL}/cursos`,
  whatsappUrl = 'https://wa.me/573003038108',
  evaluacionUrl = `${SITE_URL}/planes`,
}: DiagnosticoOrgResultadosProps) => {
  return (
    <Html lang="es" dir="ltr">
      <Head />
      <Preview>{`Tu diagnóstico IA está listo — ${nivel}: ${scoreGeneral}%`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={brand}>
            <Text style={brandText}>BeTek <span style={brandAccent}>Radar IA</span></Text>
          </Section>

          <Heading style={h1}>Hola {empresa},</Heading>
          <Text style={text}>
            Aquí están los resultados de tu diagnóstico organizacional de IA.
          </Text>

          {/* Sección 1 — Resultado global */}
          <Section style={scoreCard}>
            <Text style={scoreLabel}>Resultado global</Text>
            <Text style={scoreNumber}>
              <span style={{ marginRight: '8px' }}>{emoji}</span>
              {scoreGeneral}<span style={scoreSuffix}>%</span>
            </Text>
            <Text style={nivelText}>Nivel: <strong style={nivelStrong}>{nivel}</strong></Text>
            {nivelMensaje ? <Text style={nivelFraseText}>{nivelMensaje}</Text> : null}
          </Section>

          {/* Sección 2 — Dimensiones */}
          <Heading as="h2" style={h2}>Tus 6 dimensiones</Heading>
          {dimensiones.map((dim) => (
            <Section key={dim.id} style={dimRow}>
              <Text style={dimNombre}>
                <span style={{ marginRight: '6px' }}>{dim.icon}</span>{dim.nombre}
              </Text>
              <Text style={dimScore}>{dim.score}%</Text>
            </Section>
          ))}

          {/* Sección 3 — Más débiles */}
          {debiles.length > 0 ? (
            <>
              <Heading as="h2" style={h2}>Tus 3 dimensiones más débiles</Heading>
              {debiles.map((d, idx) => (
                <Section key={idx} style={insightBox}>
                  <Text style={insightTitle}>{d.nombre} ({d.score}%)</Text>
                  <Text style={insightText}>{d.mensaje}</Text>
                </Section>
              ))}
            </>
          ) : null}

          <Hr style={hr} />

          {/* Sección 4 — CTA */}
          <Heading as="h2" style={h2}>¿Qué sigue para {empresa}?</Heading>
          <Text style={text}>
            Con estos resultados puedes tomar decisiones concretas. Aquí hay tres formas en las que BeTek puede acompañarte:
          </Text>

          {/* Opción 1 */}
          <Section style={ctaCard}>
            <Text style={ctaNumber}>① Formación para tu equipo</Text>
            <Text style={ctaDesc}>
              Accede a nuestros cursos de fluencia IA diseñados para cada nivel y rol.
            </Text>
            <Button style={buttonPrimary} href={cursosUrl}>Ver cursos</Button>
          </Section>

          {/* Opción 2 */}
          <Section style={ctaCard}>
            <Text style={ctaNumber}>② Habla con un consultor</Text>
            <Text style={ctaDesc}>
              Revisamos tus resultados juntos y te ayudamos a priorizar.
            </Text>
            <Button style={buttonSecondary} href={whatsappUrl}>Agendar conversación</Button>
          </Section>

          {/* Opción 3 */}
          <Section style={ctaCard}>
            <Text style={ctaNumber}>③ Evaluación Estratégica</Text>
            <Text style={ctaDesc}>
              Una experiencia completa para evaluar el impacto del Radar IA en tu organización, sin compromiso recurrente. Incluye diagnóstico organizacional, hasta 30 diagnósticos individuales, reporte ejecutivo PDF y sesión de resultados con consultor BeTek. Pago único: $1.500.000.
            </Text>
            <Button style={buttonSecondary} href={evaluacionUrl}>Conocer la Evaluación Estratégica</Button>
          </Section>

          <Hr style={hr} />

          <Text style={footer}>
            El equipo BeTek<br />
            <a href={SITE_URL} style={footerLink}>radar.betek.la</a>
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: DiagnosticoOrgResultadosEmail,
  subject: (data: Record<string, any>) =>
    `Tu diagnóstico IA está listo — ${data?.nivel ?? ''}: ${data?.scoreGeneral ?? 0}%`.trim(),
  displayName: 'Resultados diagnóstico organizacional',
  previewData: {
    empresa: 'Acme Corp',
    emoji: '🔵',
    nivel: 'IA Adoptando',
    scoreGeneral: 63,
    nivelMensaje: 'Tienen bases sólidas pero las brechas de talento frenan el potencial real',
    dimensiones: [
      { id: 'L', nombre: 'Liderazgo para la Era de la IA', icon: '🎯', score: 70 },
      { id: 'C', nombre: 'Cultura de Adopción de IA', icon: '🧬', score: 65 },
      { id: 'D', nombre: 'Alfabetismo en Datos', icon: '📊', score: 50 },
      { id: 'I', nombre: 'IA en Operación', icon: '🤖', score: 60 },
      { id: 'T', nombre: 'Talento Preparado para la IA', icon: '👥', score: 45 },
      { id: 'F', nombre: 'Aprendizaje Continuo en IA', icon: '🎓', score: 88 },
    ],
    debiles: [
      { nombre: 'Talento Preparado para la IA', score: 45, mensaje: 'En desarrollo — hay avances pero aún hay camino por recorrer' },
      { nombre: 'Alfabetismo en Datos', score: 50, mensaje: 'En desarrollo — hay avances pero aún hay camino por recorrer' },
      { nombre: 'IA en Operación', score: 60, mensaje: 'En desarrollo — hay avances pero aún hay camino por recorrer' },
    ],
    cursosUrl: 'https://radar.betek.la/cursos',
    whatsappUrl: 'https://wa.me/573003038108',
    evaluacionUrl: 'https://radar.betek.la/planes',
  },
} satisfies TemplateEntry

export default DiagnosticoOrgResultadosEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const container = { padding: '32px 28px', maxWidth: '600px' }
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
const scoreNumber = { fontSize: '44px', fontWeight: 800 as const, color: '#0B0B0F', margin: '0 0 8px', lineHeight: '1' }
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
  borderRadius: '10px',
  padding: '14px 16px',
  margin: '0 0 10px',
}
const insightTitle = { fontSize: '14px', color: '#0B0B0F', fontWeight: 700 as const, margin: '0 0 4px' }
const insightText = { fontSize: '13px', color: '#4B5563', lineHeight: '1.5', margin: 0 }
const ctaCard = {
  backgroundColor: '#F9FAFB',
  border: '1px solid #E5E7EB',
  borderRadius: '12px',
  padding: '18px',
  margin: '0 0 14px',
}
const ctaNumber = { fontSize: '15px', fontWeight: 700 as const, color: '#0B0B0F', margin: '0 0 6px' }
const ctaDesc = { fontSize: '14px', color: '#4B5563', lineHeight: '1.5', margin: '0 0 12px' }
const buttonPrimary = {
  backgroundColor: '#7C3AED',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 600 as const,
  borderRadius: '8px',
  padding: '10px 20px',
  textDecoration: 'none',
  display: 'inline-block',
}
const buttonSecondary = {
  backgroundColor: '#0B0B0F',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 600 as const,
  borderRadius: '8px',
  padding: '10px 20px',
  textDecoration: 'none',
  display: 'inline-block',
}
const hr = { borderColor: '#E5E7EB', margin: '32px 0' }
const footer = { fontSize: '13px', color: '#6B7280', margin: '20px 0 0', lineHeight: '1.6' }
const footerLink = { color: '#7C3AED', textDecoration: 'none', fontWeight: 600 as const }
