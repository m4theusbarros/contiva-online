# Contiva roadmap
## Novo pedido: concluir as melhorias dos módulos e da plataforma
- [ ] Criar acesso de teste para o solicitante: aguarda e-mail; não usar senha fraca nem conceder administração global por nome de login.
- [ ] Minha conta: perfil, senha, plano, portal de assinatura e exportação dos dados acessíveis.
- [ ] Restaurante: impressão para cozinha, divisão da conta e relatório de itens mais vendidos.
- [ ] Hospedagem: pré-check-in por link seguro, manutenção por período e relatório mensal exportável.
- [ ] Finanças: primeiros passos, relatório imprimível em PDF e lembretes de vencimento; verificar suporte a envio futuro individual sem criar tarefas de envio proibidas.
- [ ] Empresas: convites de funcionários com validade/revogação, gestão de papéis e módulo Gestão empresarial.
- [ ] Plataforma: ícone na tela inicial sem modo offline e preferência de modo escuro.
- [ ] Testar os fluxos autenticados com registros exclusivamente de teste, preservando os registros atuais e removendo somente os registros criados pelo teste.
- [ ] Pagamentos reais: verificar configuração; ativação depende da verificação do vendedor no Paddle, sem publicar ou cobrar de verdade nesta etapa.

- [x] Restaurante: cardápio, mesas e pedidos implementados com isolamento e permissões; 13 testes locais passaram e SQL de permissões passou em PostgreSQL descartável; telas verificadas com dados simulados, sem IA/publicação ou alterações em registros existentes.
- [ ] Restaurante: validação ponta a ponta com login real bloqueada pela ausência de sessão do solicitante; abrir o Restaurante com a conta conectada para conferir persistência real. Novas tabelas permanecem vazias.
- [x] Apresentar Restaurante, Hospedagem e Finanças (Individual ou Casal) na página inicial; escolhas verificadas no celular e computador, preservando destino no login, sem publicar ou alterar dados. Restaurante sinalizado como em preparação.
- [x] Tornar entrada da Hospedagem explícita, retirar fotos e permitir cadastro de quantidade de quartos e edição; 9 testes passaram e telas verificadas com dados simulados sem gravar dados atuais.
- [ ] Confirmar o problema de acesso com a conta do usuário: sessão indisponível para teste autenticado real; acesso sem login redireciona corretamente para entrar.
- [x] Brand design system (Contiva greens) + favicon/logo
- [x] Landing page with plans (Individual/Casal, mensal/anual, 7 dias grátis)
- [x] Cadastro/login (email+senha, Google, Lovable) + reset password
- [x] App de finanças na nuvem (dados por usuário + casa compartilhada)
- [x] Convite do parceiro por link
- [x] Assistente IA via Lovable AI
- [x] Teste grátis 7 dias (contador)
- [x] Cobrança automática (teste). Falta para cobrar de verdade: páginas de Termos, Reembolso e Privacidade + verificação de identidade

## Auditoria e preparação para produção
- [x] Análise inicial de arquitetura, permissões efetivas, pagamentos, IA e sincronização; 6 testes existentes passaram.
- [x] Aprovar o plano de correções por etapas.
- [ ] Confirmar backup e obter ambiente de testes isolado antes de qualquer alteração no banco (prévia e site compartilham o banco).
- [x] Criar rascunho “Contiva — segurança e expansão”; ferramenta confirmou banco próprio de testes, sem dados de produção.
- [ ] Confirmar data UTC do backup com o usuário; iniciar correções no chat do rascunho, não no projeto principal.
- [ ] Correções da fase 1 iniciadas automaticamente no rascunho “Contiva — correções em execução”; aguardar resultados, sem aceitar/publicar e sem alterações em produção.
- [x] Fase 1 neste rascunho isolado: reavaliar privilégios efetivos; confirmar permissões excessivas em 4 tabelas e 5 campos sensíveis, somente leitura.
- [x] Salvamento condicional por revisão do JSON e fila por documento; conflitos preservam alterações locais, com aviso e exportação.
- [x] Validar catálogo/estado/período de todos os eventos de assinatura; criação repetida não sobrescreve estado existente; manter HMAC.
- [x] Executar 37 testes; verificar `/app` autenticado com conta fictícia, salvamento/releitura/conflito/exportação, webhook sem assinatura 400 e compilação automática sem erros.
- [ ] Migrações de privilégios, campos sensíveis, convites e ledger de pagamentos bloqueadas: backup/ponto de restauração não confirmado, mesmo com isolamento disponível.
- [ ] Convites: concorrência/validade/revogação aguardam banco; proteção de tentativas exige confirmação da alternativa sem mecanismo padrão.
- [ ] Corrigir privilégios, isolamento, convites e proteção do teste grátis; testar com contas isoladas.
- [ ] Corrigir autorização premium, associação de pagamentos e processamento idempotente de eventos.
- [ ] Aprovar limites comerciais de IA e implementar controle persistente de consumo.
- [ ] Corrigir conflitos de sincronização, integridade e importações; adicionar exportação CSV.
- [ ] Melhorar primeiros passos, dispositivos móveis, privacidade e monitoramento sem reconstruir o app.
- [ ] Avaliar painel administrativo e evolução relacional, sem implementá-los antes das decisões necessárias.
- [ ] Executar cenários de segurança e emitir relatório com evidências e bloqueios; não publicar.
- [x] Corrigir categorias no manipulador final, validar CSV/OFX, bloquear reimportação exata e adicionar exportação CSV; testes locais sem gravação no banco passaram.
- [x] Validar ações financeiras da IA e assinatura da associação de checkout em testes automatizados; integração autenticada ainda bloqueada.
- [x] Corrigir reconhecimento de salvamento após sucesso, erro de acesso fechado e mensagens gerais em português.
- [ ] Validar compra de ponta a ponta, limites de IA e conflitos simultâneos em ambiente isolado.
- [ ] Concluir primeiros passos e procedimentos LGPD: dependem do ambiente isolado e das decisões de retenção, suporte e administrador.
- [ ] Proteção de arquivos de ambiente no versionamento: bloqueada; a plataforma recusou a edição do arquivo gerenciado.

## Expansão após as correções de segurança
- [x] Analisar o documento recebido: Contiva Finanças, Hospedagem, Restaurante e Gestão, com empresas isoladas e autenticação central.
- [x] Receber o documento completo de expansão (1084 linhas), incluindo restaurante, gestão, regras e seis fases.
- [x] Apresentar diagnóstico e plano de expansão; plano aprovado para iniciar pela segurança, preservando backup e isolamento como pré-requisitos.
- [ ] Implementar módulos operacionais relacionais e isolamento por empresa somente após aprovação do plano completo e validação do ambiente de testes.
- [x] Testar permissões de acesso após correções (sem publicar)
- [x] Bloquear dados de assinatura vencida no banco
- [x] Registro de eventos de pagamento (repetidos/fora de ordem)
- [ ] Teste clicando nas telas do app logado
- [x] Expansão fase 1: empresas, papéis, auditoria
- [ ] Expansão fase 2+: hospedagem, restaurante, gestão

- [x] Hospedagem completa (sem IA) e IA removida do site
- [x] Restaurante: cardápio, mesas e pedidos (sem IA).
