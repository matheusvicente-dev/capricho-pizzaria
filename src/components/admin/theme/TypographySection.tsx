import { Type } from "lucide-react";
import { BrandLogo } from "@/components/site/BrandLogo";
import { generateBackgroundCss, type StoreThemeConfig } from "@/lib/store/store-theme";

interface TypographySectionProps {
  editingTheme: StoreThemeConfig;
  onUpdate: (patch: Partial<StoreThemeConfig>) => void;
}

export function TypographySection({ editingTheme, onUpdate }: TypographySectionProps) {
  const previewBg = generateBackgroundCss(editingTheme);

  return (
    <div className="space-y-4 pt-2">
      <span className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
        <Type size={14} /> Tipografia & Fontes (Com Prévia Visual)
      </span>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Fonte dos Títulos & Logo */}
        <div className="p-3.5 bg-gray-900/70 rounded-xl border border-gray-800 space-y-2.5 flex flex-col justify-between">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Fonte dos Títulos & Logo
            </label>
            <select
              value={editingTheme.fontDisplay}
              onChange={(e) =>
                onUpdate({
                  fontDisplay: e.target.value as StoreThemeConfig["fontDisplay"],
                })
              }
              className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-red-500 font-semibold"
            >
              <option value="Merriweather">Merriweather (Clássica / Padrão Oficial)</option>
              <option value="Cinzel">Cinzel (Nobre / Medieval / Estilo Artesanal)</option>
              <option value="Playfair Display">Playfair Display (Elegante & Refinada)</option>
              <option value="Montserrat">Montserrat (Moderna & Marcante)</option>
              <option value="Inter">Inter (Limpa & Minimalista)</option>
              <option value="Oswald">Oswald (Alta & Impactante)</option>
            </select>
            <p className="text-[11px] text-gray-500 mt-1">
              Usada no nome da pizzaria, cabeçalho e títulos das pizzas.
            </p>
          </div>

          {/* Amostra ao vivo da fonte de título com logo */}
          <div
            className="theme-preview-dark p-3 rounded-lg border border-white/10 flex items-center gap-2.5 shadow-inner"
            style={{
              backgroundColor: previewBg.backgroundColor,
              backgroundImage: previewBg.backgroundImage,
              backgroundSize: previewBg.backgroundSize,
              backgroundPosition: previewBg.backgroundPosition,
            }}
          >
            <BrandLogo className="h-8 w-8 shrink-0 drop-shadow" />
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-wider text-white/70 block">
                Prévia do Título:
              </span>
              <p
                className="text-sm font-bold text-white truncate"
                style={{ fontFamily: editingTheme.fontDisplay }}
              >
                Capricho Pizzaria
              </p>
            </div>
          </div>
        </div>

        {/* Fonte Cursiva / Destaques Especiais */}
        <div className="p-3.5 bg-gray-900/70 rounded-xl border border-gray-800 space-y-2.5 flex flex-col justify-between">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Fonte Cursiva (Slogans & Destaques)
            </label>
            <select
              value={editingTheme.fontScript}
              onChange={(e) =>
                onUpdate({
                  fontScript: e.target.value as StoreThemeConfig["fontScript"],
                })
              }
              className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-red-500 font-semibold"
            >
              <option value="Lobster">Lobster (Padrão Oficial Capricho)</option>
              <option value="Caveat">Caveat (Manuscrita Artesanal)</option>
              <option value="Dancing Script">Dancing Script (Suave e Festiva)</option>
              <option value="Pacifico">Pacifico (Retrô e Encorpada)</option>
              <option value="Satisfy">Satisfy (Caligráfica Elegante)</option>
            </select>
            <p className="text-[11px] text-gray-500 mt-1">
              Usada em slogans, frases de efeito e subtítulos.
            </p>
          </div>

          {/* Amostra ao vivo da fonte cursiva */}
          <div
            className="theme-preview-dark p-3 rounded-lg border border-white/10 shadow-inner"
            style={{
              backgroundColor: previewBg.backgroundColor,
              backgroundImage: previewBg.backgroundImage,
              backgroundSize: previewBg.backgroundSize,
              backgroundPosition: previewBg.backgroundPosition,
            }}
          >
            <span className="text-[9px] uppercase tracking-wider text-white/70 block">
              Prévia do Slogan:
            </span>
            <p
              className="text-base truncate"
              style={{
                fontFamily: editingTheme.fontScript,
                color: editingTheme.accentColor,
              }}
            >
              Forno a lenha & Sabor artesanal
            </p>
          </div>
        </div>

        {/* Fonte do Texto Geral */}
        <div className="p-3.5 bg-gray-900/70 rounded-xl border border-gray-800 space-y-2.5 flex flex-col justify-between">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Fonte do Corpo de Texto & Botões
            </label>
            <select
              value={editingTheme.fontBody}
              onChange={(e) =>
                onUpdate({
                  fontBody: e.target.value as StoreThemeConfig["fontBody"],
                })
              }
              className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-red-500 font-semibold"
            >
              <option value="Inter">Inter (Padrão Oficial - Alta Legibilidade)</option>
              <option value="Montserrat">Montserrat (Geométrica Premium)</option>
              <option value="Roboto">Roboto (Clássica e Neutra)</option>
              <option value="Open Sans">Open Sans (Suave e Acolhedora)</option>
              <option value="System UI">System UI (Nativa do Dispositivo)</option>
            </select>
            <p className="text-[11px] text-gray-500 mt-1">
              Usada nas descrições de ingredientes, preços e botões.
            </p>
          </div>

          {/* Amostra ao vivo da fonte do corpo */}
          <div
            className="theme-preview-dark p-3 rounded-lg border border-white/10 flex items-center justify-between gap-2 shadow-inner"
            style={{
              backgroundColor: editingTheme.cardBg,
            }}
          >
            <div className="min-w-0" style={{ fontFamily: editingTheme.fontBody }}>
              <span className="text-[9px] uppercase tracking-wider text-white/60 block">
                Ingredientes & Preço:
              </span>
              <p className="text-xs text-white truncate">Mussarela, manjericão • R$ 60,00</p>
            </div>
            <span
              className="px-2.5 py-1 text-[10px] font-bold shrink-0"
              style={{
                backgroundColor: editingTheme.accentColor,
                color: editingTheme.accentTextColor,
                borderRadius: editingTheme.borderRadius,
                fontFamily: editingTheme.fontBody,
              }}
            >
              Pedir
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
