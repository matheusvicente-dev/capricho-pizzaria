import {
  generateBackgroundCss,
  type BackgroundStyle,
  type StoreThemeConfig,
} from "@/lib/store/store-theme";

interface BackgroundRadiusSectionProps {
  editingTheme: StoreThemeConfig;
  onUpdate: (patch: Partial<StoreThemeConfig>) => void;
}

const BACKGROUND_STYLES: ReadonlyArray<{
  id: BackgroundStyle;
  label: string;
  desc: string;
}> = [
  { id: "conic-rays", label: "Raios Capricho", desc: "Clássico raio cônico artesanal" },
  { id: "radial-glow", label: "Brilho Radial", desc: "Luz suave no topo" },
  { id: "linear-fade", label: "Degradê Linear", desc: "Transição vertical nobre" },
  { id: "solid", label: "Sólido Aveludado", desc: "Sem textura, liso e limpo" },
  { id: "stars", label: "Estrelado / Magia", desc: "Micro partículas de luz" },
  { id: "gingham", label: "Xadrez Pizzeria", desc: "Toalha italiana tradicional" },
  { id: "gingham-diagonal", label: "Xadrez Diagonal", desc: "Losangos clássicos a 45°" },
];

const BORDER_RADIUS_OPTIONS: ReadonlyArray<{
  val: StoreThemeConfig["borderRadius"];
  label: string;
  desc: string;
}> = [
  { val: "0px", label: "Quadrado (0px)", desc: "Estilo reto e moderno" },
  { val: "6px", label: "Suave (6px)", desc: "Curva discreta e sutil" },
  { val: "12px", label: "Padrão Oficial (12px)", desc: "Arredondado equilibrado" },
  { val: "18px", label: "Amplo (18px)", desc: "Estilo acolhedor e amigável" },
  { val: "24px", label: "Super Redondo (24px)", desc: "Bordas bem marcadas" },
  { val: "9999px", label: "Cápsula / Pílula", desc: "Extremidades circulares" },
];

export function BackgroundRadiusSection({ editingTheme, onUpdate }: BackgroundRadiusSectionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-gray-800">
      {/* Estilo do Background com Prévia Visual Real */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2.5">
          Estilo do Fundo (Padrão Gráfico com Prévia)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {BACKGROUND_STYLES.map((style) => {
            const sampleBg = generateBackgroundCss({
              ...editingTheme,
              bgStyle: style.id,
            });
            const isSelected = editingTheme.bgStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => onUpdate({ bgStyle: style.id })}
                className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  isSelected
                    ? "bg-red-600/15 border-red-500 text-white ring-2 ring-red-500/20 shadow-md"
                    : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
                }`}
              >
                {/* Miniatura visual do padrão de fundo com as cores atuais */}
                <div
                  className="theme-preview-dark w-full h-11 rounded-lg border border-white/15 mb-2 flex items-center justify-center overflow-hidden shadow-inner relative"
                  style={{
                    backgroundColor: sampleBg.backgroundColor,
                    backgroundImage: sampleBg.backgroundImage,
                    backgroundSize:
                      style.id === "gingham" || style.id === "gingham-diagonal"
                        ? "18px 18px"
                        : style.id === "stars"
                          ? "28px 28px"
                          : undefined,
                  }}
                >
                  <span
                    className="text-[10px] font-bold text-white drop-shadow px-1.5 py-0.5 rounded bg-black/35 backdrop-blur-[1px]"
                    style={{ fontFamily: editingTheme.fontDisplay }}
                  >
                    Capricho
                  </span>
                </div>
                <div>
                  <span className="font-bold text-xs block text-white">{style.label}</span>
                  <span className="text-[10px] text-gray-400 block mt-0.5 leading-tight">
                    {style.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Formas e Bordas (Border Radius) com Prévia Visual Real */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-purple-400 mb-2.5">
          Formas & Curvatura dos Botões e Cards (Com Prévia)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {BORDER_RADIUS_OPTIONS.map((radius) => {
            const isSelected = editingTheme.borderRadius === radius.val;
            return (
              <button
                key={radius.val}
                type="button"
                onClick={() => onUpdate({ borderRadius: radius.val })}
                className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  isSelected
                    ? "bg-red-600/15 border-red-500 text-white ring-2 ring-red-500/20 shadow-md"
                    : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700"
                }`}
              >
                {/* Miniatura visual demonstrando a curvatura exata */}
                <div className="w-full h-11 rounded-lg bg-gray-950/90 border border-gray-800/80 mb-2 flex items-center justify-center px-3">
                  <span
                    className="px-3 py-1 text-[10px] font-bold shadow-sm transition-all"
                    style={{
                      backgroundColor: editingTheme.accentColor,
                      color: editingTheme.accentTextColor,
                      borderRadius: radius.val,
                      fontFamily: editingTheme.fontBody,
                    }}
                  >
                    Pedir Pizza
                  </span>
                </div>
                <div>
                  <span className="font-bold text-xs block text-white">{radius.label}</span>
                  <span className="text-[10px] text-gray-400 block mt-0.5 leading-tight">
                    {radius.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
