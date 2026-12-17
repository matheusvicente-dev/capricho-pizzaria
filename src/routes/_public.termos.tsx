import { createFileRoute, Link } from "@tanstack/react-router";
import { BRAND } from "@/lib/core/brand";
import { LegalPage } from "@/components/site/LegalPage";

export const Route = createFileRoute("/_public/termos")({
  head: () => ({
    meta: [
      { title: "Termos de Uso — Capricho Pizzaria" },
      { name: "description", content: "Regras para fazer pedidos no site da Capricho Pizzaria." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Termos de Uso">
      <p>
        Estes termos valem para quem faz pedidos pelo site da <strong>{BRAND.name}</strong>
        {BRAND.cnpj ? ` (CNPJ ${BRAND.cnpj})` : ""}, {BRAND.address}, {BRAND.city}. Ao concluir um
        pedido, você concorda com eles e com a{" "}
        <Link to="/privacidade">Política de Privacidade</Link>.
      </p>

      <h2>1. Pedidos</h2>
      <ul>
        <li>
          O pedido só é aceito com a loja aberta. O número do pedido e o link de acompanhamento
          aparecem na tela e na mensagem do WhatsApp.
        </li>
        <li>
          Preços, promoções e taxas são conferidos pelo nosso sistema na hora do envio. Se algo
          mudou desde que você montou o carrinho, avisamos antes de registrar.
        </li>
        <li>Fotos são ilustrativas.</li>
      </ul>

      <h2>2. Preços, taxas e cupons</h2>
      <ul>
        <li>
          O total mostrado no carrinho já inclui adicionais, borda, desconto e a taxa de entrega do
          seu bairro. Não há cobranças escondidas.
        </li>
        <li>
          Cupons têm regras próprias (validade, valor mínimo e limite de uso por telefone) e não são
          cumulativos.
        </li>
      </ul>

      <h2>3. Pagamento</h2>
      <p>
        PIX (pelo app do seu banco), cartão na maquininha ou dinheiro, na entrega ou retirada. Não
        pedimos dados de cartão pelo site.
      </p>

      <h2>4. Entrega, atraso e cancelamento</h2>
      <ul>
        <li>O tempo de entrega é uma estimativa e pode variar com o movimento e o clima.</li>
        <li>
          Para cancelar ou alterar, fale conosco pelo WhatsApp {BRAND.phone} o quanto antes. Depois
          que a pizza entra no forno, o cancelamento pode não ser possível.
        </li>
        <li>
          Se o pedido chegar errado ou com problema, avise em até 2 horas: refazemos o item ou
          devolvemos o valor pago, pelo mesmo meio de pagamento (Código de Defesa do Consumidor).
        </li>
        <li>
          Por ser alimento perecível preparado sob encomenda, o direito de arrependimento de 7 dias
          (art. 49 do CDC) não se aplica a pedidos já preparados.
        </li>
      </ul>

      <h2>5. Uso correto do site</h2>
      <p>
        É proibido enviar pedidos falsos, tentar alterar preços ou explorar falhas do site. Pedidos
        assim são cancelados e podem ser comunicados às autoridades.
      </p>

      <h2>6. Contato</h2>
      <p>
        WhatsApp e telefone {BRAND.phone} · <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
        Estes termos seguem as leis brasileiras, incluindo o Código de Defesa do Consumidor.
      </p>
    </LegalPage>
  );
}
