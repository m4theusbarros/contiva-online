import * as React from 'react'
import { Link, Text } from '@react-email/components'
import { EmailAction, EmailLayout, emailStyles } from './layout'

interface MagicLinkEmailProps { siteName: string; confirmationUrl: string }

export const MagicLinkEmail = ({ siteName, confirmationUrl }: MagicLinkEmailProps) => (
  <EmailLayout siteName={siteName} title="Seu link de acesso" preview="Seu link para entrar com segurança na Contiva.">
    <Text style={emailStyles.text}>Aqui está o link que você solicitou para entrar na {siteName}. Use o botão abaixo para acessar sua conta.</Text>
    <EmailAction href={confirmationUrl}>Entrar na Contiva</EmailAction>
    <Text style={emailStyles.note}>Não compartilhe este link. Se você não solicitou o acesso, ignore este e-mail.</Text>
  </EmailLayout>
)

export default MagicLinkEmail
