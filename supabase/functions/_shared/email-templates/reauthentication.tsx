/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface ReauthenticationEmailProps {
  token: string
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Html lang="es" dir="ltr">
    <Head />
    <Preview>Tu código de verificación de BeTek Radar IA</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={brand}>
          <Text style={brandText}>BeTek <span style={brandAccent}>Radar IA</span></Text>
        </Section>
        <Heading style={h1}>Confirma tu identidad</Heading>
        <Text style={text}>Usa el siguiente código para confirmar que eres tú:</Text>
        <Text style={codeStyle}>{token}</Text>
        <Text style={footer}>
          Este código expira pronto. Si no lo solicitaste, puedes ignorar este mensaje sin problema.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const container = { padding: '32px 28px', maxWidth: '560px' }
const brand = { paddingBottom: '24px', borderBottom: '1px solid #E5E7EB', marginBottom: '28px' }
const brandText = { fontSize: '18px', fontWeight: 700 as const, color: '#0B0B0F', margin: 0, letterSpacing: '-0.01em' }
const brandAccent = { color: '#A78BFA', fontWeight: 700 as const }
const h1 = { fontSize: '24px', fontWeight: 700 as const, color: '#0B0B0F', margin: '0 0 16px', letterSpacing: '-0.01em' }
const text = { fontSize: '15px', color: '#4B5563', lineHeight: '1.6', margin: '0 0 20px' }
const codeStyle = {
  fontFamily: "'JetBrains Mono', Courier, monospace",
  fontSize: '28px',
  fontWeight: 700 as const,
  color: '#0B0B0F',
  letterSpacing: '0.15em',
  margin: '0 0 32px',
  padding: '16px 20px',
  backgroundColor: '#F3F4F6',
  borderRadius: '10px',
  display: 'inline-block',
}
const footer = { fontSize: '13px', color: '#9CA3AF', margin: '32px 0 0', lineHeight: '1.5' }
