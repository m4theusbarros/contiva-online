# Contiva — melhorias completas antes da publicação

## Objetivo e limites
Concluir as melhorias de Finanças, Restaurante, Hospedagem e da plataforma, mantendo a identidade Contiva e todo o conteúdo em português brasileiro.

- Não publicar, ativar cobranças reais nem reativar a IA.
- Preservar os dados atuais: alterações de estrutura serão somente aditivas, sem apagar, substituir ou preencher registros existentes.
- Testar com registros próprios de teste e remover somente esses registros ao final.
- Não recriar funcionalidades já existentes: a gestão de assinatura já tem integração com o portal Paddle e os quartos já possuem estados de manutenção e bloqueio.

## 1. Conta e equipe
- Criar **Minha conta** com nome, troca de senha, situação do plano, acesso ao portal de assinatura e download dos dados que a pessoa tem permissão para acessar.
- Adicionar convites de funcionários por link, com prazo, cancelamento e aceitação após login.
- Permitir administrar os integrantes e seus papéis, impedindo que alguém conceda poderes superiores aos próprios ou remova o último responsável.

## 2. Restaurante
- Impressão do pedido para a cozinha, com itens, quantidades e observações, sem depender de impressora específica.
- Divisão do valor entre pessoas, com valores em centavos que somam exatamente o total; não apresentar a divisão como pagamento recebido.
- Relatório por período dos itens mais vendidos, separado dos pedidos cancelados, com exportação.

## 3. Hospedagem
- Pré-check-in pelo hóspede em link limitado à sua reserva, com validade e possibilidade de cancelamento. A confirmação de chegada continua com a equipe.
- Bloqueios de quarto por período para manutenção, impedindo conflito com reservas; manter os quartos sem fotos.
- Relatório mensal exportável de reservas, ocupação, recebimentos e despesas.

## 4. Finanças
- Boas-vindas para quem ainda não tem lançamentos, sem inserir exemplos nos dados da pessoa.
- Relatório com impressão e opção **Salvar como PDF** do navegador.
- Preparar lembretes individuais de contas a vencer. O envio automático futuro só será ligado se houver um caminho documentado e permitido; não criar filas, envios em lote ou tarefas recorrentes de e-mail proibidas pelo serviço.

## 5. Plataforma e Gestão empresarial
- Adicionar ícone e informações para abrir pelo atalho da tela inicial do celular, sem cache ou funcionamento offline.
- Disponibilizar preferência de tema claro/escuro, incluindo as telas financeiras.
- Criar o módulo **Gestão empresarial** com clientes, fornecedores, contas a pagar/receber, registros de caixa e relatórios, respeitando os papéis de cada empresa. Não incluir obrigações fiscais, emissão de nota ou conciliação bancária automática.
- Conferir a configuração de pagamentos e destacar o que ainda depende da verificação do vendedor no Paddle; não mudar preços ou ativar cobranças reais.

## 6. Verificação e entrega
- Testar cálculos, permissões, convites expirados/cancelados, isolamento entre empresas e preservação de valores históricos.
- Conferir salvamento e releitura pelas telas com login e registros de teste; testar também no celular e no tablet.
- Entregar uma lista objetiva do que foi concluído e dos bloqueios externos, sem declarar pagamentos reais ou e-mails futuros funcionais sem comprovação.

## Detalhes técnicos
- Manter TanStack Start, os clientes gerenciados e a separação pública/autenticada existente.
- Aplicar isolamento por empresa com RLS, privilégios explícitos, vínculos compostos e funções autenticadas para ações sensíveis.
- Convites e links públicos usarão tokens fortes; acesso público não concederá leitura geral de hóspedes ou reservas.
- Exportações respeitarão as mesmas permissões das telas, inclusive dados financeiros.
- Instalação no celular seguirá o caminho mínimo da skill PWA: manifesto e ícones, sem service worker.
- Cada etapa terá testes das regras alteradas antes de avançar para a seguinte.