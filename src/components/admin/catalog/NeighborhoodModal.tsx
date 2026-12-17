import { MapPin, X } from "lucide-react";
import type { Neighborhood } from "@/data/queries";

interface NeighborhoodModalProps {
  isOpen: boolean;
  editingNeighborhood: Partial<Neighborhood> | null;
  isSaving: boolean;
  onChangeNeighborhood: (neighborhood: Partial<Neighborhood>) => void;
  onSave: (neighborhood: Partial<Neighborhood>) => void;
  onClose: () => void;
}

export function NeighborhoodModal({
  isOpen,
  editingNeighborhood,
  isSaving,
  onChangeNeighborhood,
  onSave,
  onClose,
}: NeighborhoodModalProps) {
  if (!isOpen || !editingNeighborhood) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-950">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <MapPin size={18} className="text-red-500" />
            {editingNeighborhood.id ? "Editar Bairro" : "Novo Bairro"}
          </h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(editingNeighborhood);
          }}
          className="p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Nome do Bairro</label>
            <input
              required
              value={editingNeighborhood.name || ""}
              onChange={(e) =>
                onChangeNeighborhood({ ...editingNeighborhood, name: e.target.value })
              }
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              placeholder="Ex: Indaiá"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">
              Taxa de Entrega (R$)
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={editingNeighborhood.fee ?? ""}
              onChange={(e) =>
                onChangeNeighborhood({
                  ...editingNeighborhood,
                  fee: parseFloat(e.target.value) || 0,
                })
              }
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="neighborhood_active"
              checked={editingNeighborhood.active ?? true}
              onChange={(e) =>
                onChangeNeighborhood({ ...editingNeighborhood, active: e.target.checked })
              }
              className="w-4 h-4 text-red-600 bg-gray-900 border-gray-700 rounded focus:ring-red-500"
            />
            <label htmlFor="neighborhood_active" className="text-xs font-semibold text-gray-300">
              Atende este bairro?
            </label>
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
