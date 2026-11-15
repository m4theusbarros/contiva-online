# Auditoria Contiva — resultado parcial, 15/11/2026

## Situação
Não está tudo concluído e a plataforma ainda não pode ser considerada pronta para produção. Nenhuma publicação, migração ou exclusão de dados reais foi executada. A prévia e o site compartilham o banco; alterações nele estão bloqueadas pelo pedido de não alterar produção e pela ausência de evidência de backup.

## Riscos abertos
- **CRÍTICO:** privilégios efetivos incluem TRUNCATE e demais operações para anon/authenticated nas quatro tabelas. Confirmado por consulta de metadados; não foi executado TRUNCATE.
- **CRÍTICO:** privilégio UPDATE de trial_ends_at confirmado; proteção por coluna dos membros da casa não está efetiva. Não foi tentada alteração em conta real.
- **ALTO:** convites sem expiração/revogação/rate limit e sem bloqueio atômico; scanner mantém alerta.
- **ALTO:** acesso premium não é aplicado nas políticas de dados e MCP. A validação adicional de IA depende da integridade do teste grátis no banco.
- **ALTO:** eventos de pagamento não têm ledger persistente nem controle de ordem temporal; reembolsos e falhas precisam ser integrados e testados.
- **ALTO:** documentos JSON ainda não têm controle de versão; conflitos podem causar perda silenciosa. Correção de reconhecimento de salvamento não resolve edição simultânea.
- **MÉDIO:** limites persistentes de IA e orçamento por plano ainda não definidos.
- **MÉDIO:** retenção, atendimento de titulares, exclusão de conta e salvaguardas internacionais não estão comprovados. Não há declaração de conformidade LGPD.
- **MÉDIO:** a plataforma bloqueou edição de .gitignore; não foi possível retirar arquivos gerenciados do versionamento. Nomes de variáveis revisados não indicaram chave privada; isto não é garantia de ausência de vazamentos históricos.

## Alterações nesta etapa
- `public/financas/app.html`: único fluxo de importação, categorização de compras de cartão, totais por categoria sem duplicar cartão, identificação de reimportação, feedback de resultado, exportação CSV, melhorias de telas pequenas, reconhecimento de salvamento somente após sucesso, nova tentativa ao recuperar conexão e validação defensiva de ações de IA.
- `public/financas/finance-io.js`: datas reais, valores numéricos, leitor CSV com aspas, identificador OFX FITID, chaves de importação e CSV protegido contra fórmulas.
- `public/financas/papaparse.min.js` e dependência `papaparse`: parser local, sem serviço pago.
- `public/financas/bridge.js`: timeout de solicitações e remoção correta de assinaturas locais.
- `src/lib/ai-actions.ts` e `src/lib/ai.functions.ts`: validação tipada de ações, números finitos/dias/meses/parcelas e consulta de acesso no servidor antes da chamada à IA.
- `src/lib/payment-binding.server.ts`, `src/utils/payments.functions.ts`, `src/lib/paddle.ts`, webhook: checkout com associação assinada no servidor; conta vem da autenticação, não de userId do navegador; validação criptográfica e catálogo no evento de criação. Novas compras exigem a associação assinada; compras pendentes originadas no código anterior precisam de reconciliação verificada, nunca de fallback para userId não assinado.
- `src/routes/_authenticated/app.tsx`: acesso falha fechado e retorno por URL não declara pagamento confirmado.
- `src/routes/__root.tsx`, `src/lib/error-page.ts`: mensagens gerais em português.
- `.env.example`: apenas valores fictícios; arquivos gerenciados não foram modificados.
- `AGENTS.md`, `roadmap.md` e testes: regras de estrutura, andamento e evidências.

## Banco
Tabelas/políticas alteradas: nenhuma. Migrações criadas/aplicadas: nenhuma. Revisão do esquema, políticas e privilégios foi somente leitura.

## Testes automatizados
20 testes passaram em 5 arquivos:
- `plans.test.ts`: 5 testes de planos/teste gratuito/preços do catálogo.
- `app-routing.test.tsx`: 1 teste de rota inicial.
- `finance-io.test.ts`: 5 testes — aspas CSV, datas impossíveis, FITID, chaves repetíveis com ocorrências distintas e fórmulas CSV.
- `ai-actions.test.ts`: 5 testes — ação válida, infinito, dia inválido, operação desconhecida e parcela/mês inválido.
- `payment-binding.test.ts`: 4 testes — assinatura válida, conta adulterada, plano adulterado e segredo de outro ambiente.

Estes testes não substituem os 22 cenários solicitados. Os cenários de isolamento/RLS, convites, acesso autenticado, estado real de assinatura, idempotência persistente, consumo e conflitos simultâneos continuam bloqueados pelo ambiente não isolado. Recusa de ação inválida e reimportação exata foram verificadas localmente, não por gravação autenticada no banco.

## Verificação de uso
Com navegador e dados sintéticos apenas locais: importar fatura de Mercado R$125,90 e Uber R$20,00, confirmar categorias Mercado/Transporte e respectivos totais, reenviar a fatura e verificar bloqueio das duas linhas, baixar CSV e conferir conteúdo. Sem erros JavaScript nesse fluxo. Capturas de desktop e celulares inspecionadas. O teste inicial encontrou transbordamento da navegação no tablet; foi corrigido e revalidado em larguras 1280, 768, 390 e 320. O último registro da compilação automática foi “build OK”.

Limitações de importação: sem FITID, a chave usa destino/data/descrição/valor/ocorrência; arquivos CSV sobrepostos ou reordenados com lançamentos idênticos podem ser ambíguos. Não há garantia universal de deduplicação. Arquivos antigos importados sem chave não são eliminados automaticamente. A exportação cobre renda pessoal, contas e compras/entradas visíveis; não é um backup integral da conta nem exportação completa LGPD.

## Pendências e custos
1. Backup comprovado e ambiente isolado: necessários para segurança crítica, sincronização versionada, testes autenticados e migrações.
2. Limites de IA e orçamento por plano: precisam de proposta baseada em medição de custo; não foram inventadas franquias.
3. Retenção, canal de suporte/privacidade e administrador autorizado: necessários para procedimentos LGPD e eventual painel.
4. Monitoramento operacional, teste de restauração, compra completa e manutenção de MCP: ainda não concluídos.

Nenhum novo serviço pago foi contratado. Custos de ambiente isolado e consumo de testes/IA não foram cotados, portanto não são apresentados como gratuitos.

## Recomendação
Não publicar estas correções como preparação final antes de resolver riscos críticos e testar em ambiente isolado. Não restaurar o banco compartilhado para testar: restauração reverte dados/esquema e perde alterações posteriores. Exportação oficial preserva o estado atual; backups não incluem arquivos de armazenamento.