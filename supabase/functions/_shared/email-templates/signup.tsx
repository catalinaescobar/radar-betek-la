/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({
  siteName,
  siteUrl,
  recipient,
  confirmationUrl,
}: SignupEmailProps) => (
  <Html lang="es" dir="ltr">
    <Head />
    <Preview>Confirma tu correo para activar tu cuenta en BeTek Radar IA</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={brand}>
          <Text style={brandText}>BeTek <span style={brandAccent}>Radar IA</span></Text>
        </Section>
        <Heading style={h1}>Confirma tu correo</Heading>
        <Text style={text}>
          Gracias por registrarte en{' '}
          <Link href={siteUrl} style={link}>
            <strong>BeTek Radar IA</strong>
          </Link>
          . Solo falta un paso: confirmar tu dirección de correo (
          <Link href={`mailto:${recipient}`} style={link}>{recipient}</Link>
          ).
        </Text>
        <Section style={{ textAlign: 'center', margin: '32px 0' }}>
          <Button style={button} href={confirmationUrl}>
            Confirmar mi correo
          </Button>
        </Section>
        <Text style={footer}>
          Si no creaste esta cuenta, puedes ignorar este mensaje sin problema.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default SignupEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const container = { padding: '32px 28px', maxWidth: '560px' }
const brand = { paddingBottom: '24px', borderBottom: '1px solid #E5E7EB', marginBottom: '28px' }
const brandText = { fontSize: '18px', fontWeight: 700 as const, color: '#0B0B0F', margin: 0, letterSpacing: '-0.01em' }
const brandAccent = { color: '#A78BFA', fontWeight: 700 as const }
const h1 = { fontSize: '24px', fontWeight: 700 as const, color: '#0B0B0F', margin: '0 0 16px', letterSpacing: '-0.01em' }
const text = { fontSize: '15px', color: '#4B5563', lineHeight: '1.6', margin: '0 0 20px' }
const link = { color: '#A78BFA', textDecoration: 'underline' }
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
const footer = { fontSize: '13px', color: '#9CA3AF', margin: '32px 0 0', lineHeight: '1.5' }
