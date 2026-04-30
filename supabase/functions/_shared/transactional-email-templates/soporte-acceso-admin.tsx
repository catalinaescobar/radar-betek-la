/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'
import {
  Body,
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

interface SoporteAccesoAdminProps {
  nombre?: string
  email?: string
  dominio?: string
  mensaje?: string
  fecha?: string
}

const SoporteAccesoAdminEmail = ({
  nombre = '—',
  email = '—',
  dominio = '—',
  mensaje = '(sin mensaje)',
  fecha = '—',
}: SoporteAccesoAdminProps) => (
  <Html lang="es" dir="ltr">
    <Head />
    <Preview>Nueva solicitud de acceso de {nombre} ({email})</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={brand}>
          <Text style={brandText}>BeTek <span style={brandAccent}>Radar IA</span></Text>
        </Section>

        <Heading style={h1}>Nueva solicitud de acceso</Heading>
        <Text style={intro}>
          Una persona intentó registrarse y el sistema detectó que su empresa ya tiene una cuenta.
          Solicita ayuda para recuperar el acceso.
        </Text>

        <Section style={card}>
          <Text style={label}>Nombre</Text>
          <Text style={value}>{nombre}</Text>

          <Text style={label}>Correo</Text>
          <Text style={value}>{email}</Text>

          <Text style={label}>Empresa detectada (dominio)</Text>
          <Text style={value}>@{dominio}</Text>

          <Text style={label}>Fecha</Text>
          <Text style={value}>{fecha}</Text>

          <Hr style={hr} />

          <Text style={label}>Mensaje</Text>
          <Text style={mensajeBox}>{mensaje}</Text>
        </Section>

        <Text style={footer}>
          Esta solicitud quedó guardada en la tabla <code>soporte_acceso</code> con estado{' '}
          <strong>pendiente</strong>. Responde directamente a {email} para coordinar el acceso.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: SoporteAccesoAdminEmail,
  subject: 'Nueva solicitud de acceso — BeTek Radar IA',
  displayName: 'Soporte de acceso (admin)',
  previewData: {
    nombre: 'Ana Pérez',
    email: 'ana.perez@empresa.com',
    dominio: 'empresa.com',
    mensaje: 'Soy la fundadora pero un excolaborador creó la cuenta original.',
    fecha: '30 de abril de 2026, 14:35',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: '"DM Sans", Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const brand = { padding: '0 0 16px' }
const brandText = { fontSize: '18px', fontWeight: 800 as const, color: '#0B0B0F', margin: 0 }
const brandAccent = { color: '#6C46EB' }
const h1 = { fontSize: '22px', fontWeight: 800 as const, color: '#0B0B0F', margin: '8px 0 12px' }
const intro = { fontSize: '14px', color: '#4B5563', lineHeight: '1.5', margin: '0 0 20px' }
const card = {
  backgroundColor: '#F9FAFB',
  border: '1px solid #E5E7EB',
  borderRadius: '12px',
  padding: '20px',
  margin: '0 0 20px',
}
const label = {
  fontSize: '11px',
  color: '#6B7280',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
  fontWeight: 700 as const,
  margin: '12px 0 4px',
}
const value = { fontSize: '15px', color: '#0B0B0F', fontWeight: 600 as const, margin: '0 0 4px' }
const mensajeBox = {
  fontSize: '14px',
  color: '#0B0B0F',
  lineHeight: '1.5',
  backgroundColor: '#ffffff',
  border: '1px solid #E5E7EB',
  borderRadius: '8px',
  padding: '12px 14px',
  margin: '4px 0 0',
  whiteSpace: 'pre-wrap' as const,
}
const hr = { borderColor: '#E5E7EB', margin: '16px 0 4px' }
const footer = { fontSize: '12px', color: '#9CA3AF', margin: '24px 0 0', lineHeight: '1.5' }
