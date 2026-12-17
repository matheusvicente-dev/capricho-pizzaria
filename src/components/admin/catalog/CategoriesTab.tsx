import { Edit2, Plus, Trash2 } from "lucide-react";
import type { Category } from "@/data/queries";
import type { DeleteConfirmState } from "./types";

interface CategoriesTabProps {
  categories: Category[] | undefined;
  loadingCategories: boolean;
  isSavingCategory: boolean;
  onNewCategory: () => void;
  onEditCategory: (category: Category) => void;
  onQuickAddPromocoes: () => void;
  onRequestDelete: (confirm: DeleteConfirmState) => void;
  onDeleteCategory: (id: string) => void;
}

export function CategoriesTab({
  categories,
  loadingCategories,
  isSavingCategory,
  onNewCategory,
  onEditCategory,
  onQuickAddPromocoes,
  onRequestDelete,
  onDeleteCategory,
}: CategoriesTabProps) {
  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Categorias do Cardápio</h2>
          <p className="text-xs text-gray-400">
            Defina os grupos e a ordem em que as categorias aparecem no cardápio.
          </p>
        </div>
        <button
          onClick={onNewCategory}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-md"
        >
          <Plus size={16} /> Nova Categoria
        </button>
      </div>

      {!categories?.some((c) => c.slug === "promocoes") && (
        <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">✨</span>
            <div>
              <p className="text-sm font-semibold text-white">Categoria "Promoções" sugerida</p>
              <p className="text-xs text-gray-400">
                Adicione a categoria de Promoções ao seu cardápio com 1 clique.
              </p>
            </div>
          </div>
          <button
            onClick={onQuickAddPromocoes}
            disabled={isSavingCategory}
            className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            Adicionar Categoria "Promoções"
          </button>
        </div>
      )}

      <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-hidden">
        {loadingCategories ? (
          <div className="p-8 text-center text-gray-400">Carregando categorias...</div>
        ) : (
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 text-xs uppercase font-medium">
              <tr>
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Slug</th>
                <th className="px-6 py-4">Ordem no Cardápio</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {categories?.map((cat) => (
                <tr key={cat.id} className="hover:bg-gray-900/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{cat.name}</td>
                  <td className="px-6 py-4 text-gray-400 font-mono text-xs">{cat.slug}</td>
                  <td className="px-6 py-4">{cat.order}</td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => onEditCategory(cat)}
                      className="p-2 text-gray-400 hover:text-white transition-colors"
                      title="Editar"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => {
                        onRequestDelete({
                          isOpen: true,
                          title: `Excluir categoria "${cat.name}"?`,
                          description:
                            "Atenção: produtos pertencentes a esta categoria ficarão sem agrupamento no cardápio.",
                          onConfirm: () => onDeleteCategory(cat.id),
                        });
                      }}
                      className="p-2 text-gray-400 hover:text-red-500 transition-colors ml-2"
                      title="Excluir"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
