export function authErrorMessage(error: unknown): string {
  const value = error && typeof error === "object" ? error as { code?: string; message?: string } : {};
  const message = (value.message ?? "").toLowerCase();
  const code = value.code ?? "";
  if (message.includes("at least") || message.includes("too short")) {
    const minimum = message.match(/at least (\d+)/)?.[1];
    return minimum ? `A senha precisa ter pelo menos ${minimum} caracteres.` : "A senha é muito curta. Escolha uma senha mais longa.";
  }
  if (code === "weak_password" || /weak|easy to guess|pwned|password should contain/.test(message)) return "Essa senha é muito fraca. Escolha outra, com letras maiúsculas e minúsculas, números e símbolos, evitando senhas comuns.";
  if (code === "invalid_credentials" || message.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar. Confira também a pasta de spam.";
  if (code === "user_already_exists" || /already registered|already been registered/.test(message)) return "Esse e-mail já tem uma conta. Entre ou recupere sua senha.";
  if (code === "same_password" || message.includes("different")) return "A nova senha precisa ser diferente da atual.";
  if (/rate_limit|over_email_send|over_request/.test(code) || /too many|rate limit|after \d+ seconds/.test(message)) return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  if (/email_address_invalid|validation_failed/.test(code) || message.includes("invalid email")) return "Confira se o e-mail foi preenchido corretamente.";
  if (/session_not_found|refresh_token|otp_expired|bad_jwt/.test(code) || /expired|auth session missing/.test(message)) return "Seu acesso ou link expirou. Entre novamente ou solicite um novo link.";
  if (/fetch|network|connection/.test(message)) return "Não foi possível conectar. Confira sua internet e tente novamente.";
  return "Não foi possível concluir agora. Tente novamente em alguns instantes.";
}

export function localizeInvalidInput(event: { target: EventTarget | null }) {
  if (!(event.target instanceof HTMLInputElement)) return;
  const input = event.target;
  input.setCustomValidity("");
  if (input.validity.valueMissing) input.setCustomValidity("Preencha este campo.");
  else if (input.validity.typeMismatch && input.type === "email") input.setCustomValidity("Informe um e-mail válido.");
  else if (input.validity.tooShort) input.setCustomValidity(`Use pelo menos ${input.minLength} caracteres.`);
}