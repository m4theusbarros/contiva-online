import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/site/LegalPage";

export const Route = createFileRoute("/termos")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Termos de Uso — Contiva" },
      { name: "description", content: "Termos de uso da plataforma Contiva, de Matheus Barros." },
      { property: "og:title", content: "Termos de Uso — Contiva" },
      { property: "og:description", content: "Termos de uso da plataforma Contiva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermosPage,
});

function TermosPage() {
  return (
    <LegalPage title="Termos de Uso" updated="14 de novembro de 2026">
      <LegalSection title="1. Quem somos">
        <p>
          O Contiva é uma plataforma de organização financeira pessoal e para casais, operada por{" "}
          <strong>Matheus Barros</strong> ("nós", "Contiva"). Ao usar o Contiva, você celebra um
          contrato diretamente com Matheus Barros.
        </p>
      </LegalSection>

      <LegalSection title="2. Aceitação">
        <p>
          Ao criar uma conta ou continuar usando o serviço, você declara que leu e concorda com
          estes Termos de Uso e com a nossa Política de Privacidade. Você declara ter capacidade
          legal para aceitar estes termos (maior de 18 anos ou devidamente autorizado).
        </p>
      </LegalSection>

      <LegalSection title="3. O serviço">
        <p>
          O Contiva permite registrar salários, cartões de crédito e parcelas, contas da casa,
          metas e importar faturas, além de compartilhar a organização financeira com um parceiro
          ou parceira no plano Casal. O serviço é oferecido nos planos Individual e Casal, com
          cobrança mensal ou anual, precedidos de um teste gratuito de 7 dias.
        </p>
        <p>
          O Contiva é uma ferramenta de organização. As informações exibidas têm caráter geral e
          educativo e não constituem recomendação financeira, de investimento, jurídica ou
          tributária. As decisões tomadas com base nas informações do serviço são de sua inteira
          responsabilidade.
        </p>
      </LegalSection>

      <LegalSection title="4. Sua conta">
        <p>
          Você é responsável por manter a confidencialidade das suas credenciais de acesso e por
          todas as atividades realizadas na sua conta. Você se compromete a fornecer informações
          verdadeiras e mantê-las atualizadas.
        </p>
      </LegalSection>

      <LegalSection title="5. Uso permitido">
        <p>Você não pode usar o Contiva para:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>qualquer finalidade ilegal ou não autorizada;</li>
          <li>fraude, spam ou envio de conteúdo malicioso;</li>
          <li>violar direitos de propriedade intelectual de terceiros;</li>
          <li>
            interferir na segurança do serviço, incluindo tentativas de invasão, varredura de
            vulnerabilidades, raspagem automatizada de dados ou sobrecarga dos sistemas;
          </li>
          <li>revender, redistribuir ou fazer engenharia reversa do serviço.</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Propriedade intelectual">
        <p>
          O Contiva, incluindo seu software, marca, logotipos, design e documentação, é de
          propriedade de Matheus Barros e protegido por leis de propriedade intelectual. Concedemos
          a você um direito limitado, não exclusivo e intransferível de usar o serviço dentro do
          plano contratado. Os dados que você insere continuam sendo seus; você nos autoriza a
          hospedá-los e processá-los apenas para fornecer o serviço.
        </p>
      </LegalSection>

      <LegalSection title="7. Pagamentos e assinatura">
        <p>
          Nosso processo de pedidos é conduzido pelo nosso revendedor online Paddle.com. A
          Paddle.com é a Comerciante de Registro (Merchant of Record) de todos os nossos pedidos.
          A Paddle fornece todo o atendimento ao cliente relacionado a pagamentos e cuida de
          devoluções.
        </p>
        <p>
          As condições de pagamento, cobrança, impostos, cancelamento e reembolso seguem os Termos
          do Comprador da Paddle, disponíveis em{" "}
          <a
            href="https://www.paddle.com/legal/checkout-buyer-terms"
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            paddle.com/legal/checkout-buyer-terms
          </a>
          . As assinaturas se renovam automaticamente ao fim de cada período, salvo cancelamento
          antes da renovação. Você pode cancelar a qualquer momento pelo botão "Minha assinatura"
          dentro do aplicativo.
        </p>
      </LegalSection>

      <LegalSection title="8. Disponibilidade">
        <p>
          Trabalhamos para manter o Contiva sempre disponível, mas não garantimos funcionamento
          ininterrupto ou livre de erros. Podemos suspender o serviço temporariamente para
          manutenção.
        </p>
      </LegalSection>

      <LegalSection title="9. Suspensão e encerramento">
        <p>
          Podemos suspender ou encerrar seu acesso em caso de: violação relevante destes Termos,
          falta de pagamento, risco de segurança ou fraude, ou violações repetidas ou graves das
          nossas políticas. Você pode encerrar sua conta a qualquer momento. Ao fim do acesso, seus
          dados poderão ser excluídos após um período razoável.
        </p>
      </LegalSection>

      <LegalSection title="10. Limitação de responsabilidade">
        <p>
          Na máxima extensão permitida por lei, o serviço é fornecido "como está", sem garantias
          implícitas de comercialização ou adequação a um fim específico. Não respondemos por danos
          indiretos, consequenciais ou especiais, como lucros cessantes ou perda de dados. Nossa
          responsabilidade total fica limitada aos valores pagos por você nos 12 meses anteriores
          ao evento. Nada nestes Termos exclui responsabilidade que não possa ser excluída por lei,
          incluindo direitos garantidos pelo Código de Defesa do Consumidor.
        </p>
      </LegalSection>

      <LegalSection title="11. Lei aplicável e foro">
        <p>
          Estes Termos são regidos pelas leis do Brasil. Fica eleito o foro da comarca do
          domicílio do consumidor para dirimir eventuais controvérsias, nos termos da legislação
          aplicável.
        </p>
      </LegalSection>

      <LegalSection title="12. Alterações">
        <p>
          Podemos atualizar estes Termos periodicamente. Avisaremos sobre mudanças relevantes pelo
          aplicativo ou por e-mail. O uso continuado após as alterações significa aceitação dos
          novos termos.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
