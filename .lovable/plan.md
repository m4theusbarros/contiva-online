# Contiva — diagnóstico e plano de expansão

## Escopo desta entrega
O documento completo foi recebido. Esta etapa é de diagnóstico e planejamento: nenhuma alteração de código, banco, serviço ou publicação foi realizada neste pedido. As correções anteriores permanecem na prévia; não equivalem a uma plataforma pronta para produção.

## 1. Arquitetura atual
- Aplicação React com TanStack Start, páginas públicas e área financeira autenticada.
- A aplicação financeira original continua em HTML dentro de um iframe. Uma ponte de mensagens conecta os controles à página autenticada, que acessa o Lovable Cloud com as permissões do usuário.
- Autenticação central já utilizada pela aplicação; código para e-mail/senha, Google e Lovable. Configurações hospedadas e entrega de e-mails não foram revalidadas nesta auditoria.
- Dados pessoais e do casal são documentos JSON no banco; atualização substitui o documento inteiro. Cache local por usuário complementa a nuvem, não substitui o banco.
- IA chamada por função autenticada, com validação de ações financeiras e consulta de acesso antes da chamada.
- Paddle possui checkout, portal e receptor de eventos de assinatura. A associação de novas compras à conta é assinada no servidor.
- MCP possui implementação de leitura autenticada no projeto; publicação e uso externo da revisão não estão comprovados. Não foi alterado nesta etapa.

## 2. O que existe, é parcial ou não existe
| Área | Situação comprovada | O que falta |
|---|---|---|
| Identidade e acesso | Marca Contiva, cadastro/login, recuperação de senha e área protegida no código | Validar entrega de e-mails, recuperação completa e configurações hospedadas |
| Finanças pessoais/familiares | Contas, renda, reembolsos, cartões, faturas, parcelas, categorias, projeções de caixa, reserva, orçamento/metas e relatórios | Revisar integridade e todos os cálculos; subcategorias, contas bancárias e transferências não estão comprovadas como módulos completos |
| Compartilhamento | Casa com proprietário e um parceiro; convite por código | Expiração, revogação, prevenção de tentativas e conflitos simultâneos |
| Importação/exportação | CSV/OFX, sugestão de categoria, bloqueio de reimportação exata e exportação CSV parcial | Ambiguidades em CSV sobreposto, dados antigos sem identificador, exportação integral e relatórios PDF/Excel |
| Planos | Individual/Casal, mensal/anual e teste de 7 dias | Produtos por empresa, limites configuráveis, inadimplência gradual e consulta/exportação após vencimento |
| Pagamentos | Checkout e eventos de criação/atualização/cancelamento no código | Compra completa, registro persistente dos eventos, ordem temporal, falhas, reembolsos e reconciliação |
| IA | Respostas e propostas de ações com confirmação | Limites persistentes, minimização de dados, auditoria e análises dos módulos empresariais |
| Empresas e unidades | Não existem no esquema consultado | Empresas, unidades, múltiplas participações e permissões granulares |
| Hospedagem | Não existe | Quartos, reservas, hóspedes, calendário, hospedagens, consumos e governança |
| Restaurante | Não existe | Catálogo, PDV, mesas/comandas, KDS, fichas técnicas, estoque, compras, delivery manual e caixa |
| Gestão empresarial | Não existe | Indicadores reais, administração por empresa/unidade e consolidação autorizada |
| Núcleo financeiro empresarial | Não existe | Contas, centros de custo, obrigações, recebimentos, conciliação e lançamentos com origem única |
| Operação segura | RLS nas quatro tabelas; testes locais e tratamento de alguns erros | Auditoria central, restauração testada, testes de isolamento/concorrência e procedimentos LGPD |

Não há integração operacional confirmada com Booking, Airbnb, iFood, bancos, PIX, impressoras ou emissão fiscal.

