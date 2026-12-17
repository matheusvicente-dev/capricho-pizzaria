import { Copy, MessageCircle, Printer, X } from "lucide-react";
import { toast } from "sonner";
import {
  buildClosingWhatsAppText,
  formatCurrencyBRL,
  type ClosingSummary,
} from "@/components/admin/analytics/metrics";

interface CashClosingModalProps {
  isOpen: boolean;
  onClose: () => void;
  periodDescription: string;
  closingSummary: ClosingSummary;
  totalRevenue: number;
  totalItemsSold: number;
}

/** Displays the 80mm thermal receipt preview for cash closing with copy, WhatsApp, and print actions. */
export function CashClosingModal({
  isOpen,
  onClose,
  periodDescription,
  closingSummary,
  totalRevenue,
  totalItemsSold,
}: CashClosingModalProps) {
  if (!isOpen) return null;

  const closingWhatsAppText = buildClosingWhatsAppText(
    periodDescription,
    closingSummary,
    totalRevenue,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Printer className="text-amber-400" size={20} /> Fechamento de Caixa
            </h3>
            <p className="text-xs text-gray-400">
              Resumo financeiro consolidado • {periodDescription}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1">
            <X size={20} />
          </button>
        </div>

        {/* CUPOM TÉRMICO DE FECHAMENTO */}
        <div className="bg-amber-50 text-gray-900 rounded-xl p-5 font-mono text-xs space-y-3 shadow-inner border border-amber-200">
          <div className="text-center border-b border-dashed border-gray-400 pb-3">
            <p className="font-extrabold text-sm uppercase">CAPRICHO PIZZARIA</p>
            <p className="text-[11px] text-gray-600">FECHAMENTO DE CAIXA OPERACIONAL</p>
            <p className="text-[11px] font-bold mt-1">{periodDescription}</p>
          </div>

          <div className="space-y-1 border-b border-dashed border-gray-400 pb-3">
            <div className="flex justify-between">
              <span>PEDIDOS CONCLUÍDOS:</span>
              <span className="font-bold">{closingSummary.validCount}</span>
            </div>
            <div className="flex justify-between text-[11px] text-gray-700">
              <span>• Delivery / Balcão:</span>
              <span>
                {closingSummary.deliveryCount} / {closingSummary.pickupCount}
              </span>
            </div>
            {closingSummary.cancelledCount > 0 && (
              <div className="flex justify-between text-[11px] text-red-700">
                <span>• Cancelados:</span>
                <span>{closingSummary.cancelledCount}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>ITENS VENDIDOS:</span>
              <span className="font-bold">{totalItemsSold} un.</span>
            </div>
          </div>

          <div className="space-y-1 border-b border-dashed border-gray-400 pb-3">
            <p className="font-bold underline mb-1">POR FORMA DE PAGAMENTO:</p>
            <div className="flex justify-between">
              <span>PIX ({closingSummary.pixCount}x):</span>
              <span className="font-bold">R$ {formatCurrencyBRL(closingSummary.pixTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>CARTÃO ({closingSummary.cardCount}x):</span>
              <span className="font-bold">R$ {formatCurrencyBRL(closingSummary.cardTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>DINHEIRO ({closingSummary.cashCount}x):</span>
              <span className="font-bold">R$ {formatCurrencyBRL(closingSummary.cashTotal)}</span>
            </div>
          </div>

          <div className="space-y-1 border-b border-dashed border-gray-400 pb-3">
            <p className="font-bold underline mb-1">RESUMO DE TAXAS & PRODUTOS:</p>
            <div className="flex justify-between">
              <span>Venda Líquida (Produtos):</span>
              <span>R$ {formatCurrencyBRL(closingSummary.netProductsRevenue)}</span>
            </div>
            <div className="flex justify-between">
              <span>Total Taxas de Entrega:</span>
              <span>R$ {formatCurrencyBRL(closingSummary.totalDeliveryFees)}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold pt-1">
              <span>TOTAL BRUTO CAIXA:</span>
              <span>R$ {formatCurrencyBRL(totalRevenue)}</span>
            </div>
          </div>

          {closingSummary.courierStats.some((c) => c.deliveries > 0) && (
            <div className="space-y-1">
              <p className="font-bold underline mb-1">ACERTO DE MOTOBOYS:</p>
              {closingSummary.courierStats
                .filter((c) => c.deliveries > 0)
                .map((c) => (
                  <div key={c.name} className="flex justify-between text-[11px]">
                    <span>
                      {c.name} ({c.deliveries} ent.):
                    </span>
                    <span className="font-bold">R$ {formatCurrencyBRL(c.fees)}</span>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* AÇÕES DO FECHAMENTO */}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(closingWhatsAppText);
              toast.success("Resumo do fechamento copiado!");
            }}
            className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <Copy size={14} /> Copiar Texto
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(closingWhatsAppText)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <MessageCircle size={14} /> Enviar no WhatsApp
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-md"
          >
            <Printer size={14} /> Imprimir (80mm)
          </button>
        </div>
      </div>
    </div>
  );
}
