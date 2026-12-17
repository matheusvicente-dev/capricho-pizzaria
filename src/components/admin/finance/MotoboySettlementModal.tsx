import { useState, useMemo } from "react";
import {
  X,
  Truck,
  DollarSign,
  Calendar,
  Printer,
  MessageCircle,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Receipt,
  Phone,
  Settings,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useStoreOps, type CourierRateConfig } from "@/lib/store/store-ops";
import { buildWhatsAppDirectLink, useOrdersHistory } from "@/lib/orders";
import {
  calculateMotoboySettlement,
  DEFAULT_COURIER_RATE,
  getOrderCourierTripFee,
} from "@/lib/commerce/pricing";

type SettlementPeriod = "hoje" | "ontem" | "7dias" | "mes" | "todos";

export interface MotoboySettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCourier?: string;
}

// Só monta (e só busca os pedidos no banco) com a janela aberta
export function MotoboySettlementModal(props: MotoboySettlementModalProps) {
  return props.isOpen ? <MotoboySettlementContent {...props} /> : null;
}

function MotoboySettlementContent({
  isOpen,
  onClose,
  initialCourier,
}: MotoboySettlementModalProps) {
  const { ops, setCourierRate } = useStoreOps();

  const [selectedCourier, setSelectedCourier] = useState<string>(() => {
    return initialCourier || ops.couriers[0] || "Todos";
  });

  const [period, setPeriod] = useState<SettlementPeriod>("hoje");

  // Início do período: os pedidos dele vêm do banco (a tela de pedidos só tem os 500 últimos)
  const periodStart = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (period === "hoje") return startOfToday;
    if (period === "ontem") return new Date(startOfToday.getTime() - 86400000);
    if (period === "7dias") return new Date(startOfToday.getTime() - 6 * 86400000);
    if (period === "mes") return new Date(now.getFullYear(), now.getMonth(), 1);
    return null;
  }, [period]);
  const { orders } = useOrdersHistory(periodStart);

  // Filtra pedidos válidos atribuídos a motoboys no período
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const startOf7Days = startOfToday - 6 * 86400000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return orders.filter((o) => {
      if (o.status === "cancelado") return false;
      const courier = o.courier;
      if (!courier) return false;
      if (selectedCourier !== "Todos" && courier !== selectedCourier) return false;

      const orderTime = new Date(o.createdAt).getTime();

      if (period === "hoje") {
        return orderTime >= startOfToday;
      }
      if (period === "ontem") {
        return orderTime >= startOfYesterday && orderTime < startOfToday;
      }
      if (period === "7dias") {
        return orderTime >= startOf7Days;
      }
      if (period === "mes") {
        return orderTime >= startOfMonth;
      }
      return true; // todos
    });
  }, [orders, selectedCourier, period]);

  // Configuração atual do motoboy selecionado
  const currentCourierConfig: CourierRateConfig = useMemo(() => {
    if (selectedCourier === "Todos") {
      return { dailyRate: 0, perTripRate: 5, rateMode: "fee" };
    }
    return ops.courierRates[selectedCourier] || DEFAULT_COURIER_RATE;
  }, [selectedCourier, ops.courierRates]);

  // Cálculos financeiros do fechamento
  const stats = useMemo(
    () =>
      calculateMotoboySettlement({
        orders: filteredOrders,
        selectedCourier,
        courierRates: ops.courierRates,
        fallbackCourierConfig: currentCourierConfig,
      }),
    [filteredOrders, selectedCourier, currentCourierConfig, ops.courierRates],
  );

  // Monta texto formatado do fechamento para WhatsApp
  const buildWhatsAppText = () => {
    const periodLabel =
      period === "hoje"
        ? "Hoje"
        : period === "ontem"
          ? "Ontem"
          : period === "7dias"
            ? "Últimos 7 dias"
            : period === "mes"
              ? "Este mês"
              : "Histórico Completo";

    const lines: string[] = [
      `🛵 *FECHAMENTO DE MOTOBOY — CAPRICHO PIZZARIA*`,
      `👤 *Entregador:* ${selectedCourier}`,
      `📅 *Período:* ${periodLabel} (${new Date().toLocaleDateString("pt-BR")})`,
      `──────────────────────────────`,
      `📦 *Entregas Realizadas:* ${stats.totalDeliveries} pedidos`,
      `💵 *Diárias (${stats.daysWorked} ${stats.daysWorked === 1 ? "dia" : "dias"}):* R$ ${stats.dailyRate.toFixed(2).replace(".", ",")}`,
      `🛵 *Taxas de Corrida:* R$ ${stats.totalFeesEarned.toFixed(2).replace(".", ",")}`,
      `💰 *TOTAL A RECEBER DO TRABALHO:* R$ ${stats.totalPayableToCourier.toFixed(2).replace(".", ",")}`,
      `──────────────────────────────`,
      `📊 *VALORES COBRADOS NA ENTREGA:*`,
      `• Em Dinheiro (Espécie): R$ ${stats.cashCollected.toFixed(2).replace(".", ",")}`,
      `• Na Máquina de Cartão: R$ ${stats.cardCollected.toFixed(2).replace(".", ",")}`,
      `• Pagos via PIX: R$ ${stats.pixCollected.toFixed(2).replace(".", ",")}`,
      `• Volume Total em Pedidos: R$ ${stats.totalOrderVolume.toFixed(2).replace(".", ",")}`,
      `──────────────────────────────`,
      `⚖️ *PRESTAÇÃO DE CONTAS FINAL:*`,
    ];

    if (stats.netDifference > 0) {
      lines.push(
        `👉 *MOTOBOY DEVE REPASSAR AO CAIXA:* R$ ${stats.netDifference.toFixed(2).replace(".", ",")}`,
        `(Recebeu R$ ${stats.cashCollected.toFixed(2).replace(".", ",")} em dinheiro e desconta os R$ ${stats.totalPayableToCourier.toFixed(2).replace(".", ",")} de taxa/diária).`,
      );
    } else if (stats.netDifference < 0) {
      lines.push(
        `👉 *CAIXA DA PIZZARIA DEVE PAGAR AO MOTOBOY:* R$ ${Math.abs(stats.netDifference).toFixed(2).replace(".", ",")}`,
        `(O entregador tem R$ ${stats.totalPayableToCourier.toFixed(2).replace(".", ",")} a receber e recebeu R$ ${stats.cashCollected.toFixed(2).replace(".", ",")} em dinheiro dos clientes).`,
      );
    } else {
      lines.push(`✅ *CONTAS ZERADAS!* Nenhum valor pendente entre motoboy e pizzaria.`);
    }

    if (filteredOrders.length > 0) {
      lines.push(`──────────────────────────────`);
      lines.push(`📋 *EXTRATO DAS CORRIDAS:*`);
      filteredOrders.forEach((o, idx) => {
        const time = new Date(o.createdAt).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        });
        const cfg = (o.courier && ops.courierRates[o.courier]) || currentCourierConfig;
        const fee = getOrderCourierTripFee(o.deliveryFee, cfg);
        lines.push(
          `${idx + 1}. Pedido #${o.orderNumber} (${time}) - ${o.customerName || "Cliente"} | ${o.neighborhood || "Balcão"} | Pagamento: ${o.paymentMethod.toUpperCase()} | Valor: R$ ${o.total.toFixed(2).replace(".", ",")} (Taxa: R$ ${fee.toFixed(2).replace(".", ",")})`,
        );
      });
    }

    lines.push(`──────────────────────────────`);
    lines.push(
      `Capricho Pizzaria • Fechamento gerado em ${new Date().toLocaleTimeString("pt-BR")}`,
    );

    return lines.join("\n");
  };

  const handleSendWhatsApp = () => {
    const text = buildWhatsAppText();
    const phone = currentCourierConfig.phone || "";
    const url = buildWhatsAppDirectLink(phone, text);
    window.open(url, "_blank");
  };

  const handleCopy = () => {
    const text = buildWhatsAppText();
    navigator.clipboard.writeText(text);
    toast.success("Fechamento copiado para a área de transferência!");
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-4xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:border-none print:shadow-none print:bg-white print:text-black">
        {/* CABEÇALHO */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-gray-800 bg-gray-900/80 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Truck size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Fechamento de Caixa do Motoboy
                <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full font-semibold">
                  Acerto de Contas
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Calcule diárias, taxas por corrida, dinheiro recebido na entrega e acerte as contas
                com precisão.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* CORPO DO MODAL */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 print:p-2">
          {/* CONTROLES: SELEÇÃO DE MOTOBOY E PERÍODO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-gray-900/90 border border-gray-800/80 rounded-xl p-3 sm:p-4 print:hidden">
            {/* SELETOR DE MOTOBOY */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Entregador (Motoboy)
              </label>
              <select
                value={selectedCourier}
                onChange={(e) => setSelectedCourier(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 font-medium"
              >
                <option value="Todos">Todos os Motoboys (Visão Geral)</option>
                {ops.couriers.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* SELETOR DE PERÍODO */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Período
              </label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as SettlementPeriod)}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 font-medium"
              >
                <option value="hoje">Hoje</option>
                <option value="ontem">Ontem</option>
                <option value="7dias">Últimos 7 dias</option>
                <option value="mes">Este mês</option>
                <option value="todos">Todo o Histórico</option>
              </select>
            </div>

            {/* CONFIGURAÇÃO DE DIÁRIA DO MOTOBOY */}
            {selectedCourier !== "Todos" && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                    Diária Base (R$)
                  </label>
                  <input
                    type="number"
                    step="5"
                    min="0"
                    key={`${selectedCourier}-dailyRate`}
                    defaultValue={currentCourierConfig.dailyRate ?? 40}
                    onBlur={(e) =>
                      setCourierRate(selectedCourier, {
                        dailyRate: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                    placeholder="Ex: 40.00"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                    Repasse por Corrida
                  </label>
                  <div className="flex gap-1">
                    <select
                      value={currentCourierConfig.rateMode || "fee"}
                      onChange={(e) =>
                        setCourierRate(selectedCourier, {
                          rateMode: e.target.value as "fixed" | "fee",
                        })
                      }
                      className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-2 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="fee">Taxa do Pedido (Frete)</option>
                      <option value="fixed">Valor Fixo</option>
                    </select>
                    {currentCourierConfig.rateMode === "fixed" && (
                      <input
                        type="number"
                        step="1"
                        min="0"
                        key={`${selectedCourier}-perTripRate`}
                        defaultValue={currentCourierConfig.perTripRate ?? 5}
                        onBlur={(e) =>
                          setCourierRate(selectedCourier, {
                            perTripRate: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-16 bg-gray-950 border border-gray-800 rounded-lg px-2 py-2 text-xs text-white focus:outline-none focus:border-purple-500 text-center"
                        placeholder="R$"
                      />
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* CARDS DE RESUMO FINANCEIRO */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:grid-cols-4">
            <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-3 sm:p-4 print:border-black print:bg-white">
              <span className="text-[11px] font-medium text-gray-400 print:text-gray-700">
                Entregas Feitas
              </span>
              <p className="text-xl sm:text-2xl font-bold text-white mt-1 print:text-black">
                {stats.totalDeliveries}
              </p>
              <span className="text-[10px] text-purple-400">pedidos entregues</span>
            </div>

            <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-3 sm:p-4 print:border-black print:bg-white">
              <span className="text-[11px] font-medium text-gray-400 print:text-gray-700">
                Total a Pagar ao Motoboy
              </span>
              <p className="text-xl sm:text-2xl font-bold text-emerald-400 mt-1 print:text-black">
                R$ {stats.totalPayableToCourier.toFixed(2).replace(".", ",")}
              </p>
              <span className="text-[10px] text-gray-400 print:text-gray-600">
                {stats.daysWorked > 1 ? `${stats.daysWorked} diárias` : "Diária"} (R${" "}
                {stats.dailyRate.toFixed(2).replace(".", ",")}) + Taxas
              </span>
            </div>

            <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-3 sm:p-4 print:border-black print:bg-white">
              <span className="text-[11px] font-medium text-gray-400 print:text-gray-700">
                Dinheiro com o Motoboy
              </span>
              <p className="text-xl sm:text-2xl font-bold text-amber-400 mt-1 print:text-black">
                R$ {stats.cashCollected.toFixed(2).replace(".", ",")}
              </p>
              <span className="text-[10px] text-amber-400/80">cobrado na porta dos clientes</span>
            </div>

            <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-3 sm:p-4 print:border-black print:bg-white">
              <span className="text-[11px] font-medium text-gray-400 print:text-gray-700">
                Volume Total Entregue
              </span>
              <p className="text-xl sm:text-2xl font-bold text-blue-400 mt-1 print:text-black">
                R$ {stats.totalOrderVolume.toFixed(2).replace(".", ",")}
              </p>
              <span className="text-[10px] text-gray-400 print:text-gray-600">
                Cartão: R$ {stats.cardCollected.toFixed(2).replace(".", ",")} | PIX: R${" "}
                {stats.pixCollected.toFixed(2).replace(".", ",")}
              </span>
            </div>
          </div>

          {/* DESTAQUE PRINCIPAL: PRESTAÇÃO DE CONTAS FINAL */}
          <div
            className={`rounded-2xl border p-4 sm:p-5 transition-all ${
              stats.netDifference > 0
                ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
                : stats.netDifference < 0
                  ? "bg-purple-500/10 border-purple-500/30 text-purple-200"
                  : "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider block opacity-80">
                  Resultado do Acerto de Contas
                </span>
                <h3 className="text-xl sm:text-2xl font-black mt-1 flex items-center gap-2">
                  {stats.netDifference > 0 ? (
                    <>
                      <span>👉 MOTOBOY DEVE ENTREGAR AO CAIXA:</span>
                      <span className="text-amber-400 underline decoration-amber-400/40">
                        R$ {stats.netDifference.toFixed(2).replace(".", ",")}
                      </span>
                    </>
                  ) : stats.netDifference < 0 ? (
                    <>
                      <span>👉 LOJA DEVE PAGAR AO MOTOBOY:</span>
                      <span className="text-purple-300 underline decoration-purple-400/40">
                        R$ {Math.abs(stats.netDifference).toFixed(2).replace(".", ",")}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={24} className="text-emerald-400" />
                      <span>CONTAS ZERADAS! NENHUM VALOR PENDENTE</span>
                    </>
                  )}
                </h3>
                <p className="text-xs mt-2 opacity-90 max-w-2xl leading-relaxed">
                  {stats.netDifference > 0
                    ? `O motoboy arrecadou R$ ${stats.cashCollected.toFixed(2).replace(".", ",")} em dinheiro vivo na porta dos clientes. Após abater a sua remuneração de R$ ${stats.totalPayableToCourier.toFixed(2).replace(".", ",")} (diária + taxas), resta repassar R$ ${stats.netDifference.toFixed(2).replace(".", ",")} ao caixa da pizzaria.`
                    : stats.netDifference < 0
                      ? `O motoboy tem direito a R$ ${stats.totalPayableToCourier.toFixed(2).replace(".", ",")} pelo turno. Como arrecadou apenas R$ ${stats.cashCollected.toFixed(2).replace(".", ",")} em espécie, a pizzaria deve repassar a diferença de R$ ${Math.abs(stats.netDifference).toFixed(2).replace(".", ",")} a ele.`
                      : "O valor recebido em dinheiro pelo entregador é idêntico à sua remuneração total."}
                </p>
              </div>

              {/* ATALHO RÁPIDO WHATSAPP */}
              <div className="flex sm:flex-col gap-2 shrink-0 print:hidden">
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-emerald-900/30 cursor-pointer"
                >
                  <MessageCircle size={15} />
                  Enviar no WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer border border-gray-700"
                >
                  <Copy size={13} />
                  Copiar Texto
                </button>
              </div>
            </div>
          </div>

          {/* EXTRATO DAS ENTREGAS */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                <Receipt size={14} className="text-purple-400" /> Extrato Detalhado de Corridas (
                {filteredOrders.length})
              </h4>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="text-center py-8 bg-gray-900/40 rounded-xl border border-gray-800 text-gray-500 text-xs">
                Nenhuma corrida encontrada para o entregador e período selecionados.
              </div>
            ) : (
              <div className="overflow-x-auto border border-gray-800 rounded-xl print:border-black">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-900/90 text-gray-400 border-b border-gray-800 print:bg-gray-100 print:text-black">
                      <th className="py-2.5 px-3">Pedido</th>
                      <th className="py-2.5 px-3">Horário</th>
                      <th className="py-2.5 px-3">Cliente / Bairro</th>
                      <th className="py-2.5 px-3 text-center">Pagamento</th>
                      <th className="py-2.5 px-3 text-right">Valor Pedido</th>
                      <th className="py-2.5 px-3 text-right">Taxa Repassada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/60 print:divide-gray-300">
                    {filteredOrders.map((order) => {
                      const time = new Date(order.createdAt).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      const cfg =
                        (order.courier && ops.courierRates[order.courier]) || currentCourierConfig;
                      const feeEarned = getOrderCourierTripFee(order.deliveryFee, cfg);

                      const pMethod = (order.paymentMethod || "").toLowerCase();
                      const isCash = pMethod.includes("dinheiro");
                      const isCard =
                        pMethod.includes("cart") ||
                        pMethod.includes("crédito") ||
                        pMethod.includes("débito");

                      return (
                        <tr
                          key={order.id}
                          className="hover:bg-gray-900/50 print:hover:bg-transparent"
                        >
                          <td className="py-2 px-3 font-bold text-white print:text-black">
                            #{order.orderNumber}
                          </td>
                          <td className="py-2 px-3 text-gray-400 print:text-black">{time}</td>
                          <td className="py-2 px-3">
                            <span className="font-semibold text-gray-200 block print:text-black">
                              {order.customerName || "Cliente"}
                            </span>
                            <span className="text-[10px] text-gray-400 print:text-gray-700">
                              {order.neighborhood || order.address || "Endereço não informado"}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                isCash
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 print:border-black print:text-black"
                                  : isCard
                                    ? "bg-purple-500/20 text-purple-300 border border-purple-500/30 print:border-black print:text-black"
                                    : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 print:border-black print:text-black"
                              }`}
                            >
                              {order.paymentMethod}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-medium text-gray-200 print:text-black">
                            R$ {order.total.toFixed(2).replace(".", ",")}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-emerald-400 print:text-black">
                            R$ {feeEarned.toFixed(2).replace(".", ",")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ÁREA DE ASSINATURA PARA IMPRESSÃO */}
          <div className="hidden print:block pt-12 space-y-8 text-black">
            <div className="grid grid-cols-2 gap-8 text-center text-xs">
              <div>
                <div className="border-t border-black pt-2 font-bold">{selectedCourier}</div>
                <div className="text-[10px] text-gray-600">Assinatura do Entregador</div>
              </div>
              <div>
                <div className="border-t border-black pt-2 font-bold">Capricho Pizzaria</div>
                <div className="text-[10px] text-gray-600">Visto da Gerência / Caixa</div>
              </div>
            </div>
          </div>
        </div>

        {/* RODAPÉ COM AÇÕES */}
        <div className="p-4 border-t border-gray-800 bg-gray-900/90 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="text-xs text-gray-400">
            Dica: você pode imprimir uma via física de acerto ou enviar o extrato completo direto no
            WhatsApp do motoboy.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold px-4 py-2 rounded-xl text-xs transition-colors border border-gray-700"
            >
              <Printer size={14} /> Imprimir Recibo
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl text-xs transition-colors"
            >
              Concluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
