# Contiva — auditoria e correções por etapas

## Objetivo e limites
Preservar o aplicativo atual e a identidade Contiva, corrigindo primeiro segurança e confiabilidade. Não publicar, excluir dados reais, executar migrações destrutivas ou alterar produção. Não substituir Paddle ou o provedor de IA.

## Análise inicial: riscos encontrados
| Prioridade | Constatação e evidência | Correção proposta |
| --- | --- | --- |
| CRÍTICO | Consulta aos privilégios efetivos confirmou SELECT, INSERT, UPDATE, DELETE e TRUNCATE para anon e authenticated nas quatro tabelas. RLS limita linhas, mas não protege TRUNCATE. | Revogar permissões excessivas e restaurar somente os acessos necessários, inclusive permissões por coluna. |
| CRÍTICO | authenticated possui UPDATE em trial_ends_at; a política de perfil aceita alterações no próprio registro. owner_id e partner_id também não têm restrição efetiva por coluna. | Proteger plano, teste grátis e composição da casa no banco. Não tratar a regra documentada como proteção já existente. |
| ALTO | join_household não possui expiração, revogação, limitação persistente de tentativas ou bloqueio da linha durante a entrada. O código usa random/MD5 truncado. Há alerta persistido sobre convites. | Tokens criptográficos, ciclo de validade/revogação e entrada atômica autorizada, mantendo dois integrantes. |
| ALTO | O bloqueio de assinatura está na tela; leituras e gravações diretas não exigem entitlement. aiJson verifica login, mas não assinatura nem consumo. MCP também retorna dados sem negar acesso expirado. | Autorizar recursos premium no banco e servidor, incluindo IA e MCP; preservar caminho próprio para exportação e direitos sobre dados. |
| ALTO | Checkout envia userId em customData do navegador; webhook confia nesse valor. Não há registro de eventos processados nem proteção de ordem temporal. | Vincular a compra ao usuário autenticado no servidor, validar catálogo/ambiente e processar eventos de forma idempotente. |
| ALTO | O app salva documentos JSON inteiros sem controle de versão; marca lastS/lastP antes do sucesso. | Salvamento atômico com versão, conflito explícito e recuperação de falhas sem perda silenciosa. |
| MÉDIO | O manipulador final de importação sobrescreve o anterior: compras de cartão ficam sem categoria. Não há deduplicação; CSV é separado de forma ingênua e datas inválidas podem normalizar. | Um único fluxo de importação, parser adequado, validação, identidade de lançamentos, prévia e confirmação. |
| MÉDIO | Respostas da IA são validadas apenas como JSON; validações financeiras no navegador são incompletas. | Validar ações tipadas, números finitos, datas, parcelas e referências antes de salvar. |
| MÉDIO | A política de privacidade menciona suporte e salvaguardas contratuais sem evidência suficiente; exclusão, retenção e restauração não foram verificadas. | Alinhar documentos aos procedimentos reais e implementar os fluxos aprovados. Não declarar conformidade LGPD. |

Os alertas do verificador são evidência de revisão, não testes de exploração. Os 7 avisos do verificador do banco dizem respeito à execução de funções SECURITY DEFINER; revisar cada função, sem revogar cegamente funções necessárias.

## Bloqueio de alterações no banco
A prévia e o site compartilham o mesmo banco. Portanto, alterar esse banco afetaria produção e violaria o pedido. Nenhuma mudança de banco será aplicada nele.

Antes dessas correções:
1. Confirmar a cópia mais recente em **Mais → Banco de dados → Gerenciar → Backups**. Não existe ferramenta disponível para consultar o inventário; o horário não foi fornecido.
2. Preparar e verificar um ambiente de testes realmente isolado, sem dados reais, credenciais ou callbacks de produção.
3. Se for necessário testar restauração, usar a exportação oficial em um destino separado. Remix não é uma cópia dos dados.

As cópias diárias abrangem esquema e dados, não arquivos de armazenamento; não existe recuperação para horário arbitrário. Uma restauração no mesmo projeto perde alterações posteriores e reverte também o esquema. Exportar antes preserva o estado atual.