## 3. Banco atual
A consulta desta etapa confirmou quatro tabelas e onze políticas de acesso:
- `profiles`: identificação, nome/e-mail, plano e término do teste; leitura própria ou do parceiro e atualização própria.
- `households`: proprietário, parceiro, código de convite e documento financeiro compartilhado; leitura/edição por membros.
- `user_data`: documento financeiro pessoal e data de atualização; operações limitadas ao próprio usuário pelas políticas.
- `subscriptions`: conta, identificadores Paddle, produto/preço, estado, período e ambiente; leitura própria. Aplicação escreve pelo receptor de pagamentos.

Funções existentes incluem criação de perfil, consulta/entrada por convite, identificação de parceiro e consulta de acesso. Não há empresas, unidades, permissões empresariais nem operações relacionais de hospedagem/restaurante.

## 4. Segurança e limites das evidências
**Antes da expansão, corrigir os riscos da auditoria anterior:**
1. Privilégios efetivos excessivos, inclusive TRUNCATE, registrados na consulta anterior; RLS não torna esse privilégio seguro. Não foi executada operação destrutiva nem demonstrado acesso anônimo a linhas pelo aplicativo.
2. Atualização de campos de teste/plano e identidade da casa precisa de proteção por coluna/operação. A política de atualizar a própria linha não protege todos os campos.
3. Convites sem ciclo de validade/revogação e proteção contra concorrência/tentativas.
4. Salvamento de JSON sem versão permite sobrescritas entre dispositivos.
5. Eventos Paddle sem registro persistente de processamento e precedência temporal.
6. MCP lê dados e devolve o estado de acesso, mas não o usa como bloqueio; a política comercial de leitura/exportação deve ser definida, não confundida com isolamento de dados.
7. Limites de IA, auditoria e procedimentos de retenção/exclusão não implementados integralmente.

Vinte testes automatizados passaram na etapa anterior, além de importação/categoria/reimportação/exportação com dados sintéticos e quatro larguras de tela. Isso não comprova compra real, isolamento entre empresas, concorrência, recuperação ou prontidão para milhares de clientes. O esquema foi reconsultado; privilégios efetivos e exploração das falhas não foram retestados neste pedido.

## 5. Arquitetura proposta — detalhes técnicos
Preservar a aplicação financeira e seu contrato de ponte. Adicionar módulos empresariais ao mesmo projeto, com navegação e identidade centralizadas, sem substituir o financeiro atual.

- **Organização:** empresas, unidades e participações de usuários. Uma conta pode participar de várias empresas. Trocar a empresa selecionada não concede autorização.
- **Permissões:** relações separadas de papéis/permissões e atribuições por empresa/unidade; nunca privilégios em campos editáveis de perfil. Validar participação, permissão e produto contratado no servidor e nas políticas do banco.
- **Produtos:** catálogo e contratações por empresa separados dos planos pessoais existentes. Preços e franquias novos dependem de decisão comercial; manter os atuais sem alteração automática.
- **Operações relacionais:** tabelas próprias para quartos/reservas/alocações/hóspedes/consumos e produtos/pedidos/vendas/receitas técnicas/estoque/caixa. Dados operacionais vinculados à empresa e unidade; relacionamentos impedem ligar registros de empresas diferentes.
- **Financeiro compartilhado:** obrigações, pagamentos e lançamentos separados; origem e chave únicas para integração idempotente. Transferência não gera receita/despesa; cancelamento e estorno mantêm histórico. Valores monetários exatos, não cálculos financeiros em ponto flutuante.
- **Concorrência:** transações para venda/estoque/financeiro; prevenção de sobreposição de alocações de quarto no banco, incluindo manutenção e reservas multiquarto. Datas de saída não ocupam a noite seguinte; pré-reservas seguem validade configurável a definir.
- **Histórico:** registrar preços, custos, versões de ficha técnica e critérios usados no momento da operação; alterações posteriores de cadastro não reescrevem vendas ou relatórios históricos.
- **Auditoria:** eventos com empresa/unidade, autor, operação, origem e resultado; sem tokens ou dados pessoais desnecessários nos logs.
- **IA e indicadores:** consultas autorizadas e fórmulas documentadas para ADR, RevPAR, CMV e DRE; ausência de dados aparece como ausência, não como números fictícios. Ações críticas exigem permissão e confirmação.

