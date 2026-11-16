import * as React from 'react'
import { Link, Text } from '@react-email/components'
import { EmailAction, EmailLayout, emailStyles } from './layout'

interface SignupEmailProps { siteName: string; siteUrl: string; recipient: string; confirmationUrl: string }

export const SignupEmail = ({ siteName, siteUrl, recipient, confirmationUrl }: SignupEmailProps) => (
  <EmailLayout siteName={siteName} siteUrl={siteUrl} title="Confirme seu e-mail" preview="Confirme seu e-mail para acessar sua conta na Contiva.">
    <Text style={emailStyles.text}>Obrigado por criar sua conta na {siteName}! Confirme o endereço <Link href={`mailto:${recipient}`} style={emailStyles.link}>{recipient}</Link> para continuar.</Text>
    <EmailAction href={confirmationUrl}>Confirmar e-mail</EmailAction>
    <Text style={emailStyles.note}>Se você não criou esta conta, pode ignorar este e-mail.</Text>
  </EmailLayout>
)

export default SignupEmail