## Etapas de implementação
### 1. Segurança crítica
- Ajustar privilégios de tabela, coluna, sequência e funções no ambiente isolado.
- Proteger perfil, teste grátis e campos de membros; validar acesso por usuário/casa.
- Proteger convites e preservar dados da casa anterior quando houver transferência autorizada.
- Inspecionar variáveis sem expor valores; não editar os arquivos gerados pela plataforma. Os nomes encontrados indicam configuração pública e tokens de checkout, não comprovam vazamento de chave privada. Adicionar proteção de versionamento e exemplo seguro compatíveis com a gestão da plataforma.
- Testar usuários A/B, anônimo, alteração de plano/teste e convites inválidos, expirados e revogados.

### 2. Pagamentos e IA
- Entitlement no servidor/banco, ambiente escolhido por configuração confiável e associação de compra gerada no servidor.
- Webhooks: assinatura criptográfica, evento duplicado, ordem dos eventos, catálogo esperado, falhas transitórias e estados de cobrança/reembolso.
- Manter a regra atual de cancelamento com acesso até o fim do período; apresentar qualquer alteração comercial antes de executá-la.
- Limites configuráveis de IA por plano, contadores e reservas atômicas persistentes, restrição de tamanho e registros sem conteúdo financeiro.
- Apresentar limites e custo estimado antes de torná-los definitivos; não inventar franquias. Orçamento monetário exato depende de medição de uso e preços disponíveis, não apenas da contagem de mensagens.
- Validar respostas e exigir confirmação de ações financeiras, sem prometer eliminar prompt injection apenas com instruções ao modelo.

### 3. Sincronização e integridade
- Introduzir controle otimista de versão e conflito visível, sem reconstruir o armazenamento JSON.
- Corrigir reconhecimento de sucesso, repetição de operações e recuperação de conexão.
- Unificar OFX/CSV, preservar identificadores OFX quando disponíveis, tratar duplicidades sem remover compras legítimas de mesmo valor e validar datas e parcelas.
- Corrigir categorização das compras importadas e implementar exportação CSV com proteção contra fórmulas de planilha.
- Somente avaliar evolução relacional: apresentar riscos e compatibilidade; não migrar agora.

### 4. Experiência, privacidade e operação
- Primeiros passos integrados ao cadastro de renda, contas, cartões e casa; manter as telas e recursos existentes.
- Revisar painel e previsões atuais antes de adicionar cálculos; não inventar indicadores financeiros.
- Testar desktop, tablet e celulares em diferentes tamanhos; verificar sobreposições, formulários e navegação.
- Exportação, exclusão de conta e retenção dependem da definição de tratamento de dados compartilhados e obrigações legais. Não apagar dados de terceiros.
- Revisar logs, erros, pagamentos e consumo; aproveitar monitoramento existente, sem contratar serviços pagos.
- Avaliar painel administrativo agregado. Implementação depende de administrador autorizado e papel protegido no servidor, sem acesso amplo às finanças dos clientes.

## Testes e relatório
Executar os 22 cenários solicitados no ambiente isolado, com dados sintéticos. Confirmar também os fluxos pela interface, incluindo sessão válida, edição simultânea e compra em teste quando a configuração permitir.

Registrar cada cenário como passou, falhou ou bloqueado, com evidência. Não classificar como resolvido com base apenas em alteração de código.

Relatório final: severidade, problemas encontrados/corrigidos, arquivos alterados, políticas/migrações aplicadas, resultados de testes, pendências e custos. Recomendar publicação somente após validação; nunca publicar sem autorização expressa.

## Verificações já executadas
- Consulta somente de leitura ao esquema, políticas e privilégios efetivos.
- Revisão do código de pagamentos, IA, MCP, ponte, sincronização, importação e documentos legais.
- 6 testes existentes passaram em 2 arquivos. Não cobrem os 22 novos cenários de segurança.
- As páginas de conteúdo possuem metadados próprios; nenhuma alteração SEO necessária nesta etapa.
- Nenhuma migração, compra, alteração de configuração de produção ou publicação foi realizada.

## Decisões pendentes
- Evidência de backup e ambiente isolado: bloqueiam mudanças no banco e testes que gravam dados.
- Limites e orçamento de IA por plano: apresentar sugestão fundamentada antes da implementação definitiva.
- Canal de privacidade/suporte, retenção e responsável administrativo: necessários para concluir procedimentos e eventual painel.