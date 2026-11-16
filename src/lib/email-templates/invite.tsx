import * as React from 'react'
import { Link, Text } from '@react-email/components'
import { EmailAction, EmailLayout, emailStyles } from './layout'

interface InviteEmailProps { siteName: string; siteUrl: string; confirmationUrl: string }

export const InviteEmail = ({ siteName, siteUrl, confirmationUrl }: InviteEmailProps) => (
  <EmailLayout siteName={siteName} siteUrl={siteUrl} title="Você recebeu um convite" preview="Você foi convidado para criar sua conta na Contiva.">
    <Text style={emailStyles.text}>Você foi convidado para a {siteName}. Aceite o convite abaixo para criar sua conta.</Text>
    <EmailAction href={confirmationUrl}>Aceitar convite</EmailAction>
    <Text style={emailStyles.note}>Se você não esperava este convite, pode ignorar este e-mail.</Text>
  </EmailLayout>
)

export default InviteEmail
