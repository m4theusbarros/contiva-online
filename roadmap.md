# Contiva roadmap
- [x] Cadastrar quatro produtos e oito preços aprovados em teste (Individual 19,90/199; Casal 29,90/299; Restaurante 59,90/599; Hospedagem 79,90/799), quantidade fixa 1; catálogo relido sem duplicações. Compra Individual anual abriu com sessão temporária, sem concluir transação nem publicar; cadastro empresarial não equivale a checkout empresarial integrado.
- [x] Editar nome e apagar empresas em Restaurante/Hospedagem: ícones acessíveis, confirmação e arquivamento preservando histórico; criação, conta de R$123,45, renomeação após recarga, cancelamento da remoção e arquivamento verificados nos dois serviços. SQL isolado aprovou donos/gerentes, bloqueios de gerente/viewer/terceiros e acesso após arquivamento; 94 testes passaram, build OK.
- [x] Retirar Gestão Empresarial separada: seleção apenas Restaurante/Hospedagem, URL antiga mostra escolha sem consultar dados; CompanyLedger integrado em ambos com contas, clientes/fornecedores e caixa manual; RLS restritiva por acesso e organização ativa. Registros legados preservados e não reclassificados.
- [x] Remover botão e mensagem de conta Lovable; configurar Google/Apple e desativar provedor Lovable, mantendo e-mail e aceites explícitos. Botões e aceite conferidos no navegador; sessão final Google/Apple não comprovada (localhost não reproduz intermediário externo, prévia externa protegida). Não publicar.
- [x] Explicar gestão empresarial existente: clientes/fornecedores, contas a pagar/receber, confirmação manual e caixa/relatórios; área separada de empresas tipo business, não uma quarta oferta aprovada nem integração automática com Restaurante/Hospedagem.
- [x] Ajustar PlanChoices para consultar acesso real: permanente/assinatura financeira ativa exibem Acessar Finanças em vez de nova assinatura; Casal inclui Individual. Conta solicitada testada desde Ver planos nos dois temas em 390/638/1280px, alternando planos e abrindo Finanças; 22 testes passaram, build OK; sem publicar.
- [x] Investigar correspondência oficial implantação/revisão 4c21c5c sem republicar: configurações e CLI expõem apenas latest_commit_sha/preview_build_sha, não published_commit_sha; rotas autorizadas não oferecem registros de implantação. Publicação registrada em 19:12:25Z e cabeçalho x-deployment-id não permitem provar revisão. Necessário obter registro oficial de implantação com commit SHA e verificar que inclui 4c21c5c; não inferir pelo horário/HTTP 200.
- [x] Consultar documentação oficial e plano: commit_sha do evento de publicação disponível em Audit logs Enterprise; workspace atual Lite sem esse recurso. Documentação não mapeia x-deployment-id para SHA. Bloqueio permanece: equipe da plataforma precisa consultar registro da implantação e informar commit SHA/estado; não republicar para contornar.
- [x] Preparar publicação autorizada das correções de segurança em 2026-11-16 19:11 UTC: nova checagem básica sem achados e scan de 62 dependências sem vulnerabilidades conhecidas; solicitar implantação da revisão corrigida, sem prometer conclusão ou segurança absoluta.
- [x] Retomar análise aprofundada: concluída em 2026-11-16 19:08 UTC sem achados nos três analisadores de código/MCP; snapshot marcado desatualizado frente às edições posteriores ao início. Checagens básicas e 62 dependências atuais sem alertas. Nenhum problema novo para corrigir; distinguir prévia corrigida de versão pública com dependências anteriores, sem publicar nem garantir ausência absoluta de riscos.
- [x] Corrigir alertas altos/moderados nas dependências com overrides Bun: source-map-js 1.2.2, js-yaml 4.3.2, zod 4.6.7, seroval 1.6.11; nenhuma cópia vulnerável no lockfile, scan de 62 dependências sem vulnerabilidades conhecidas, 88 testes passaram e build OK. Conta autenticada nos dois temas/celular/computador e Finanças verificadas sem erros; webhook sem assinatura 401. Sem publicar ou alterar dados.
- [x] Publicar versão corrigida com os seis modelos preservados: página pública HTTP 200, webhook sem assinatura HTTP 401 (não mais 404); recuperação real HTTP 200 e evento sent em 2026-11-16T19:01:46Z para o solicitante. Entrega e SPF/DKIM/DMARC não comprovados sem cabeçalhos recebidos.
- [x] Responder à preocupação de segurança: checagem básica sem achados; dependências com alertas altos/moderados, sem evidência de invasão. Iniciada análise aprofundada; não afirmar proteção absoluta nem modificar dependências nesta revisão.
- [x] Investigar 404 do endereço de e-mails: domínio público retorna “No published build”, URL publicada ausente; handler local responde 401 por falta de assinatura/timestamp, prévia externa exige autorização. Não há correção adicional de código indicada; domínio técnico já corrigido. Preservar /lovable/email/auth/webhook e proteção do SDK; disponibilização pública depende de autorização para publicar. Cabeçalhos originais devem vir da mensagem recebida (Gmail Mostrar original / Outlook detalhes da mensagem), sem compartilhar link ou código de acesso.
- [x] Corrigir domínio técnico de envio dos seis e-mails de acesso para notify.contiva.online; remetente visível noreply@contiva.online, modelos e português preservados. Prévias autorizadas dos seis modelos conferidas no celular/computador, claro/escuro, sem publicar.
- [x] Verificar validação de notify.contiva.online: ativo e configuração de acesso concluída; SPF/MX/DMARC e servidores DNS corretos. DKIM não exposto pelas ferramentas disponíveis; nenhum registro faltante reportado. Não alterar DNS nem publicar; envio real não comprovado.
- [x] Personalizar os seis e-mails de acesso com logomarca original, cores, rodapé e português; todos abertos pela prévia autorizada no celular/computador e temas claro/escuro, sem cortes e com logo carregada. Sem publicar. Remetente configurado como noreply@contiva.online; os botões de amostra chegam ao domínio ainda sem versão publicada, não comprovam confirmação real.
- [x] Conferir salários isolados nos meses anterior/seguinte após sair e entrar no Individual e Casal, com dois usuários temporários e convite real; corrigida perda da última edição ao sair imediatamente. Quinze testes passaram; dados de clientes preservados, sem publicar.
- [x] Liberar permanentemente os três serviços para a conta solicitada; três acessos permanentes conferidos na conta e em Finanças, sem alterar permissões de outras contas.
- [x] Traduzir mensagens de senha e autenticação para português brasileiro; senha fraca e validação local verificadas no celular.
- [x] Separar início e duração dos testes grátis por serviço; sete dias, não reinício, expiração e isolamento testados em base descartável; início explícito de Finanças verificado com conta temporária. Cadastro real de verificação foi recusado pelo domínio reservado, sem criar contas adicionais.
- [x] Permitir salários diferentes por mês no Individual e Casal; testes automatizados e leitura após recarregar confirmaram os dois salários preservados em outubro e novembro, usando apenas conta temporária.
- [x] Registrar aceite individual de novos cadastros nos três serviços, com versão e data do servidor, sem retroatividade; seis testes e cadastros reais verificados, leitura individual e alterações bloqueadas.
- [x] Invalidar somente o convite antigo ativo de Casal e preservar demais dados; uma linha alterada e expiração confirmada.
- [x] Entregar perguntas e documentos priorizados para advogado e contador.
- [x] Organizar pendências legais em lista priorizada de informações e validações profissionais antes de vender, preservando a decisão de não publicar endereço residencial; sem alterações públicas.
- [x] Início reformulado com superfície clara neutra, três soluções equivalentes, navegação institucional, e-mail/Instagram oficiais e tema claro padrão.
- [x] Termos, Privacidade e Reembolso revisados com fontes oficiais e links antes do cadastro/contratação; diagnóstico entregue sem alterar dados, preços, segurança ou integrações.
- [x] Auditar assinatura única: matriz dos quatro produtos sob RLS autenticada em banco descartável, URLs incompatíveis com sessão real e expiração simulada no navegador; totais de reservas e escritas financeiras reforçados, sem editar registros atuais nem publicar.
- [x] Melhorar os três painéis: vendas, ticket médio, canais e curva ABC no Restaurante; resumo e prioridades em Finanças; chegadas e disponibilidade em Hospedagem. Proposta comercial ajustada à oferta somente de sistema; estoque, CMV, DRE e integrações não são anunciados como disponíveis.
- [x] Separar assinaturas e permissões de Finanças, Restaurante e Hospedagem; regressões em banco descartável aprovadas e situação por serviço verificada com login real.
- [x] Apresentação própria para cada serviço, incluindo Finanças sem redirecionar ao login; computador e celular verificados.
- [x] Login com escolha entre Finanças, Restaurante e Hospedagem e destinos verificados na conta de teste.
- [x] Painéis de Hospedagem e Restaurante com prioridades do dia e acessos rápidos; navegação entre apresentação, planos, conta e operação verificada.
- [x] Entrar destacado no celular/computador, com formulário existente verificado; oferta de 7 dias grátis em todos os planos e páginas empresariais. 19 testes passaram. Cobrança e expiração empresarial ainda não ativadas.
- [x] Planos reorganizado em três escolhas com serviços, mensal, anual e economia visíveis; Individual/Casal dentro de Finanças. Comparação e controles verificados no celular/computador, sem mudar preços ou cobranças.
- [x] Serviços dos planos detalhados e verificados nas páginas, incluindo funções disponíveis e exclusões empresariais.
- [x] Preços reduzidos: Restaurante R$59,90/mês ou R$599/ano; Hospedagem R$79,90/mês ou R$799/ano. Sem limite de equipe/quartos. Conta do solicitante já existe e está confirmada; pedido de recuperação de senha aceito pela tela (entrega do e-mail não verificada).
- [x] Preços empresariais e seletor mensal/anual verificados; cobranças não ativadas.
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
- [ ] Identidade Contiva nas autorizações Google/Apple: depende de configurar credenciais próprias nas opções de acesso; fluxo gerenciado ainda usa infraestrutura Lovable e não comprova ausência de marca externa. Login externo completo requer acesso autorizado à prévia e conta do provedor; não alegar teste completo.
- [x] Concluir avaliação aprofundada disponível: resultado de 19:08 UTC sem achados novos, mas snapshot não cobre integralmente a revisão mais recente; dependências atuais verificadas separadamente sem alertas. Não havia achados para marcar corrigidos ou ignorar.
- [ ] Confirmar conclusão da implantação pública das correções: publicação autorizada nesta etapa; conclusão depende do serviço de implantação, não apenas da aceitação do pedido. Revisão aprofundada não equivale a garantia absoluta de segurança.
- [ ] Comprovar entrega e autenticação real: publicação autorizada e teste de envio solicitado; análise SPF/DKIM/DMARC depende dos cabeçalhos originais da mensagem recebida.
- [ ] Identificação legal (CPF/endereço não residencial adequado), contratos/transferências, prazos de retenção, backups reais e aprovação operacional de reembolsos: dependem do responsável e validação jurídica/contábil.
- [ ] Solicitante concluir recuperação da conta existente pelo e-mail enviado; nenhuma senha existente foi alterada nem conta duplicada criada.
- [x] Login real, conta e painéis empresariais verificados na conta de teste fornecida ao usuário.
- [ ] Pagamentos reais/portal com assinatura real: aguardam configuração/verificação do vendedor no Paddle e uma assinatura de teste disponível; a prévia permanece em teste.
- [ ] Lembretes automáticos por e-mail: sem caminho documentado permitido de envio futuro individual; serviço proíbe criar tarefas de envio em lote/recorrentes. Status do remetente de app inconclusivo (ferramenta informa sem domínio para app, mas auth configurado). Calendário entregue como alternativa, não como e-mail.

## Base preservada
- [x] Finanças original com cache por usuário, sincronização por revisão, casas por convite e categorização/exportação.
- [x] Controle de acesso financeiro e histórico idempotente de pagamentos.
- [x] Empresas isoladas com papéis e auditoria; Hospedagem e Restaurante operacionais sem IA.
- [x] Três escolhas públicas: Restaurante, Hospedagem e Finanças Individual/Casal.
