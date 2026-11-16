import * as React from 'react'
import { Link, Text } from '@react-email/components'
import { EmailAction, EmailLayout, emailStyles } from './layout'

interface RecoveryEmailProps { siteName: string; confirmationUrl: string }

export const RecoveryEmail = ({ siteName, confirmationUrl }: RecoveryEmailProps) => (
  <EmailLayout siteName={siteName} title="Redefina sua senha" preview="Escolha uma nova senha para sua conta na Contiva.">
    <Text style={emailStyles.text}>Recebemos um pedido para redefinir sua senha na {siteName}. Escolha uma nova senha pelo botão abaixo.</Text>
    <EmailAction href={confirmationUrl}>Criar nova senha</EmailAction>
    <Text style={emailStyles.note}>Se você não fez este pedido, ignore este e-mail. Sua senha não será alterada.</Text>
  </EmailLayout>
)

export default RecoveryEmail