## 6. Migração e incompatibilidades
1. Confirmar backup e ambiente isolado, com teste de recuperação antes de mudar o banco compartilhado.
2. Corrigir a segurança atual em etapas compatíveis com o código existente; testar contas próprias, parceiros e usuários externos.
3. Acrescentar tabelas e vínculos novos, sem apagar/recriar tabelas nem transformar automaticamente casas em empresas.
4. Preservar dados e assinaturas pessoais; empresas começam em estrutura própria. Se for necessária migração financeira futura, usar mapeamento verificável, totais conciliados e opção de retorno à leitura anterior.
5. Introduzir módulos por ativação controlada. Não manter duas gravações independentes sem transação/reconciliação, pois isso cria divergência.
6. Validar por empresa/unidade antes de liberar o produto. Reversão desativa módulos e preserva dados novos; não restaura produção apagando alterações posteriores.

Riscos principais: quebra do contrato iframe/ponte, diferenças entre projeção pessoal e contabilidade empresarial, eventos de checkout antigos sem associação assinada, regras de acesso após inadimplência, períodos/fusos e migração de JSON sem identificadores estáveis. Todos exigem testes de regressão e reconciliação.

## 7. Plano por fases e complexidade
| Fase | Entrega | Complexidade | Critério de conclusão |
|---|---|---|---|
| 1 — Auditoria/arquitetura | Diagnóstico atual, decisões, backup/isolamento e correções de segurança prioritárias | Alta | Ambiente isolado e riscos críticos corrigidos/testados antes de expansão |
| 2 — Núcleo compartilhado | Empresas/unidades, participações/permissões, produtos, assinaturas, financeiro e auditoria | Muito alta | Usuário de empresa A não lê/escreve empresa B; operações repetidas não duplicam valores |
| 3 — Hospedagem | Quartos e reservas primeiro; depois hóspedes, entrada/saída, consumos e governança | Muito alta | Reservas concorrentes não se sobrepõem; saldo e check-out respeitam autorização |
| 4 — Restaurante | Catálogo/PDV/mesas primeiro; depois cozinha, receitas técnicas, estoque, compras e caixa | Muito alta | Venda repetida não duplica estoque/financeiro; custos históricos e conferência de caixa corretos |
| 5 — Inteligência/relatórios | Indicadores reais, PDF/Excel, IA autorizada e automações rastreáveis | Alta | Totais conciliados, origens e fórmulas claras; IA respeita limites/permissões |
| 6 — Testes/lançamento | Funcional, segurança, multiusuário, concorrência, recuperação, carga e dispositivos | Muito alta | Evidências de todos os cenários críticos; lançamento somente com autorização expressa |

Cada fase será subdividida em entregas pequenas e testadas; não haverá telas aparentemente prontas sem persistência. Complexidade não é orçamento nem prazo: estimativas de custo/tempo dependem do ambiente, volume real, políticas comerciais e integrações escolhidas.

## 8. Dependências e decisões pendentes
- Backup comprovado, ambiente isolado e recuperação; não contratar serviços sem apresentar eventual custo.
- Regras dos novos planos: preços, usuários/unidades, teste, limites de IA e consulta/exportação na inadimplência. Não alterar o bloqueio atual sem autorização específica dessa implementação.
- Política explícita para estoque negativo, permissões de descontos/estornos e pendências no check-out.
- Critérios de competência/recebimento, fuso da unidade, retenção e contato de privacidade/suporte.
- Paddle: validação completa em teste, configuração para cobrança real e reconciliação; estado comercial hospedado não foi confirmado agora.
- Integrações futuras dependem de APIs, credenciais, contratos e hardware; começar com delivery externo manual, sem simular conexão automática.
- Objetivo de milhares de usuários exige perfil de carga, índices, testes e medição de capacidade; não pode ser garantido pela arquitetura proposta apenas.

## Autorização
Este diagnóstico não autoriza mudanças. Aguardar sua autorização para iniciar a fase 1; alterações no banco continuam condicionadas a backup e ambiente isolado. Não publicar, excluir dados ou contratar serviços nesta etapa.