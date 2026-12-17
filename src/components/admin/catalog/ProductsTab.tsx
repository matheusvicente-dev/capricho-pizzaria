import {
  Ban,
  Calendar,
  Check,
  Edit2,
  Filter,
  Flame,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Category, Product } from "@/data/queries";
import {
  isProductPaused,
  WEEKDAY_NAMES,
  type ProductDayPromo,
  type ProductId,
} from "@/lib/store/store-ops";
import type { DeleteConfirmState } from "./types";

interface ProductsTabProps {
  products: Product[] | undefined;
  categories: Category[] | undefined;
  loadingProducts: boolean;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  pausedProductIds: ProductId[];
  dayPromos: Record<string, ProductDayPromo>;
  onOpenProductModal: (product?: Product, defaultCategory?: string) => void;
  onToggleProductPaused: (id: ProductId) => void;
  onOpenPromoModal: (product: Product) => void;
  onToggleFeatured: (payload: { id: string; featured: boolean }) => void;
  onRequestDelete: (confirm: DeleteConfirmState) => void;
  onDeleteProduct: (id: string) => void;
}

export function ProductsTab({
  products,
  categories,
  loadingProducts,
  searchQuery,
  onSearchQueryChange,
  categoryFilter,
  onCategoryFilterChange,
  pausedProductIds,
  dayPromos,
  onOpenProductModal,
  onToggleProductPaused,
  onOpenPromoModal,
  onToggleFeatured,
  onRequestDelete,
  onDeleteProduct,
}: ProductsTabProps) {
  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Catálogo de Produtos</h2>
          <p className="text-xs text-gray-400">
            Cadastre pizzas, bebidas, combos e promoções do seu cardápio.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenProductModal(undefined, "promocoes")}
            className="flex items-center gap-2 bg-gray-950 hover:bg-gray-900 text-gray-200 border border-gray-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
          >
            <Sparkles size={15} className="text-amber-400" aria-hidden="true" /> Novo Combo /
            Promoção
          </button>
          <button
            type="button"
            onClick={() => onOpenProductModal(undefined, "salgadas")}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
          >
            <Plus size={15} aria-hidden="true" /> Novo Produto
          </button>
        </div>
      </div>

      {/* BUSCA E FILTROS */}
      <div className="bg-gray-950 rounded-2xl border border-gray-800 overflow-hidden mb-6 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              size={17}
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Buscar produto por nome"
              placeholder="Buscar produto por nome…"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-white text-sm focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>
          <div className="w-full sm:w-64 relative">
            <Filter
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              size={17}
              aria-hidden="true"
            />
            <select
              aria-label="Filtrar por categoria"
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-white text-sm focus:outline-none focus:border-red-500 transition-colors appearance-none cursor-pointer"
            >
              <option value="all">Todas as Categorias</option>
              {categories?.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
              {!categories?.some((c) => c.slug === "promocoes") && (
                <option value="promocoes">Promoções</option>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* TABELA DE PRODUTOS */}
      <div className="bg-gray-950 rounded-2xl border border-gray-800 overflow-hidden">
        {loadingProducts ? (
          <div className="p-8 text-center text-gray-400">Carregando produtos…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 text-xs uppercase font-medium">
                <tr>
                  <th className="px-6 py-4">Nome</th>
                  <th className="px-6 py-4">Categoria</th>
                  <th className="px-4 py-4 text-center">Status Hoje</th>
                  <th className="px-4 py-4 text-center">Promo do Dia 📅</th>
                  <th className="px-4 py-4 text-center">Mais Pedido 🔥</th>
                  <th className="px-6 py-4">Broto</th>
                  <th className="px-6 py-4">Grande</th>
                  <th className="px-6 py-4">Preço Único</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/80">
                {products?.map((product) => {
                  const isPaused = isProductPaused(product.id, pausedProductIds);
                  const dayPromo = dayPromos[String(product.id)];
                  return (
                    <tr
                      key={product.id}
                      className={`hover:bg-gray-900/50 transition-colors ${isPaused ? "opacity-65" : ""}`}
                    >
                      <td className="px-6 py-4 font-medium text-white">
                        <div className="flex items-center gap-2">
                          <span className={isPaused ? "line-through text-gray-400" : ""}>
                            {product.name}
                          </span>
                          {product.featured && (
                            <span title="Produto Mais Pedido">
                              <Flame
                                size={15}
                                className="fill-orange-500 text-orange-500 shrink-0 animate-pulse"
                              />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 capitalize text-gray-400">{product.category}</td>
                      <td className="px-4 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            onToggleProductPaused(product.id);
                            toast.success(
                              isPaused
                                ? `"${product.name}" voltou a ficar disponível no cardápio!`
                                : `"${product.name}" marcado como Esgotado Hoje no site.`,
                            );
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            isPaused
                              ? "bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30"
                              : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                          }`}
                          title={
                            isPaused
                              ? "Clique para reativar este produto hoje"
                              : "Clique para pausar / marcar como Esgotado Hoje"
                          }
                        >
                          {isPaused ? (
                            <Ban size={12} aria-hidden="true" />
                          ) : (
                            <Check size={12} aria-hidden="true" />
                          )}
                          {isPaused ? "Esgotado Hoje" : "Disponível"}
                        </button>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => onOpenPromoModal(product)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            dayPromo && dayPromo.days.length > 0
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30"
                              : "bg-gray-900 text-gray-500 hover:text-gray-300 hover:bg-gray-800 border border-gray-800"
                          }`}
                          title="Programar desconto automático em dias específicos da semana"
                        >
                          <Calendar size={12} aria-hidden="true" />
                          {dayPromo && dayPromo.days.length > 0
                            ? `-${dayPromo.discountPercent}% (${dayPromo.days
                                .map((d: number) => WEEKDAY_NAMES.find((w) => w.day === d)?.short)
                                .join(",")})`
                            : "Programar"}
                        </button>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleFeatured({
                              id: product.id,
                              featured: !product.featured,
                            })
                          }
                          title={
                            product.featured
                              ? "Desmarcar como Mais Pedido"
                              : "Marcar como Mais Pedido (mostrar foguinho)"
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            product.featured
                              ? "bg-orange-500/20 text-orange-400 border border-orange-500/40 hover:bg-orange-500/30 shadow-sm"
                              : "bg-gray-900 text-gray-500 hover:text-gray-300 hover:bg-gray-800 border border-gray-800"
                          }`}
                        >
                          <Flame
                            size={13}
                            aria-hidden="true"
                            className={
                              product.featured ? "fill-orange-400 text-orange-400" : "text-gray-500"
                            }
                          />
                          {product.featured ? "Mais Pedido" : "Normal"}
                        </button>
                      </td>
                      <td className="px-6 py-4 tabular-nums">
                        {product.broto ? `R$ ${product.broto.toFixed(2).replace(".", ",")}` : "—"}
                      </td>
                      <td className="px-6 py-4 tabular-nums">
                        {product.grande ? `R$ ${product.grande.toFixed(2).replace(".", ",")}` : "—"}
                      </td>
                      <td className="px-6 py-4 tabular-nums">
                        {product.price ? `R$ ${product.price.toFixed(2).replace(".", ",")}` : "—"}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenProductModal(product)}
                          aria-label={`Editar ${product.name}`}
                          className="p-2 text-gray-400 hover:text-white transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                          title="Editar produto"
                        >
                          <Edit2 size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir ${product.name}`}
                          onClick={() => {
                            onRequestDelete({
                              isOpen: true,
                              title: `Excluir "${product.name}"?`,
                              description:
                                "Esta ação removerá permanentemente o produto do cardápio.",
                              onConfirm: () => onDeleteProduct(product.id),
                            });
                          }}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors ml-1 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                          title="Excluir produto"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
