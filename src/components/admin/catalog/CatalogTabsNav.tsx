import { Camera, Image as ImageIcon, MapPin, Pizza, PlusCircle, Tags, Ticket } from "lucide-react";
import type { TabKey } from "./types";

interface CatalogTabsNavProps {
  activeTab: TabKey;
  productsCount: number | undefined;
  categoriesCount: number | undefined;
  neighborhoodsCount: number | undefined;
  complementsCount: number | undefined;
  bannersCount: number;
  couponsCount?: number;
  couponsEnabled?: boolean;
  promoPopupActive: boolean | undefined;
  onSelectTab: (tab: TabKey) => void;
}

export function CatalogTabsNav({
  activeTab,
  productsCount,
  categoriesCount,
  neighborhoodsCount,
  complementsCount,
  bannersCount,
  couponsCount,
  couponsEnabled = true,
  promoPopupActive,
  onSelectTab,
}: CatalogTabsNavProps) {
  const tabButtonClass = (tab: TabKey) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
      activeTab === tab
        ? "bg-red-600 text-white shadow-sm"
        : "text-gray-400 hover:text-white hover:bg-gray-900"
    }`;

  const badgeClass = (tab: TabKey) =>
    `text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
      activeTab === tab ? "bg-white/20 text-white" : "bg-gray-800 text-gray-300"
    }`;

  return (
    <div
      role="tablist"
      aria-label="Seções do cardápio e catálogo"
      className="flex items-center gap-1 p-1.5 bg-gray-950 border border-gray-800 rounded-2xl mb-7 overflow-x-auto no-scrollbar"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "produtos"}
        onClick={() => onSelectTab("produtos")}
        className={tabButtonClass("produtos")}
      >
        <Pizza size={14} aria-hidden="true" /> Produtos
        {productsCount !== undefined && (
          <span className={badgeClass("produtos")}>{productsCount}</span>
        )}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "categorias"}
        onClick={() => onSelectTab("categorias")}
        className={tabButtonClass("categorias")}
      >
        <Tags size={14} aria-hidden="true" /> Categorias
        {categoriesCount !== undefined && (
          <span className={badgeClass("categorias")}>{categoriesCount}</span>
        )}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "bairros"}
        onClick={() => onSelectTab("bairros")}
        className={tabButtonClass("bairros")}
      >
        <MapPin size={14} aria-hidden="true" /> Bairros
        {neighborhoodsCount !== undefined && (
          <span className={badgeClass("bairros")}>{neighborhoodsCount}</span>
        )}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "complementos"}
        onClick={() => onSelectTab("complementos")}
        className={tabButtonClass("complementos")}
      >
        <PlusCircle size={14} aria-hidden="true" /> Complementos
        {complementsCount !== undefined && (
          <span className={badgeClass("complementos")}>{complementsCount}</span>
        )}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "banners"}
        onClick={() => onSelectTab("banners")}
        className={tabButtonClass("banners")}
      >
        <ImageIcon size={14} aria-hidden="true" /> Banners
        <span className={badgeClass("banners")}>{bannersCount}</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "fotos"}
        onClick={() => onSelectTab("fotos")}
        className={tabButtonClass("fotos")}
      >
        <Camera size={14} aria-hidden="true" /> Fotos
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "cupom"}
        onClick={() => onSelectTab("cupom")}
        className={tabButtonClass("cupom")}
      >
        <Ticket size={14} aria-hidden="true" /> Cupons
        {couponsCount !== undefined && <span className={badgeClass("cupom")}>{couponsCount}</span>}
        {couponsEnabled && promoPopupActive && (
          <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
        )}
        {!couponsEnabled && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-800 text-gray-400">
            Off
          </span>
        )}
      </button>
    </div>
  );
}
