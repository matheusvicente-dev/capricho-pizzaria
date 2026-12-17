import { Calendar, X } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/data/queries";
import { WEEKDAY_NAMES, type ProductId } from "@/lib/store/store-ops";

interface DayPromoModalProps {
  product: Product | null;
  promoDays: number[];
  promoDiscount: number;
  onChangeDays: (days: number[] | ((prev: number[]) => number[])) => void;
  onChangeDiscount: (discount: number) => void;
  onSavePromo: (productId: ProductId, days: number[], discount: number) => void;
  onClose: () => void;
}

export function DayPromoModal({
  product,
  promoDays,
  promoDiscount,
  onChangeDays,
  onChangeDiscount,
  onSavePromo,
  onClose,
}: DayPromoModalProps) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-amber-400" />
            <div>
              <h3 className="text-base font-bold text-white">Promoção do Dia da Semana</h3>
              <p className="text-xs text-gray-400">{product.name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-300 mb-2">
            Escolha em quais dias da semana este produto terá desconto automático:
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {WEEKDAY_NAMES.map((w) => {
              const selected = promoDays.includes(w.day);
              return (
                <button
                  key={w.day}
                  type="button"
                  onClick={() =>
                    onChangeDays((prev) =>
                      prev.includes(w.day) ? prev.filter((d) => d !== w.day) : [...prev, w.day],
                    )
                  }
                  className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    selected
                      ? "bg-amber-500 text-gray-950 border-amber-400 shadow-md"
                      : "bg-gray-950 text-gray-400 border-gray-800 hover:text-white"
                  }`}
                >
                  {w.short}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-300 mb-2">
            Porcentagem de Desconto Automático (%):
          </label>
          <div className="flex items-center gap-2">
            {[10, 15, 20, 25, 30].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => onChangeDiscount(pct)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  promoDiscount === pct
                    ? "bg-red-600 text-white border-red-500"
                    : "bg-gray-950 text-gray-400 border-gray-800 hover:text-white"
                }`}
              >
                -{pct}%
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={90}
              value={promoDiscount}
              onChange={(e) => onChangeDiscount(Number(e.target.value) || 10)}
              className="w-20 bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white text-center font-bold focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-gray-800">
          <button
            type="button"
            onClick={() => {
              onSavePromo(product.id, [], 0);
              onClose();
              toast.success(`Promoção do dia removida de "${product.name}".`);
            }}
            className="text-xs text-red-400 hover:text-red-300 font-semibold cursor-pointer"
          >
            Remover Promoção
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-gray-400 hover:text-white bg-gray-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onSavePromo(product.id, promoDays, promoDiscount);
                onClose();
                toast.success(
                  promoDays.length > 0
                    ? `Promoção de -${promoDiscount}% ativada para "${product.name}"!`
                    : `Promoção desativada para "${product.name}".`,
                );
              }}
              className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md cursor-pointer"
            >
              Salvar Promoção
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
