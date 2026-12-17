import { X } from "lucide-react";
import type { Crust } from "@/data/queries";

interface CrustModalProps {
  isOpen: boolean;
  editingCrust: Partial<Crust> | null;
  isSaving: boolean;
  onChangeCrust: (crust: Partial<Crust>) => void;
  onSave: (crust: Partial<Crust>) => void;
  onClose: () => void;
}

export function CrustModal({
  isOpen,
  editingCrust,
  isSaving,
  onChangeCrust,
  onSave,
  onClose,
}: CrustModalProps) {
  if (!isOpen || !editingCrust) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-950">
          <h3 className="text-lg font-bold text-white">
            {editingCrust.id ? "Editar" : "Nova"} Borda Recheada
          </h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(editingCrust);
          }}
          className="p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Nome da Borda</label>
            <input
              type="text"
              required
              value={editingCrust.name ?? ""}
              onChange={(e) => onChangeCrust({ ...editingCrust, name: e.target.value })}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              placeholder="Ex: Catupiry Original"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">
                Preço Broto (R$)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={editingCrust.broto ?? ""}
                onChange={(e) =>
                  onChangeCrust({
                    ...editingCrust,
                    broto: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">
                Preço Grande (R$)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={editingCrust.grande ?? ""}
                onChange={(e) =>
                  onChangeCrust({
                    ...editingCrust,
                    grande: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end gap-3 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-gray-400 hover:text-white text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {isSaving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
