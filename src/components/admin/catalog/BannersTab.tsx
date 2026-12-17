import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Edit2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { isBannerVisibleNow, type Product, type PromoBanner } from "@/data/queries";
import { WEEKDAY_NAMES } from "@/lib/store/store-ops";
import type { DeleteConfirmState } from "./types";

interface BannersTabProps {
  banners: PromoBanner[];
  promoBannerActive: boolean | undefined;
  comboAndPromoProducts: Product[];
  onToggleGlobalBanners: () => void;
  onCreatePromoProduct: () => void;
  onNewBanner: () => void;
  onEditBanner: (banner: PromoBanner) => void;
  onMoveBanner: (index: number, direction: "up" | "down") => void;
  onUpdateBanners: (banners: PromoBanner[]) => void;
  onRequestDelete: (confirm: DeleteConfirmState) => void;
}

export function BannersTab({
  banners,
  promoBannerActive,
  comboAndPromoProducts,
  onToggleGlobalBanners,
  onCreatePromoProduct,
  onNewBanner,
  onEditBanner,
  onMoveBanner,
  onUpdateBanners,
  onRequestDelete,
}: BannersTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="text-amber-400" size={20} />
            Banners Promocionais (Combos & Destaques)
          </h2>
          <p className="text-xs text-gray-400">
            Cadastre múltiplos banners em destaque que aparecem no topo da página inicial para
            chamar a atenção dos clientes.
          </p>
        </div>

        {/* Toggle de ativação geral dos banners */}
        <div className="flex items-center gap-3 bg-gray-950 p-2.5 rounded-xl border border-gray-800">
          <span className="text-xs font-semibold text-gray-300">Exibir Banners no Site:</span>
          <button
            type="button"
            onClick={onToggleGlobalBanners}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
              promoBannerActive ? "bg-green-500" : "bg-gray-700"
            }`}
            title={promoBannerActive ? "Banners Ativados" : "Banners Desativados"}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                promoBannerActive ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      <div className="bg-gray-950 p-6 rounded-xl border border-gray-800">
        {/* Barra de Ações */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-800 mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            {banners.length} {banners.length === 1 ? "Banner cadastrado" : "Banners cadastrados"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCreatePromoProduct}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-medium transition-colors"
            >
              <Sparkles size={14} /> + Criar Novo Combo / Promoção
            </button>
            <button
              type="button"
              onClick={onNewBanner}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-md"
            >
              <Plus size={14} /> Novo Banner
            </button>
          </div>
        </div>

        {/* Lista de Banners */}
        {banners.length === 0 ? (
          <div className="text-center py-12 px-4 border border-dashed border-gray-800 rounded-xl">
            <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-500">
              <ImageIcon size={26} />
            </div>
            <p className="text-sm text-gray-300 font-semibold">
              Nenhum banner promocional cadastrado ainda
            </p>
            <p className="text-xs text-gray-500 max-w-md mx-auto mt-1 mb-4">
              Adicione banners de combos, ofertas especiais ou novidades para destacar no topo da
              página inicial da pizzaria.
            </p>
            <button
              type="button"
              onClick={onNewBanner}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              <Plus size={14} /> Adicionar Primeiro Banner
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {banners.map((banner, index) => {
              const comboProduct = comboAndPromoProducts.find(
                (p) => `/pizza/${p.slug}` === banner.link,
              );
              const visibleToday = isBannerVisibleNow(banner);
              const dayLabels =
                Array.isArray(banner.days) && banner.days.length > 0
                  ? banner.days
                      .map((d) => WEEKDAY_NAMES.find((w) => w.day === d)?.short)
                      .filter(Boolean)
                      .join(", ")
                  : "";
              const formatBrDate = (ymd?: string | null) =>
                ymd ? ymd.split("-").reverse().join("/") : "";
              const dateRangeLabel =
                banner.start_date && banner.end_date
                  ? `De ${formatBrDate(banner.start_date)} até ${formatBrDate(banner.end_date)}`
                  : banner.start_date
                    ? `A partir de ${formatBrDate(banner.start_date)}`
                    : banner.end_date
                      ? `Até ${formatBrDate(banner.end_date)}`
                      : "";
              return (
                <div
                  key={banner.id || index}
                  className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border transition-all ${
                    banner.active
                      ? "bg-gray-900/60 border-gray-800 hover:border-gray-700"
                      : "bg-gray-900/30 border-gray-800/50 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Botões de Reordenação */}
                    <div className="flex flex-col gap-0.5 text-gray-500">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => onMoveBanner(index, "up")}
                        className="p-1 hover:text-white disabled:opacity-20 disabled:hover:text-gray-500"
                        title="Mover para cima"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={index === banners.length - 1}
                        onClick={() => onMoveBanner(index, "down")}
                        className="p-1 hover:text-white disabled:opacity-20 disabled:hover:text-gray-500"
                        title="Mover para baixo"
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>

                    {/* Miniatura do Banner */}
                    <div className="w-24 h-14 rounded-lg bg-black/60 overflow-hidden border border-gray-800 shrink-0">
                      {banner.image_url ? (
                        <img
                          src={banner.image_url}
                          alt={banner.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600">
                          <ImageIcon size={18} />
                        </div>
                      )}
                    </div>

                    {/* Informações do Banner */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-white truncate">
                          {banner.title}
                        </h4>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                            !banner.active
                              ? "bg-gray-800 text-gray-400"
                              : visibleToday
                                ? "bg-green-500/10 text-green-400 border border-green-500/20"
                                : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          {!banner.active
                            ? "Inativo"
                            : visibleToday
                              ? "Ativo"
                              : "Agendado (oculto hoje)"}
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 truncate mt-1 flex items-center gap-1.5">
                        <span className="text-gray-500">Destino:</span>
                        {comboProduct ? (
                          <span className="text-amber-400 font-medium">🍕 {comboProduct.name}</span>
                        ) : banner.link === "#cardapio-completo" || banner.link === "#promocoes" ? (
                          <span className="text-blue-400">📋 Rolar para Cardápio</span>
                        ) : (
                          <span className="text-gray-300 font-mono text-[11px] truncate">
                            {banner.link}
                          </span>
                        )}
                      </div>
                      {(dayLabels || dateRangeLabel) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-amber-300">
                          {dayLabels && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5">
                              <Calendar size={11} /> {dayLabels}
                            </span>
                          )}
                          {dateRangeLabel && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-sky-300">
                              {dateRangeLabel}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const updated = banners.map((b) =>
                          b.id === banner.id ? { ...b, active: !b.active } : b,
                        );
                        onUpdateBanners(updated);
                      }}
                      className={`p-2 rounded-lg text-xs font-medium transition-colors ${
                        banner.active
                          ? "bg-green-600/10 text-green-400 hover:bg-green-600/20"
                          : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                      }`}
                      title={banner.active ? "Desativar este banner" : "Ativar este banner"}
                    >
                      {banner.active ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditBanner(banner)}
                      className="p-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
                      title="Editar banner"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRequestDelete({
                          isOpen: true,
                          title: `Excluir banner "${banner.title}"?`,
                          description: "Este banner será removido do carrossel da página inicial.",
                          onConfirm: () => {
                            const updated = banners.filter((b) => b.id !== banner.id);
                            onUpdateBanners(updated);
                          },
                        });
                      }}
                      className="p-2 bg-red-600/10 hover:bg-red-600/20 text-red-400 hover:text-red-300 rounded-lg transition-colors"
                      title="Excluir banner"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
