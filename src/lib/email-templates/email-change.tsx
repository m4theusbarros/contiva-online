import * as React from 'react'
import { Link, Text } from '@react-email/components'
import { EmailAction, EmailLayout, emailStyles } from './layout'

interface EmailChangeEmailProps { siteName: string; oldEmail: string; email: string; newEmail: string; confirmationUrl: string }

export const EmailChangeEmail = ({ siteName, oldEmail, newEmail, confirmationUrl }: EmailChangeEmailProps) => (
  <EmailLayout siteName={siteName} title="Confirme seu novo e-mail" preview="Confirme a alteração do endereço de e-mail da sua conta.">
    <Text style={emailStyles.text}>Você solicitou a troca do e-mail da sua conta na {siteName}{oldEmail ? <> de <Link href={`mailto:${oldEmail}`} style={emailStyles.link}>{oldEmail}</Link></> : null}{newEmail ? <> para <Link href={`mailto:${newEmail}`} style={emailStyles.link}>{newEmail}</Link></> : null}.</Text><Text style={emailStyles.text}>Confirme essa alteração pelo botão abaixo.</Text>
    <EmailAction href={confirmationUrl}>Confirmar alteração</EmailAction>
    <Text style={emailStyles.note}>Se você não solicitou esta mudança, não confirme e entre em contato com nosso suporte.</Text>
  </EmailLayout>
)

export default EmailChangeEmail
