import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { BRAND, getWhatsAppUrl } from "@/lib/core/brand";
import { LegalPage } from "@/components/site/LegalPage";

export const Route = createFileRoute("/_public/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Capricho Pizzaria" },
      {
        name: "description",
        content:
          "Como a Capricho Pizzaria coleta, usa, guarda e protege seus dados pessoais (LGPD).",
      },
    ],
  }),
  component: PrivacyPage,
});

// Apaga o que o site guardou neste navegador (carrinho, perfil, último pedido, cupom)
function forgetThisDevice() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("capricho"))
      .forEach((k) => localStorage.removeItem(k));
    toast.success("Pronto! Apagamos seus dados salvos neste aparelho.");
  } catch {
    toast.error("Não foi possível apagar. Limpe os dados do site nas configurações do navegador.");
  }
}

function PrivacyPage() {
  const requestUrl = getWhatsAppUrl(
    BRAND.whatsappNumber,
    "Olá! Quero fazer um pedido sobre meus dados pessoais (LGPD): ",
  );

  return (
    <LegalPage title="Política de Privacidade">
      <p>
        Esta política explica, de forma simples, como a <strong>{BRAND.name}</strong> trata os seus
        dados pessoais quando você usa este site, conforme a Lei Geral de Proteção de Dados (Lei nº
        13.709/2018 — LGPD).
      </p>

      <h2>1. Quem é o responsável pelos seus dados</h2>
      <p>
        {BRAND.legalName || BRAND.name}
        {BRAND.cnpj ? `, CNPJ ${BRAND.cnpj}` : ""}, {BRAND.address}, {BRAND.city} — CEP {BRAND.cep}.
        Contato: {BRAND.phone}, WhatsApp e <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>. Esse
        também é o canal do encarregado pelo tratamento de dados.
      </p>

      <h2>2. Quais dados coletamos e por quê</h2>
      <ul>
        <li>
          <strong>Nome, telefone/WhatsApp, endereço, bairro e CEP:</strong> para preparar, entregar
          e falar com você sobre o pedido. Base legal: execução de contrato (art. 7º, V).
        </li>
        <li>
          <strong>Itens, valores, forma de pagamento e troco:</strong> para cobrar corretamente e
          cumprir obrigações fiscais. Bases legais: execução de contrato e obrigação legal (art. 7º,
          V e II).
        </li>
        <li>
          <strong>Promoções no WhatsApp:</strong> só se você marcar a opção no carrinho. Base legal:
          consentimento (art. 7º, I). Você pode retirar a qualquer momento pedindo pelo WhatsApp.
        </li>
        <li>
          <strong>Endereço IP (só como código embaralhado, guardado por 1 dia):</strong> para
          impedir pedidos falsos em massa e tentativas de adivinhar cupons. Base legal: legítimo
          interesse e segurança (art. 7º, IX).
        </li>
      </ul>
      <p>
        Não pedimos CPF, dados de cartão ou documentos. Pagamentos com cartão são feitos na
        maquininha, na entrega; o PIX é feito no aplicativo do seu banco.
      </p>

      <h2>3. Com quem compartilhamos</h2>
      <ul>
        <li>
          <strong>Supabase</strong> (banco de dados, com servidores em São Paulo) e{" "}
          <strong>Vercel</strong> (hospedagem do site, com servidores que podem ficar fora do
          Brasil): processam os dados em nosso nome, com cláusulas de proteção (art. 33).
        </li>
        <li>
          <strong>WhatsApp (Meta):</strong> quando você envia o pedido ou conversa conosco por lá.
        </li>
        <li>
          <strong>ViaCEP:</strong> recebe apenas o CEP digitado, para preencher o endereço.
        </li>
        <li>Entregadores: nome, endereço e telefone necessários para a entrega.</li>
      </ul>
      <p>Não vendemos seus dados e não usamos ferramentas de rastreamento ou publicidade.</p>

      <h2>4. Por quanto tempo guardamos</h2>
      <ul>
        <li>
          Dados pessoais dos pedidos: <strong>12 meses</strong>. Depois disso, nome, telefone e
          endereço são apagados automaticamente; ficam só os valores, para a contabilidade.
        </li>
        <li>Código do IP para segurança: 1 dia.</li>
        <li>
          Dados salvos no seu navegador (carrinho, nome, telefone e endereço para agilizar o próximo
          pedido): até você apagar, pelo botão abaixo ou limpando o navegador.
        </li>
      </ul>

      <h2>5. Cookies e armazenamento no navegador</h2>
      <p>
        O site não usa cookies de rastreamento nem de publicidade. Usamos apenas o armazenamento
        local do navegador, necessário para o funcionamento (carrinho, cupom e preenchimento
        automático do seu endereço). Por serem essenciais, não precisam de consentimento.
      </p>
      <p>
        <button
          type="button"
          onClick={forgetThisDevice}
          className="rounded-full border border-border/60 bg-secondary px-4 py-2 text-xs font-semibold text-white hover:bg-secondary/80 cursor-pointer"
        >
          Apagar meus dados salvos neste aparelho
        </button>
      </p>

      <h2>6. Seus direitos</h2>
      <p>
        Você pode, a qualquer momento e sem custo: confirmar se tratamos seus dados, acessar,
        corrigir, pedir uma cópia, pedir a exclusão ou anonimização, retirar o consentimento de
        promoções e saber com quem compartilhamos (art. 18). Peça pelo{" "}
        <a href={requestUrl} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>{" "}
        ou pelo e-mail <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>, informando o telefone
        usado nos pedidos. Respondemos em até 15 dias. Você também pode reclamar à ANPD
        (gov.br/anpd).
      </p>

      <h2>7. Segurança</h2>
      <p>
        Conexão criptografada (HTTPS), acesso ao painel só para administradores autorizados com
        verificação em duas etapas, regras de acesso no banco de dados, backups e registro de
        pedidos validado no servidor. Se houver um incidente que possa trazer risco a você,
        avisaremos você e a ANPD.
      </p>

      <h2>8. Crianças</h2>
      <p>O site é destinado a maiores de 18 anos. Não coletamos dados de crianças de propósito.</p>

      <h2>9. Mudanças</h2>
      <p>
        Se esta política mudar, a data no topo será atualizada. Veja também os{" "}
        <Link to="/termos">Termos de Uso</Link>.
      </p>
    </LegalPage>
  );
}
