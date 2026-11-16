import * as React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Img, Link, Preview, Section, Text } from '@react-email/components'
import logo from '@/assets/contiva-logo.png.asset.json'

// Email clients require inline styles; shared palette mirrors the Contiva brand.
const colors = { paper: '#ffffff', forest: '#034a37', ink: '#242a28', muted: '#646d68', line: '#e5e9e7', soft: '#f5f7f6' }
export const emailStyles = {
  text: { color: colors.ink, fontSize: '16px', lineHeight: '26px', margin: '0 0 20px', overflowWrap: 'anywhere' as const },
  link: { color: colors.forest, textDecoration: 'underline', overflowWrap: 'anywhere' as const },
  note: { color: colors.muted, fontSize: '13px', lineHeight: '21px', margin: '24px 0 0' },
  code: { backgroundColor: colors.soft, border: `1px solid ${colors.line}`, borderRadius: '8px', color: colors.forest, fontFamily: 'Courier New, monospace', fontSize: '32px', fontWeight: 'bold' as const, textAlign: 'center' as const, padding: '22px 12px', margin: '24px 0' },
}

export function EmailLayout({ preview, title, children, siteName = 'Contiva', siteUrl = 'https://contiva.online' }: { preview: string; title: string; children: React.ReactNode; siteName?: string; siteUrl?: string }) {
  return <Html lang="pt-BR" dir="ltr"><Head/><Preview>{preview}</Preview>
    <Body style={{ backgroundColor: colors.paper, fontFamily: 'Arial, Helvetica, sans-serif', margin: '0', padding: '24px 0' }}>
      <Container style={{ maxWidth: '560px', width: '100%', margin: '0 auto' }}>
        <Section style={{ padding: '20px 24px 28px', borderBottom: `3px solid ${colors.forest}` }}>
          <Link href={siteUrl}><Img src={new URL(logo.url, 'https://contiva.online').href} width="160" alt={siteName} style={{ display: 'block', width: '160px', height: 'auto' }}/></Link>
        </Section>
        <Section style={{ padding: '32px 24px' }}>
          <Text style={{ color: colors.muted, fontSize: '11px', fontWeight: 'bold', margin: '0 0 16px' }}>SUA CONTA CONTIVA</Text>
          <Heading style={{ color: colors.forest, fontSize: '28px', fontWeight: 'bold', lineHeight: '36px', margin: '0 0 24px' }}>{title}</Heading>
          {children}
        </Section>
        <Section style={{ padding: '0 24px 24px' }}><Hr style={{ borderColor: colors.line, margin: '0 0 24px' }}/>
          <Text style={{ ...emailStyles.note, margin: '0 0 8px' }}>Precisa de ajuda? <Link style={emailStyles.link} href="mailto:contato@contiva.online">contato@contiva.online</Link></Text>
          <Text style={{ ...emailStyles.note, margin: '0' }}><Link href={siteUrl} style={emailStyles.link}>{siteName}</Link> · Finanças, Hospedagem e Restaurante</Text>
        </Section>
      </Container>
    </Body></Html>
}

export function EmailAction({ href, children }: { href: string; children: React.ReactNode }) {
  return <Section style={{ margin: '28px 0 0' }}>
    <Button href={href} style={{ backgroundColor: colors.forest, color: colors.paper, borderRadius: '6px', padding: '15px 24px', fontSize: '15px', fontWeight: 'bold', textAlign: 'center', textDecoration: 'none', boxSizing: 'border-box' }}>{children}</Button>
    <Text style={{ ...emailStyles.note, fontSize: '12px', margin: '20px 0 0' }}>Se o botão não abrir, <Link href={href} style={emailStyles.link}>acesse este mesmo link</Link>.</Text>
  </Section>
}