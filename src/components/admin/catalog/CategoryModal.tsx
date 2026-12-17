import { Tags, X } from "lucide-react";
import type { Category } from "@/data/queries";

interface CategoryModalProps {
  isOpen: boolean;
  editingCategory: Partial<Category> | null;
  isSaving: boolean;
  onChangeCategory: (category: Partial<Category>) => void;
  onSave: (category: Partial<Category>) => void;
  onClose: () => void;
}

export function CategoryModal({
  isOpen,
  editingCategory,
  isSaving,
  onChangeCategory,
  onSave,
  onClose,
}: CategoryModalProps) {
  if (!isOpen || !editingCategory) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-950">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Tags size={18} className="text-red-500" />
            {editingCategory.id ? "Editar Categoria" : "Nova Categoria"}
          </h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(editingCategory);
          }}
          className="p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Nome Exibido</label>
            <input
              required
              value={editingCategory.name || ""}
              onChange={(e) => onChangeCategory({ ...editingCategory, name: e.target.value })}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              placeholder="Ex: Sobremesas"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">
              Ordem (Posição no Cardápio)
            </label>
            <input
              type="number"
              required
              value={editingCategory.order ?? ""}
              onChange={(e) =>
                onChangeCategory({
                  ...editingCategory,
                  order: parseInt(e.target.value, 10) || 0,
                })
              }
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
            />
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
