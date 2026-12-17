import { Calendar, Check } from "lucide-react";
import { BrandLogo } from "@/components/site/BrandLogo";
import {
  SEASONAL_STORE_THEMES,
  generateBackgroundCss,
  type StoreThemeConfig,
} from "@/lib/store/store-theme";

interface SeasonalThemesSectionProps {
  activeTheme: StoreThemeConfig;
  editingTheme: StoreThemeConfig;
  onSelectTheme: (theme: StoreThemeConfig) => void;
  onApplyTheme: (theme: StoreThemeConfig) => void;
}

export function SeasonalThemesSection({
  activeTheme,
  editingTheme,
  onSelectTheme,
  onApplyTheme,
}: SeasonalThemesSectionProps) {
  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-4">
      <div className="flex items-center gap-2">
        <Calendar size={18} className="text-red-400" />
        <div>
          <h4 className="text-base font-bold text-white">Temas Sazonais & Eventos do Calendário</h4>
          <p className="text-xs text-gray-400">
            Clique em um tema para ver na prévia acima ou ative com 1 clique para datas
            comemorativas e feriados.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
        {SEASONAL_STORE_THEMES.map((theme) => {
          const isCurrentlyActive = activeTheme.id === theme.id;
          const isCurrentlyEditing = editingTheme.id === theme.id;
          const themeBg = generateBackgroundCss(theme);
          return (
            <div
              key={theme.id}
              onClick={() => onSelectTheme(theme)}
              className={`p-4 rounded-xl border text-left cursor-pointer transition-all relative group flex flex-col justify-between ${
                isCurrentlyEditing
                  ? "bg-gray-900 border-red-500 ring-2 ring-red-500/20 shadow-lg"
                  : "bg-gray-900/60 border-gray-800 hover:border-gray-700"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-white flex items-center gap-1.5">
                    {theme.name}
                  </span>
                  {isCurrentlyActive && (
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <Check size={10} /> Ativo no Site
                    </span>
                  )}
                </div>

                {/* Miniatura visual do tema sazonal */}
                <div
                  className="theme-preview-dark w-full h-12 rounded-lg border border-white/15 mb-3 px-3 flex items-center justify-between overflow-hidden"
                  style={{
                    backgroundColor: themeBg.backgroundColor,
                    backgroundImage: themeBg.backgroundImage,
                    backgroundSize: themeBg.backgroundSize,
                    backgroundPosition: themeBg.backgroundPosition,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <BrandLogo className="h-6 w-6 shrink-0" />
                    <span
                      className="text-xs font-bold text-white truncate drop-shadow"
                      style={{ fontFamily: theme.fontDisplay }}
                    >
                      Capricho Pizzaria
                    </span>
                  </div>
                  <span
                    className="px-2 py-0.5 text-[9px] font-bold shrink-0"
                    style={{
                      backgroundColor: theme.accentColor,
                      color: theme.accentTextColor,
                      borderRadius: theme.borderRadius,
                    }}
                  >
                    Pedir
                  </span>
                </div>

                {/* Amostras de cores */}
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                    style={{ backgroundColor: theme.bgBase }}
                    title={`Fundo: ${theme.bgBase}`}
                  />
                  <div
                    className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                    style={{ backgroundColor: theme.accentColor }}
                    title={`Destaque: ${theme.accentColor}`}
                  />
                  <div
                    className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                    style={{ backgroundColor: theme.cardBg }}
                    title={`Cards: ${theme.cardBg}`}
                  />
                  <span className="text-[10px] text-gray-400 font-mono ml-1 truncate">
                    {theme.fontDisplay} + {theme.fontScript}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-800/80 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">
                  Bordas: <strong>{theme.borderRadius}</strong>
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onApplyTheme(theme);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    isCurrentlyActive
                      ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 cursor-default"
                      : "bg-red-600 hover:bg-red-700 text-white shadow-sm"
                  }`}
                >
                  {isCurrentlyActive ? "Em Uso" : "Ativar Tema"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
