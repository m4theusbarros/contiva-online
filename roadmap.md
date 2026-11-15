# Contiva roadmap
- [ ] Detalhar os serviços realmente disponíveis em todos os planos, sem prometer integrações ou cobranças ainda não ativadas.
- [ ] Reduzir preços empresariais, explicitar ausência de limites de equipe/quartos e recuperar acesso do solicitante sem substituir conta existente.
- [x] Mensais empresariais elevados e exibição verificada: Restaurante R$99,90/mês ou R$799/ano; Hospedagem R$129,90/mês ou R$999/ano. Cobranças não ativadas.
- [x] Páginas públicas de planos Restaurante e Hospedagem, ligadas ao início, menu, rodapé e página de planos; celular/computador e destino após login verificados, sem checkout empresarial fictício.

## Melhorias concluídas nesta etapa
- [x] Minha conta: nome, troca de senha, situação de acesso, portal Paddle, exportação paginada dos dados permitidos e saída segura.
- [x] Equipe: convite único de 7 dias, cancelamento, aceitação após login e gestão de papéis com proteção do último dono.
- [x] Restaurante: impressão para cozinha, divisão em centavos e relatório/exportação dos itens vendidos em pedidos fechados.
- [x] Hospedagem: pré-check-in por link restrito, dados enviados separados do cadastro, cancelamento do link, bloqueio por período e relatório mensal CSV/imprimível.
- [x] Finanças: primeiros passos sem exemplos gravados, impressão/PDF e download de lembretes para calendário com alerta de um dia.
- [x] Gestão empresarial: clientes, fornecedores, contas a pagar/receber, liquidação controlada, caixa por período e exportação.
- [x] Tema compartilhado e suporte PWA mínimo: manifesto e ícones, sem cache offline.
- [x] 53 testes automatizados passaram; regras de convites, papéis, caixa, reservas, pedidos e isolamento passaram em PostgreSQL descartável com reversão integral dos registros.
- [x] Navegação pública, proteção de páginas, temas, PDF, download de calendário e ausência de transbordamento verificados no celular/tablet/computador; sem erros de execução nas verificações públicas.
- [x] Novas tabelas continuam vazias no projeto; IA segue desligada; nada publicado nem cobrança real ativada.

## Pendências externas
- [ ] Criar conta de teste solicitada: e-mail não informado (pergunta pulada); login atual é por e-mail. Não criar credencial admin/admin nem conceder poderes globais pelo nome.
- [ ] Testar novas telas com login real: solicitante sem conta correspondente e geração da sessão recusada; testes locais de permissões não substituem essa validação.
- [ ] Pagamentos reais/portal com assinatura real: aguardam configuração/verificação do vendedor no Paddle e uma assinatura de teste disponível; a prévia permanece em teste.
- [ ] Lembretes automáticos por e-mail: sem caminho documentado permitido de envio futuro individual; serviço proíbe criar tarefas de envio em lote/recorrentes. Status do remetente de app inconclusivo (ferramenta informa sem domínio para app, mas auth configurado). Calendário entregue como alternativa, não como e-mail.

## Base preservada
- [x] Finanças original com cache por usuário, sincronização por revisão, casas por convite e categorização/exportação.
- [x] Controle de acesso financeiro e histórico idempotente de pagamentos.
- [x] Empresas isoladas com papéis e auditoria; Hospedagem e Restaurante operacionais sem IA.
- [x] Três escolhas públicas: Restaurante, Hospedagem e Finanças Individual/Casal.
