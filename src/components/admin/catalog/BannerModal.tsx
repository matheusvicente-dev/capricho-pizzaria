import type React from "react";
import { Calendar, Check, Sparkles, X } from "lucide-react";
import type { Product, PromoBanner } from "@/data/queries";
import { WEEKDAY_NAMES } from "@/lib/store/store-ops";

interface BannerModalProps {
  isOpen: boolean;
  editingBanner: Partial<PromoBanner> | null;
  uploadingImage: boolean;
  comboAndPromoProducts: Product[];
  onChangeBanner: (banner: Partial<PromoBanner>) => void;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function BannerModal({
  isOpen,
  editingBanner,
  uploadingImage,
  comboAndPromoProducts,
  onChangeBanner,
  onImageUpload,
  onSave,
  onClose,
}: BannerModalProps) {
  if (!isOpen || !editingBanner) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-950">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="text-amber-400" size={18} />
            {editingBanner.id ? "Editar Banner Promocional" : "Novo Banner Promocional"}
          </h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Título / Identificação do Banner
            </label>
            <input
              required
              value={editingBanner.title || ""}
              onChange={(e) => onChangeBanner({ ...editingBanner, title: e.target.value })}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              placeholder="Ex: Combo Família Especial, Quarta da Pizza"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-2">
              Imagem do Banner
            </label>
            {editingBanner.image_url && (
              <div className="relative mb-3 rounded-lg overflow-hidden border border-gray-700 bg-black/40">
                <img
                  src={editingBanner.image_url}
                  alt="Prévia do Banner"
                  className="w-full h-auto max-h-48 object-cover"
                />
                <button
                  type="button"
                  onClick={() => onChangeBanner({ ...editingBanner, image_url: "" })}
                  className="absolute top-2 right-2 bg-red-600/90 hover:bg-red-700 text-white px-2.5 py-1 rounded-md text-xs font-semibold shadow-md flex items-center gap-1"
                >
                  <X size={14} /> Remover Imagem
                </button>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={onImageUpload}
                  disabled={uploadingImage}
                  className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-red-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-red-600/20 file:text-red-400 hover:file:bg-red-600/30 cursor-pointer disabled:opacity-50 text-xs"
                />
                {uploadingImage && (
                  <span className="text-xs text-yellow-400 animate-pulse whitespace-nowrap">
                    Enviando...
                  </span>
                )}
              </div>
              <div className="text-[11px] text-gray-500 text-center">
                - OU COLE O LINK DIRETO DA IMAGEM -
              </div>
              <input
                type="url"
                value={editingBanner.image_url || ""}
                onChange={(e) => onChangeBanner({ ...editingBanner, image_url: e.target.value })}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-red-500 text-xs"
                placeholder="https://exemplo.com/banner.jpg"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-gray-300">
                Destino ao Clicar no Banner
              </label>
            </div>
            <p className="text-[11px] text-gray-400 mb-2">
              Para onde o visitante será direcionado ao tocar na imagem.
            </p>
            <select
              value={
                comboAndPromoProducts.some((p) => `/pizza/${p.slug}` === editingBanner.link)
                  ? editingBanner.link
                  : "#cardapio-completo"
              }
              onChange={(e) => {
                onChangeBanner({ ...editingBanner, link: e.target.value });
              }}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-red-500 text-xs"
            >
              <option value="#cardapio-completo">
                📋 Rolar para a lista de Promoções e Cardápio
              </option>
              {comboAndPromoProducts.length > 0 && (
                <optgroup label="Combos e Promoções Cadastrados">
                  {comboAndPromoProducts.map((p) => (
                    <option key={p.id} value={`/pizza/${p.slug}`}>
                      🍕 {p.name} {p.price ? `(R$ ${p.price.toFixed(2).replace(".", ",")})` : ""}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="p-3.5 bg-gray-950 rounded-lg border border-gray-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Calendar size={14} className="text-amber-400" />
                Programação por Dias & Datas (Opcional)
              </div>
              {Array.isArray(editingBanner.days) && editingBanner.days.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeBanner({ ...editingBanner, days: [] })}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                >
                  Todos os dias
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {WEEKDAY_NAMES.map((w) => {
                const selectedDays = Array.isArray(editingBanner.days) ? editingBanner.days : [];
                const selected = selectedDays.includes(w.day);
                return (
                  <button
                    key={w.day}
                    type="button"
                    onClick={() => {
                      const nextDays = selected
                        ? selectedDays.filter((d) => d !== w.day)
                        : [...selectedDays, w.day];
                      onChangeBanner({ ...editingBanner, days: nextDays });
                    }}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      selected
                        ? "bg-amber-500 text-gray-950 border-amber-400 shadow-sm"
                        : "bg-gray-900 text-gray-400 border-gray-800 hover:text-white"
                    }`}
                  >
                    {w.short}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-gray-400">
              Deixe nenhum dia marcado para exibir todos os dias.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-800/80">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Início (De)
                </label>
                <input
                  type="date"
                  value={editingBanner.start_date || ""}
                  onChange={(e) =>
                    onChangeBanner({
                      ...editingBanner,
                      start_date: e.target.value || null,
                    })
                  }
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Término (Até)
                </label>
                <input
                  type="date"
                  value={editingBanner.end_date || ""}
                  onChange={(e) =>
                    onChangeBanner({
                      ...editingBanner,
                      end_date: e.target.value || null,
                    })
                  }
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {(editingBanner.start_date || editingBanner.end_date) && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onChangeBanner({ ...editingBanner, start_date: null, end_date: null })
                  }
                  className="text-[11px] text-gray-400 hover:text-white cursor-pointer"
                >
                  Limpar datas de validade
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-800">
            <div>
              <div className="text-xs font-semibold text-white">Banner Ativo</div>
              <div className="text-[11px] text-gray-400">
                Exibir este banner no carrossel da página inicial.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeBanner({ ...editingBanner, active: !editingBanner.active })}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${editingBanner.active ? "bg-green-500" : "bg-gray-700"}`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${editingBanner.active ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
          </div>

          <div className="pt-3 flex justify-end gap-3 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-400 hover:text-white text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-semibold text-xs transition-colors shadow-md"
            >
              <Check size={15} /> Salvar Banner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
