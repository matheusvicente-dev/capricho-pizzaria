import type React from "react";
import { Flame, Pizza, X } from "lucide-react";
import type { Category, Product } from "@/data/queries";

interface ProductModalProps {
  isOpen: boolean;
  editingProduct: Partial<Product> | null;
  categories: Category[] | undefined;
  isSaving: boolean;
  onChangeProduct: (product: Partial<Product>) => void;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: (product: Partial<Product>) => void;
  onClose: () => void;
}

export function ProductModal({
  isOpen,
  editingProduct,
  categories,
  isSaving,
  onChangeProduct,
  onImageUpload,
  onSave,
  onClose,
}: ProductModalProps) {
  if (!isOpen || !editingProduct) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-950">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Pizza className="text-red-500" size={18} />
            {editingProduct.id ? "Editar Produto" : "Novo Produto / Combo"}
          </h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(editingProduct);
          }}
          className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">
              Nome do Produto
            </label>
            <input
              required
              value={editingProduct.name || ""}
              onChange={(e) => onChangeProduct({ ...editingProduct, name: e.target.value })}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              placeholder="Ex: Frango com Catupiry"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Categoria</label>
              <select
                value={editingProduct.category || "salgadas"}
                onChange={(e) => onChangeProduct({ ...editingProduct, category: e.target.value })}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              >
                {categories?.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
                {!categories?.some((c) => c.slug === "promocoes") && (
                  <option value="promocoes">Promoções / Combos</option>
                )}
              </select>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="product_featured"
                checked={editingProduct.featured || false}
                onChange={(e) => onChangeProduct({ ...editingProduct, featured: e.target.checked })}
                className="w-4 h-4 text-red-600 bg-gray-900 border-gray-700 rounded focus:ring-red-500"
              />
              <label
                htmlFor="product_featured"
                className="text-xs font-semibold text-gray-300 flex items-center gap-1 cursor-pointer"
              >
                <Flame size={14} className="text-orange-500 fill-orange-500" /> Mais Pedido 🔥
              </label>
            </div>
          </div>

          {/* Preços */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Broto (R$)</label>
              <input
                type="number"
                step="0.01"
                value={editingProduct.broto ?? ""}
                onChange={(e) =>
                  onChangeProduct({
                    ...editingProduct,
                    broto: parseFloat(e.target.value) || null,
                  })
                }
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Grande (R$)</label>
              <input
                type="number"
                step="0.01"
                value={editingProduct.grande ?? ""}
                onChange={(e) =>
                  onChangeProduct({
                    ...editingProduct,
                    grande: parseFloat(e.target.value) || null,
                  })
                }
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">
                Preço Único (R$)
              </label>
              <input
                type="number"
                step="0.01"
                value={editingProduct.price ?? ""}
                onChange={(e) =>
                  onChangeProduct({
                    ...editingProduct,
                    price: parseFloat(e.target.value) || null,
                  })
                }
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">
              Descrição / Ingredientes
            </label>
            <textarea
              value={editingProduct.description || ""}
              onChange={(e) => onChangeProduct({ ...editingProduct, description: e.target.value })}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              rows={3}
              placeholder="Molho de tomate, queijo muçarela, frango desfiado..."
            />
          </div>

          {/* Imagem */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">
              Foto do Produto
            </label>
            {editingProduct.image_url && (
              <div className="relative mb-3 rounded-lg overflow-hidden border border-gray-700 bg-black/40 h-36">
                <img
                  src={editingProduct.image_url}
                  alt="Prévia"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onChangeProduct({ ...editingProduct, image_url: "" })}
                  className="absolute top-2 right-2 bg-red-600/90 hover:bg-red-700 text-white px-2 py-1 rounded text-xs font-semibold flex items-center gap-1"
                >
                  <X size={12} /> Remover
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={onImageUpload}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-red-600/20 file:text-red-400 hover:file:bg-red-600/30 cursor-pointer"
              />
              <input
                type="url"
                value={editingProduct.image_url || ""}
                onChange={(e) => onChangeProduct({ ...editingProduct, image_url: e.target.value })}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-xs focus:outline-none focus:border-red-500"
                placeholder="Ou cole o link direto da imagem..."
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
              className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-semibold text-sm transition-colors shadow-md disabled:opacity-50"
            >
              {isSaving ? "Salvando..." : "Salvar Produto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
