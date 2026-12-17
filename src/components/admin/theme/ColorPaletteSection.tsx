import { Palette } from "lucide-react";
import type { HolidayFlair, StoreThemeConfig } from "@/lib/store/store-theme";

interface ColorPaletteSectionProps {
  editingTheme: StoreThemeConfig;
  onUpdate: (patch: Partial<StoreThemeConfig>) => void;
}

const BASE_COLOR_PRESETS = ["#8c191c", "#5c0615", "#14532d", "#1c0a35", "#3b1e15", "#09090b"];
const SECONDARY_COLOR_PRESETS = ["#a11d21", "#7f1d1d", "#166534", "#2e1065", "#522b1f", "#27272a"];
const ACCENT_COLOR_PRESETS = [
  { bg: "#ffcc00", fg: "#261500" },
  { bg: "#fbbf24", fg: "#331800" },
  { bg: "#f97316", fg: "#ffffff" },
  { bg: "#ef4444", fg: "#ffffff" },
  { bg: "#10b981", fg: "#ffffff" },
  { bg: "#eab308", fg: "#1a1200" },
];
const ACCENT_TEXT_OPTIONS = [
  { label: "Escuro", val: "#261500" },
  { label: "Branco", val: "#ffffff" },
];

export function ColorPaletteSection({ editingTheme, onUpdate }: ColorPaletteSectionProps) {
  return (
    <div className="space-y-4 pt-4 border-t border-gray-800">
      <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
        <Palette size={14} /> Cores & Paleta Visual
      </span>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cor de Fundo Base */}
        <div className="p-3 bg-gray-900 rounded-xl border border-gray-800 space-y-2">
          <label className="block text-xs font-semibold text-gray-300">Cor de Fundo Base</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={editingTheme.bgBase.startsWith("#") ? editingTheme.bgBase : "#8c191c"}
              onChange={(e) => onUpdate({ bgBase: e.target.value })}
              className="w-10 h-10 rounded-lg border border-gray-700 cursor-pointer bg-transparent"
            />
            <input
              type="text"
              value={editingTheme.bgBase}
              onChange={(e) => onUpdate({ bgBase: e.target.value })}
              className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex gap-1.5 pt-1">
            {BASE_COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onUpdate({ bgBase: c })}
                className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${
                  editingTheme.bgBase === c
                    ? "border-white scale-110 ring-2 ring-white/30"
                    : "border-white/20"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Cor Secundária / Contraste do Fundo */}
        <div className="p-3 bg-gray-900 rounded-xl border border-gray-800 space-y-2">
          <label className="block text-xs font-semibold text-gray-300">
            Cor Secundária (Raios / Degradê)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={
                editingTheme.bgSecondary?.startsWith("#") ? editingTheme.bgSecondary : "#a11d21"
              }
              onChange={(e) => onUpdate({ bgSecondary: e.target.value })}
              className="w-10 h-10 rounded-lg border border-gray-700 cursor-pointer bg-transparent"
            />
            <input
              type="text"
              value={editingTheme.bgSecondary || editingTheme.bgBase}
              onChange={(e) => onUpdate({ bgSecondary: e.target.value })}
              className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex gap-1.5 pt-1">
            {SECONDARY_COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onUpdate({ bgSecondary: c })}
                className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${
                  editingTheme.bgSecondary === c
                    ? "border-white scale-110 ring-2 ring-white/30"
                    : "border-white/20"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Cor de Destaque / Botões */}
        <div className="p-3 bg-gray-900 rounded-xl border border-gray-800 space-y-2">
          <label className="block text-xs font-semibold text-gray-300">
            Cor de Destaque (Botões & Preços)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={
                editingTheme.accentColor.startsWith("#") ? editingTheme.accentColor : "#ffcc00"
              }
              onChange={(e) => onUpdate({ accentColor: e.target.value })}
              className="w-10 h-10 rounded-lg border border-gray-700 cursor-pointer bg-transparent"
            />
            <input
              type="text"
              value={editingTheme.accentColor}
              onChange={(e) => onUpdate({ accentColor: e.target.value })}
              className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex gap-1.5">
              {ACCENT_COLOR_PRESETS.map((c) => (
                <button
                  key={c.bg}
                  type="button"
                  onClick={() => onUpdate({ accentColor: c.bg, accentTextColor: c.fg })}
                  className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${
                    editingTheme.accentColor === c.bg
                      ? "border-white scale-110 ring-2 ring-white/30"
                      : "border-white/20"
                  }`}
                  style={{ backgroundColor: c.bg }}
                />
              ))}
            </div>
            <div
              className="flex items-center gap-1"
              title="Cor do texto dentro do botão de destaque"
            >
              <span className="text-[10px] text-gray-400">Texto:</span>
              {ACCENT_TEXT_OPTIONS.map((fg) => (
                <button
                  key={fg.val}
                  type="button"
                  onClick={() => onUpdate({ accentTextColor: fg.val })}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                    editingTheme.accentTextColor === fg.val
                      ? "border-red-500 bg-red-500/20 text-white"
                      : "border-gray-700 bg-gray-950 text-gray-400"
                  }`}
                >
                  {fg.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Fundo dos Cards de Pizza & Faixa Comemorativa */}
        <div className="p-3 bg-gray-900 rounded-xl border border-gray-800 space-y-2 flex flex-col justify-between">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Fundo dos Cards de Produto
            </label>
            <select
              value={editingTheme.cardBg}
              onChange={(e) => onUpdate({ cardBg: e.target.value })}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="rgba(45, 10, 14, 0.88)">Vinho Escuro Translúcido (Padrão)</option>
              <option value="rgba(20, 20, 25, 0.90)">Preto Ônix Fumê</option>
              <option value="rgba(20, 45, 25, 0.90)">Verde Floresta Nobre</option>
              <option value="rgba(26, 10, 46, 0.92)">Roxo Noite Profundo</option>
              <option value="rgba(42, 22, 16, 0.90)">Cacau / Chocolate Escuro</option>
              <option value="rgba(0, 0, 0, 0.75)">Preto Translúcido Suave</option>
            </select>
          </div>
          <div className="pt-1">
            <label className="block text-[10px] font-semibold text-gray-400 mb-1">
              Faixa Sazonal no Topo:
            </label>
            <select
              value={editingTheme.holidayFlair}
              onChange={(e) => onUpdate({ holidayFlair: e.target.value as HolidayFlair })}
              className="w-full bg-gray-950 border border-gray-800 rounded-lg p-1.5 text-[11px] text-white focus:outline-none focus:border-red-500"
            >
              <option value="none">Sem faixa comemorativa</option>
              <option value="natal">🎄 Faixa de Natal</option>
              <option value="halloween">🎃 Faixa de Halloween</option>
              <option value="pascoa">🐰 Faixa de Páscoa</option>
              <option value="ano_novo">✨ Faixa de Ano Novo</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
