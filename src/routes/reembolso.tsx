import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/site/LegalPage";

export const Route = createFileRoute("/reembolso")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Política de Reembolso — Contiva" },
      { name: "description", content: "Política de reembolso da plataforma Contiva." },
      { property: "og:title", content: "Política de Reembolso — Contiva" },
      { property: "og:description", content: "Política de reembolso da plataforma Contiva." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReembolsoPage,
});

function ReembolsoPage() {
  return (
    <LegalPage title="Política de Reembolso" updated="14 de novembro de 2026">
      <LegalSection title="Garantia de 30 dias">
        <p>
          Oferecemos garantia de reembolso de <strong>30 dias</strong>. Se você não ficar
          satisfeito com o Contiva, pode pedir o reembolso integral em até 30 dias a contar da data
          da compra, sem precisar justificar.
        </p>
      </LegalSection>

      <LegalSection title="Como pedir">
        <p>
          Os reembolsos são processados pelo nosso parceiro de pagamentos, a Paddle. Para
          solicitar, acesse{" "}
          <a href="https://paddle.net" target="_blank" rel="noreferrer" className="text-primary underline">
            paddle.net
          </a>{" "}
          e informe o e-mail usado na compra, ou fale com a gente pelo e-mail de suporte informado
          no aplicativo que encaminhamos o pedido para você.
        </p>
      </LegalSection>

      <LegalSection title="Renovações">
        <p>
          Assinaturas se renovam automaticamente. Se você não queria renovar, também pode pedir
          reembolso da renovação dentro do prazo de 30 dias. Para evitar a próxima cobrança,
          cancele a assinatura antes da data de renovação pelo botão "Minha assinatura" no
          aplicativo.
        </p>
      </LegalSection>

      <LegalSection title="Prazo de devolução">
        <p>
          Depois de aprovado, o valor é devolvido pelo mesmo meio de pagamento usado na compra. O
          prazo para aparecer na sua fatura ou conta depende da operadora do cartão ou do banco,
          geralmente entre 5 e 10 dias úteis.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
