import * as React from 'react'
import { Text } from '@react-email/components'
import { EmailLayout, emailStyles } from './layout'

interface ReauthenticationEmailProps { token: string }
export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <EmailLayout title="Confirme sua identidade" preview="Seu código de verificação da Contiva.">
    <Text style={emailStyles.text}>Use o código abaixo para confirmar sua identidade e continuar a ação na sua conta.</Text>
    <Text style={emailStyles.code}>{token}</Text>
    <Text style={emailStyles.note}>Não compartilhe este código com ninguém. Se você não solicitou esta verificação, pode ignorar este e-mail.</Text>
  </EmailLayout>
)
export default ReauthenticationEmail
