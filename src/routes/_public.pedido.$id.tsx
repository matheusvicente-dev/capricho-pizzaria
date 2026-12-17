import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useOrderTracking, type OrderStatus } from "@/lib/orders";
import { useStoreSettings } from "@/data/queries";
import { getWhatsAppUrl } from "@/lib/core/brand";
import { isOpaqueOrderId } from "@/lib/core/security";
import {
  Clock,
  Flame,
  Bike,
  CheckCircle2,
  XCircle,
  ShoppingBag,
  MapPin,
  CreditCard,
  MessageCircle,
  Search,
  ChevronLeft,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { PixQrCodeBox } from "@/components/site/PixQrCodeBox";

export const Route = createFileRoute("/_public/pedido/$id")({
  component: OrderTrackingPage,
  head: () => ({
    meta: [
      { title: "Acompanhar Pedido — Capricho Pizzaria" },
      {
        name: "description",
        content: "Acompanhe o status do seu pedido em tempo real na Capricho Pizzaria.",
      },
    ],
  }),
});

const STATUS_STEPS: {
  key: OrderStatus;
  title: string;
  pickupTitle?: string;
  desc: string;
  pickupDesc?: string;
  icon: typeof Clock;
}[] = [
  {
    key: "recebido",
    title: "Pedido Recebido",
    desc: "Seu pedido entrou na fila e já foi enviado para a cozinha.",
    icon: Clock,
  },
  {
    key: "preparando",
    title: "No Forno / Preparando",
    desc: "Nossos pizzaiolos estão preparando sua pizza com todo capricho!",
    icon: Flame,
  },
  {
    key: "pronto",
    title: "Pedido Pronto (Aguardando Motoboy)",
    pickupTitle: "Pronto para Retirada no Balcão",
    desc: "Sua pizza já saiu do forno e está pronta aguardando o motoboy sair para entrega!",
    pickupDesc: "Seu pedido já está pronto e quentinho esperando por você no balcão!",
    icon: ShoppingBag,
  },
  {
    key: "em_entrega",
    title: "Saiu para Entrega",
    pickupTitle: "Pronto no Balcão",
    desc: "Nosso entregador já saiu com o seu pedido! Fique atento(a).",
    pickupDesc: "Seu pedido está quentinho esperando por você no balcão!",
    icon: Bike,
  },
  {
    key: "entregue",
    title: "Pedido Concluído",
    desc: "Pedido entregue! Bom apetite e obrigado pela preferência.",
    icon: CheckCircle2,
  },
];

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case "recebido":
      return 0;
    case "preparando":
      return 1;
    case "pronto":
      return 2;
    case "em_entrega":
      return 3;
    case "entregue":
      return 4;
    case "cancelado":
      return -1;
  }
}

function OrderTrackingPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { order, loading } = useOrderTracking(id);
  const { data: settings } = useStoreSettings();
  const [searchInput, setSearchInput] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const raw = searchInput.trim();
      const match = raw.match(/ord_[a-zA-Z0-9_-]{8,64}/);
      const code = match ? match[0] : raw;
      if (!isOpaqueOrderId(code)) {
        toast.warning(
          "Cole o código de rastreio (ex: ord_...) ou o link completo enviado no WhatsApp.",
        );
        return;
      }
      navigate({ to: "/pedido/$id", params: { id: code } });
    },
    [searchInput, navigate],
  );

  const handleCopyLink = useCallback(() => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success("Link de rastreio copiado!");
    setTimeout(() => setCopied(false), 2500);
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-6 pb-24 pt-36 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-accent border-t-transparent" />
        <p className="mt-4 font-display text-2xl text-muted-foreground">
          Localizando pedido #{id}...
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-6 pb-24 pt-36 text-center">
        <div className="glass rounded-3xl p-8 md:p-10 border border-border/60">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10 text-red-400">
            <Search size={28} />
          </div>
          <h1 className="mt-4 font-display text-3xl">Pedido não localizado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Por privacidade, o acompanhamento funciona apenas pelo link ou código de rastreio
            enviado no WhatsApp ao concluir o pedido.
          </p>

          <form onSubmit={handleSearch} className="mt-6 flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cole o código (ord_...) ou link de rastreio"
              className="flex-1 rounded-xl border border-border/60 bg-background/60 px-4 py-3 text-sm focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90 transition-opacity"
            >
              Buscar
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-border/40 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:border-accent"
            >
              <ChevronLeft size={14} /> Voltar ao Cardápio
            </Link>
            <a
              href={getWhatsAppUrl(
                settings?.whatsapp_number,
                `Olá! Gostaria de saber o status do meu pedido #${id}.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black"
            >
              <MessageCircle size={14} /> Falar no WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = getStepIndex(order.status);
  const isPickup = order.deliveryType === "pickup";

  return (
    <div className="mx-auto max-w-3xl px-6 pb-24 pt-32">
      {/* Topo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
          >
            <ChevronLeft size={14} /> Voltar ao Cardápio
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="font-display text-3xl md:text-4xl">
              Pedido <span className="text-accent">#{order.orderNumber}</span>
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/15 border border-green-500/30 px-3 py-1 text-[11px] font-semibold text-green-400">
              <span className="h-2 w-2 rounded-full bg-green-400 animate-ping" />
              Ao Vivo
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Realizado em {new Date(order.createdAt).toLocaleDateString("pt-BR")} às{" "}
            {new Date(order.createdAt).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        <button
          onClick={handleCopyLink}
          className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-secondary/40 px-4 py-2 text-xs font-semibold hover:border-accent transition-colors"
        >
          {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
          {copied ? "Link Copiado!" : "Copiar Link de Rastreio"}
        </button>
      </div>

      {/* Linha do Tempo de Status */}
      <div className="mt-8 glass rounded-3xl p-6 md:p-8 border border-border/60">
        {order.status === "cancelado" ? (
          <div className="flex flex-col items-center text-center py-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20 text-red-400">
              <XCircle size={36} />
            </div>
            <h2 className="mt-4 font-display text-2xl text-red-400">Pedido Cancelado</h2>
            <p className="mt-2 text-sm text-muted-foreground max-w-md">
              Este pedido foi cancelado. Caso tenha qualquer dúvida, entre em contato com a nossa
              equipe pelo WhatsApp.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent flex items-center gap-1.5">
                <Sparkles size={14} /> Status em Tempo Real
              </p>
              <span className="text-xs text-muted-foreground">
                {isPickup ? "Modalidade: Retirada no Balcão" : "Modalidade: Delivery"}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {STATUS_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isCompleted = idx <= currentStep;
                const isCurrent = idx === currentStep;
                const displayTitle = isPickup && step.pickupTitle ? step.pickupTitle : step.title;
                const displayDesc = isPickup && step.pickupDesc ? step.pickupDesc : step.desc;

                return (
                  <div
                    key={step.key}
                    className={`relative rounded-2xl p-4 border transition-all ${
                      isCurrent
                        ? "border-accent bg-accent/15 shadow-lg shadow-accent/10"
                        : isCompleted
                          ? "border-green-500/40 bg-green-500/5"
                          : "border-border/40 bg-background/30 opacity-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isCurrent
                            ? "bg-accent text-accent-foreground animate-pulse"
                            : isCompleted
                              ? "bg-green-500/20 text-green-400"
                              : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Etapa {idx + 1}
                        </span>
                        <h3 className="font-semibold text-sm leading-tight">{displayTitle}</h3>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                      {displayDesc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Detalhes do Pedido */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Itens */}
        <div className="glass rounded-2xl p-6 border border-border/60">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2 mb-4">
            <ShoppingBag size={15} /> Itens do Pedido
          </h3>
          <div className="space-y-3 divide-y divide-border/40">
            {order.items.map((item, idx) => (
              <div key={idx} className="pt-3 first:pt-0 flex justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold">
                    {item.qty}x {item.name}{" "}
                    {item.size && item.size !== "unica" && (
                      <span className="text-xs font-normal text-muted-foreground capitalize">
                        ({item.size})
                      </span>
                    )}
                  </p>
                  {item.adicionais && item.adicionais.length > 0 && (
                    <p className="text-xs text-accent mt-0.5">
                      + {item.adicionais.map((a) => a.name).join(", ")}
                    </p>
                  )}
                  {item.obs && (
                    <p className="text-xs text-muted-foreground italic mt-0.5">Obs: {item.obs}</p>
                  )}
                </div>
                <span className="font-semibold shrink-0">
                  R$ {(item.price * item.qty).toFixed(2).replace(".", ",")}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-border/60 space-y-1.5 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>R$ {order.subtotal.toFixed(2).replace(".", ",")}</span>
            </div>
            {order.discount && order.discount > 0 ? (
              <div className="flex justify-between text-green-400 font-medium">
                <span>Desconto {order.couponCode ? `(${order.couponCode})` : ""}</span>
                <span>- R$ {order.discount.toFixed(2).replace(".", ",")}</span>
              </div>
            ) : null}
            {order.deliveryType === "delivery" && (
              <div className="flex justify-between text-muted-foreground">
                <span>Taxa de Entrega</span>
                <span>R$ {order.deliveryFee.toFixed(2).replace(".", ",")}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold pt-2 border-t border-border/40">
              <span>Total</span>
              <span className="text-accent">R$ {order.total.toFixed(2).replace(".", ",")}</span>
            </div>
          </div>
        </div>

        {/* Entrega & Pagamento */}
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6 border border-border/60">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2 mb-3">
              <MapPin size={15} /> {isPickup ? "Dados para Retirada" : "Endereço de Entrega"}
            </h3>
            <p className="text-sm font-semibold">{order.customerName || "Cliente"}</p>
            {order.customerPhone && (
              <p className="text-xs text-muted-foreground mt-0.5">{order.customerPhone}</p>
            )}
            {isPickup ? (
              <p className="mt-3 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                Pedido para retirada diretamente no balcão da Pizzaria Capricho.
              </p>
            ) : (
              <div className="mt-3 text-xs text-muted-foreground space-y-1">
                <p className="text-foreground font-medium">{order.address}</p>
                {order.neighborhood && <p>Bairro: {order.neighborhood}</p>}
              </div>
            )}
          </div>

          <div className="glass rounded-2xl p-6 border border-border/60">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2 mb-3">
              <CreditCard size={15} /> Pagamento e Suporte
            </h3>
            <p className="text-sm">
              Forma escolhida:{" "}
              <span className="font-bold uppercase text-foreground">{order.paymentMethod}</span>
            </p>
            {order.changeFor && (
              <p className="text-xs text-muted-foreground mt-1">
                Troco solicitado para: R$ {order.changeFor}
              </p>
            )}

            {order.paymentMethod.toLowerCase() === "pix" &&
              order.status !== "entregue" &&
              order.status !== "cancelado" && (
                <div className="mt-4">
                  <PixQrCodeBox
                    amount={order.total}
                    orderNumber={order.orderNumber}
                    settings={settings}
                    compact
                  />
                </div>
              )}

            <a
              href={getWhatsAppUrl(
                settings?.whatsapp_number,
                `Olá! Estou acompanhando meu Pedido #${order.orderNumber} pelo site e gostaria de falar com o atendimento.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-xs font-bold uppercase tracking-wider text-black hover:opacity-95 transition-opacity"
            >
              <MessageCircle size={16} /> Falar com a Pizzaria no WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
