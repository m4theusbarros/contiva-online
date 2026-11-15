import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/site/LegalPage";

export const Route = createFileRoute("/privacidade")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Contiva" },
      { name: "description", content: "Como o Contiva coleta, usa e protege seus dados pessoais." },
      { property: "og:title", content: "Política de Privacidade — Contiva" },
      { property: "og:description", content: "Como o Contiva coleta, usa e protege seus dados pessoais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
  return (
    <LegalPage title="Política de Privacidade" updated="14 de novembro de 2026">
      <LegalSection title="1. Controlador dos dados">
        <p>
          <strong>Matheus Barros</strong>, operador do Contiva, é o controlador dos seus dados
          pessoais, nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD). Isso
          significa que somos responsáveis por decidir como e por que seus dados são tratados.
        </p>
      </LegalSection>

      <LegalSection title="2. Dados que coletamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Conta:</strong> nome, e-mail e credenciais de acesso (senha armazenada de forma
            criptografada);
          </li>
          <li>
            <strong>Dados financeiros que você registra:</strong> salários, cartões, compras,
            contas da casa, metas e faturas importadas;
          </li>
          <li>
            <strong>Uso do serviço:</strong> interações com o aplicativo, registros técnicos e
            identificadores de dispositivo, como endereço IP;
          </li>
          <li>
            <strong>Comunicações:</strong> mensagens enviadas ao nosso suporte.
          </li>
        </ul>
        <p>
          Os dados de pagamento (número de cartão, por exemplo) são coletados e processados
          diretamente pela Paddle, nossa Comerciante de Registro, e não ficam armazenados no
          Contiva.
        </p>
      </LegalSection>

      <LegalSection title="3. Para que usamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>criar e gerenciar sua conta (execução de contrato);</li>
          <li>fornecer e melhorar o serviço, incluindo a sincronização entre parceiros no plano Casal (execução de contrato);</li>
          <li>segurança, prevenção a fraude e cumprimento de obrigações legais (interesse legítimo e obrigação legal);</li>
          <li>atendimento ao usuário e comunicações sobre o serviço (execução de contrato e interesse legítimo);</li>
          <li>envio de novidades e ofertas, quando você concordar (consentimento).</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Com quem compartilhamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Paddle (Comerciante de Registro):</strong> para venda do produto, gestão da
            assinatura, processamento de pagamentos, impostos e faturamento;
          </li>
          <li>
            <strong>Provedores de serviço:</strong> hospedagem, infraestrutura de banco de dados e
            ferramentas de análise, que tratam dados apenas seguindo nossas instruções;
          </li>
          <li>
            <strong>Assistente de IA:</strong> quando você usa o assistente financeiro, os dados
            necessários para responder são processados por provedores de inteligência artificial;
          </li>
          <li>
            <strong>Autoridades:</strong> quando exigido por lei ou ordem judicial.
          </li>
        </ul>
        <p>Não vendemos seus dados pessoais a ninguém.</p>
      </LegalSection>

      <LegalSection title="5. Transferências internacionais">
        <p>
          Alguns dos nossos provedores ficam fora do Brasil. Nesses casos, adotamos salvaguardas
          adequadas, como cláusulas contratuais padrão, para garantir um nível de proteção
          compatível com a LGPD.
        </p>
      </LegalSection>

      <LegalSection title="6. Retenção">
        <p>
          Guardamos seus dados enquanto sua conta estiver ativa e pelo tempo necessário para
          cumprir obrigações legais. Quando não forem mais necessários, os dados são excluídos ou
          anonimizados. Você pode pedir a exclusão da conta a qualquer momento.
        </p>
      </LegalSection>

      <LegalSection title="7. Seus direitos">
        <p>Pela LGPD, você pode, a qualquer momento:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>confirmar a existência de tratamento e acessar seus dados;</li>
          <li>corrigir dados incompletos, inexatos ou desatualizados;</li>
          <li>pedir a anonimização, o bloqueio ou a eliminação de dados desnecessários;</li>
          <li>pedir a portabilidade dos seus dados;</li>
          <li>revogar consentimentos e se opor a tratamentos;</li>
          <li>apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).</li>
        </ul>
        <p>
          Para exercer esses direitos, fale com a gente pelo e-mail de suporte informado no
          aplicativo. Respondemos em até 15 dias, conforme a legislação.
        </p>
      </LegalSection>

      <LegalSection title="8. Segurança">
        <p>
          Adotamos medidas técnicas e organizacionais adequadas, como criptografia em trânsito,
          controle de acesso e regras de isolamento de dados por usuário, para proteger suas
          informações contra acesso não autorizado, perda ou alteração.
        </p>
      </LegalSection>

      <LegalSection title="9. Cookies">
        <p>
          Usamos apenas cookies e armazenamento local estritamente necessários para manter sua
          sessão e suas preferências. Não usamos cookies de publicidade de terceiros.
        </p>
      </LegalSection>

      <LegalSection title="10. Alterações">
        <p>
          Podemos atualizar esta política periodicamente. Avisaremos sobre mudanças relevantes pelo
          aplicativo ou por e-mail antes de elas entrarem em vigor.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
