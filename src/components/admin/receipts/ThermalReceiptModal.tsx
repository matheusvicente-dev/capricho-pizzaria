import { useState } from "react";
import { Printer } from "lucide-react";
import type { OrderRecord } from "@/lib/orders";

export interface ThermalReceiptModalProps {
  order: OrderRecord | null;
  onClose: () => void;
}

export function ThermalReceiptModal({ order, onClose }: ThermalReceiptModalProps) {
  const [paperWidth, setPaperWidth] = useState<"80mm" | "58mm">("80mm");

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div
        id="thermal-receipt-printable"
        style={
          {
            "--receipt-width": paperWidth === "58mm" ? "54mm" : "76mm",
          } as React.CSSProperties
        }
        className={`bg-white text-black rounded-xl w-full p-6 shadow-2xl print:m-0 print:p-0 font-mono text-xs transition-all ${
          paperWidth === "58mm" ? "max-w-[260px]" : "max-w-sm"
        }`}
      >
        {/* Seletor de largura da bobina térmica (Oculto na impressão) */}
        <div className="no-print mb-4 pb-3 border-b border-gray-200 flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase text-gray-500">Bobina:</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPaperWidth("80mm")}
              className={`px-2.5 py-1 rounded text-[10px] font-bold transition-colors ${
                paperWidth === "80mm"
                  ? "bg-black text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              80mm (Padrão)
            </button>
            <button
              type="button"
              onClick={() => setPaperWidth("58mm")}
              className={`px-2.5 py-1 rounded text-[10px] font-bold transition-colors ${
                paperWidth === "58mm"
                  ? "bg-black text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              58mm (Compacta)
            </button>
          </div>
        </div>

        {/* Cabeçalho do Cupom */}
        <div className="text-center pb-3 border-b-2 border-dashed border-black mb-3">
          <h2 className="text-base font-black tracking-wider uppercase">PIZZARIA CAPRICHO</h2>
          <p className="text-[10px] text-gray-700">Comanda de Produção / Entrega</p>
          <p className="text-sm font-black mt-1 border border-black py-0.5">
            PEDIDO #{order.orderNumber}
          </p>
          <p className="text-[10px] text-gray-700 mt-1">
            {new Date(order.createdAt).toLocaleDateString("pt-BR")} às{" "}
            {new Date(order.createdAt).toLocaleTimeString("pt-BR")}
          </p>
        </div>

        {/* Dados do Cliente */}
        <div className="pb-3 border-b border-dashed border-black mb-3 space-y-0.5">
          <p>
            <strong>CLIENTE:</strong> {order.customerName || "Cliente"}
          </p>
          {order.customerPhone && (
            <p>
              <strong>TEL:</strong> {order.customerPhone}
            </p>
          )}
          <p className="font-black">
            TIPO:{" "}
            {order.deliveryType === "delivery" ? ">> DELIVERY <<" : ">> RETIRADA NO BALCÃO <<"}
          </p>
          {order.deliveryType === "delivery" && order.address && (
            <div className="mt-1 pt-1 border-t border-gray-300">
              <p>
                <strong>ENDEREÇO:</strong> {order.address}
              </p>
              {order.neighborhood && (
                <p>
                  <strong>BAIRRO:</strong> {order.neighborhood}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Lista de Itens */}
        <div className="pb-3 border-b-2 border-dashed border-black mb-3 space-y-2">
          <p className="font-black text-[11px] pb-1 border-b border-black">ITENS DO PEDIDO:</p>
          {order.items.map((it, idx) => (
            <div key={idx} className="flex justify-between items-start gap-2">
              <div>
                <span className="font-black mr-1">{it.qty}x</span>
                <span className="font-bold">{it.name}</span>
                {it.size && it.size !== "unica" && (
                  <span className="text-[10px] uppercase"> ({it.size})</span>
                )}
                {it.adicionais && it.adicionais.length > 0 && (
                  <p className="text-[10px] font-semibold">
                    + {it.adicionais.map((a) => a.name).join(", ")}
                  </p>
                )}
                {it.obs && (
                  <p className="text-[11px] font-black uppercase bg-gray-100 border-l-2 border-black pl-1 mt-0.5">
                    ATENÇÃO: {it.obs}
                  </p>
                )}
              </div>
              <span className="font-bold shrink-0">
                R$ {(it.qty * it.price).toFixed(2).replace(".", ",")}
              </span>
            </div>
          ))}
          {order.notes && (
            <p className="text-[11px] font-black uppercase pt-1 border-t border-black">
              OBS GERAL: {order.notes}
            </p>
          )}
        </div>

        {/* Totais e Pagamento */}
        <div className="space-y-1 pb-3 border-b-2 border-dashed border-black mb-3">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>R$ {order.subtotal.toFixed(2).replace(".", ",")}</span>
          </div>
          {order.discount && order.discount > 0 ? (
            <div className="flex justify-between font-bold">
              <span>Desconto {order.couponCode ? `(${order.couponCode})` : ""}:</span>
              <span>- R$ {order.discount.toFixed(2).replace(".", ",")}</span>
            </div>
          ) : null}
          {order.deliveryType === "delivery" && (
            <div className="flex justify-between">
              <span>Taxa de Entrega:</span>
              <span>R$ {order.deliveryFee.toFixed(2).replace(".", ",")}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-black pt-1 border-t border-black">
            <span>TOTAL:</span>
            <span>R$ {order.total.toFixed(2).replace(".", ",")}</span>
          </div>
          <div className="flex justify-between pt-1 text-[11px]">
            <span>PAGAMENTO:</span>
            <span className="font-black uppercase">{order.paymentMethod}</span>
          </div>
          {order.changeFor && (
            <div className="flex justify-between text-[11px] font-black">
              <span>LEVAR TROCO PARA:</span>
              <span>R$ {order.changeFor}</span>
            </div>
          )}
        </div>

        <div className="text-center text-[10px] text-gray-600 pb-2">
          Obrigado pela preferência! Bom apetite!
        </div>

        {/* Botões de Controle da Impressão */}
        <div className="no-print flex items-center gap-2 pt-3 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded font-semibold text-xs transition-colors"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2 bg-black hover:bg-gray-800 text-white rounded font-bold text-xs flex items-center justify-center gap-1 transition-colors"
          >
            <Printer size={14} /> Imprimir ({paperWidth})
          </button>
        </div>
      </div>
    </div>
  );
}
