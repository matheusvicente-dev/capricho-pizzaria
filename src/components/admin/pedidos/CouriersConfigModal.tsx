import { useState } from "react";
import { Clock, DollarSign, Trash2, Truck, X } from "lucide-react";
import type { OrderRecord } from "@/lib/orders";
import type { ShowToastFn } from "./shared";

export interface CouriersConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  couriers: string[];
  orders: OrderRecord[];
  deliveryTimeEstimate: string;
  pickupTimeEstimate: string;
  onUpdateTimeEstimates: (delivery: string, pickup: string) => void;
  onAddCourier: (name: string) => void;
  onRemoveCourier: (name: string) => void;
  onOpenSettlement: (courier?: string) => void;
  showToast: ShowToastFn;
}

export function CouriersConfigModal(props: CouriersConfigModalProps) {
  if (!props.isOpen) return null;
  return <CouriersConfigModalContent {...props} />;
}

function CouriersConfigModalContent({
  onClose,
  couriers,
  orders,
  deliveryTimeEstimate,
  pickupTimeEstimate,
  onUpdateTimeEstimates,
  onAddCourier,
  onRemoveCourier,
  onOpenSettlement,
  showToast,
}: CouriersConfigModalProps) {
  const [newCourierName, setNewCourierName] = useState("");
  const [deliveryEstInput, setDeliveryEstInput] = useState(deliveryTimeEstimate);
  const [pickupEstInput, setPickupEstInput] = useState(pickupTimeEstimate);

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Truck className="text-purple-400" size={20} /> Central de Entregadores & Tempo na
              Loja
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Configure a estimativa de tempo exibida no topo do site e acompanhe as entregas e
              taxas por motoboy.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-900"
          >
            <X size={20} />
          </button>
        </div>

        {/* 1. ESTIMATIVA DE TEMPO NO TOPO DO CARDÁPIO */}
        <div className="bg-gray-900/90 border border-gray-800 rounded-xl p-4 mb-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-3 flex items-center gap-1.5">
            <Clock size={14} /> Estimativa de Tempo Ao Vivo (Exibida no Topo do Cardápio)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                🛵 Tempo de Entrega (Delivery)
              </label>
              <input
                type="text"
                value={deliveryEstInput}
                onChange={(e) => setDeliveryEstInput(e.target.value)}
                placeholder="Ex: 35–50 min"
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                🏪 Tempo de Retirada (Balcão)
              </label>
              <input
                type="text"
                value={pickupEstInput}
                onChange={(e) => setPickupEstInput(e.target.value)}
                placeholder="Ex: 20 min"
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onUpdateTimeEstimates(deliveryEstInput || "35–50 min", pickupEstInput || "20 min");
                showToast(
                  "Tempo Estimado Atualizado!",
                  "Os novos prazos já estão visíveis no topo da loja para os clientes.",
                );
              }}
              className="bg-amber-600 hover:bg-amber-500 text-white font-semibold px-4 py-1.5 rounded-lg text-xs transition-colors"
            >
              Salvar Tempo na Loja
            </button>
          </div>
        </div>

        {/* 2. CADASTRO E RESUMO DE TAXAS POR MOTOBOY */}
        <div className="bg-gray-900/90 border border-gray-800 rounded-xl p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
              <Truck size={14} /> Entregadores (Motoboys) & Acerto de Taxas de Entrega
            </h3>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettlement(undefined);
              }}
              className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors shadow-sm cursor-pointer"
            >
              <DollarSign size={13} /> Abrir Fechamento de Caixa do Motoboy
            </button>
          </div>

          {/* ADICIONAR NOVO MOTOBOY */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newCourierName}
              onChange={(e) => setNewCourierName(e.target.value)}
              placeholder="Nome do entregador (ex: Lucas - Moto 4)..."
              className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            />
            <button
              type="button"
              onClick={() => {
                const trimmed = newCourierName.trim();
                if (!trimmed) return;
                onAddCourier(trimmed);
                setNewCourierName("");
                showToast("Motoboy cadastrado!", `${trimmed} já aparece nos cards de pedido.`);
              }}
              className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-4 py-2 rounded-lg text-xs transition-colors shrink-0"
            >
              + Adicionar Motoboy
            </button>
          </div>

          {/* TABELA DE ACERTO DE MOTOBOYS */}
          <div className="overflow-x-auto border border-gray-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-950 text-gray-400 border-b border-gray-800">
                  <th className="py-2.5 px-3">Motoboy</th>
                  <th className="py-2.5 px-3 text-center">Entregas Vinculadas</th>
                  <th className="py-2.5 px-3 text-right">Total das Taxas (Frete)</th>
                  <th className="py-2.5 px-3 text-right">Volume em Pedidos</th>
                  <th className="py-2.5 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/70">
                {couriers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 px-3 text-center text-gray-500">
                      Nenhum entregador cadastrado ainda. Adicione acima para vincular nos pedidos.
                    </td>
                  </tr>
                ) : (
                  couriers.map((courier) => {
                    const assignedOrders = orders.filter(
                      (o) => o.status !== "cancelado" && o.courier === courier,
                    );
                    const totalFees = assignedOrders.reduce(
                      (acc, o) => acc + (o.deliveryFee || 0),
                      0,
                    );
                    const totalVolume = assignedOrders.reduce((acc, o) => acc + (o.total || 0), 0);
                    return (
                      <tr key={courier} className="hover:bg-gray-950/60">
                        <td className="py-2.5 px-3 font-semibold text-white">{courier}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full font-bold">
                            {assignedOrders.length}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-400">
                          R$ {totalFees.toFixed(2).replace(".", ",")}
                        </td>
                        <td className="py-2.5 px-3 text-right text-gray-300">
                          R$ {totalVolume.toFixed(2).replace(".", ",")}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenSettlement(courier);
                              }}
                              className="text-emerald-400 hover:text-emerald-300 p-1 rounded hover:bg-emerald-950/40 cursor-pointer"
                              title="Abrir fechamento deste motoboy"
                            >
                              <DollarSign size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveCourier(courier)}
                              className="text-rose-400 hover:text-rose-300 p-1 rounded hover:bg-rose-950/40 cursor-pointer"
                              title="Remover entregador"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
