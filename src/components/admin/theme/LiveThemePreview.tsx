import { Eye, Pizza, ShoppingBag, ShoppingCart } from "lucide-react";
import { BrandLogo } from "@/components/site/BrandLogo";
import { generateBackgroundCss, type StoreThemeConfig } from "@/lib/store/store-theme";

interface LiveThemePreviewProps {
  editingTheme: StoreThemeConfig;
}

export function LiveThemePreview({ editingTheme }: LiveThemePreviewProps) {
  const previewBg = generateBackgroundCss(editingTheme);

  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
          <Eye size={15} />
          Prévia em Tempo Real da Loja (Logo, Fontes, Fundo, Cores e Botões)
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
          <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-800">
            Título: <strong className="text-white">{editingTheme.fontDisplay}</strong>
          </span>
          <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-800">
            Destaque: <strong className="text-white">{editingTheme.fontScript}</strong>
          </span>
          <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-800">
            Corpo: <strong className="text-white">{editingTheme.fontBody}</strong>
          </span>
          <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-800">
            Bordas: <strong className="text-white">{editingTheme.borderRadius}</strong>
          </span>
        </div>
      </div>

      {/* PALCO SIMULANDO O SITE REAL DA PIZZARIA */}
      <div
        className="theme-preview-dark relative rounded-2xl overflow-hidden transition-all duration-300 border border-white/15 shadow-2xl"
        style={{
          backgroundColor: previewBg.backgroundColor,
          backgroundImage: previewBg.backgroundImage,
          backgroundSize: previewBg.backgroundSize,
          backgroundPosition: previewBg.backgroundPosition,
        }}
      >
        {/* FAIXA TEMÁTICA COMEMORATIVA SE ATIVA */}
        {editingTheme.holidayFlair !== "none" && (
          <div className="bg-black/65 backdrop-blur-sm border-b border-white/15 text-[11px] font-semibold text-white py-1.5 px-3 text-center tracking-wide">
            {editingTheme.holidayFlair === "natal" &&
              "🎄 Boas Festas! Clima de Natal na Capricho Pizzaria."}
            {editingTheme.holidayFlair === "halloween" &&
              "🎃 Edição de Halloween! Pizzas assustadoramente recheadas."}
            {editingTheme.holidayFlair === "pascoa" &&
              "🐰 Páscoa Especial: Conheça nossas pizzas doces artesanais."}
            {editingTheme.holidayFlair === "ano_novo" &&
              "✨ Um Ano Novo Dourado e Próspero da Família Capricho!"}
          </div>
        )}

        {/* MINI NAVBAR SIMULADA COM LOGO DA PIZZARIA */}
        <div className="flex items-center justify-between px-5 py-3 bg-black/25 backdrop-blur-md border-b border-white/10">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-10 w-10 drop-shadow-md" />
            <div>
              <span
                className="text-sm font-bold text-white block leading-tight"
                style={{ fontFamily: editingTheme.fontDisplay }}
              >
                Capricho Pizzaria
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300 font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Aberta agora
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="p-2 border text-white/90"
              style={{
                borderColor: editingTheme.borderColor,
                borderRadius: editingTheme.borderRadius,
                backgroundColor: "rgba(0,0,0,0.25)",
              }}
            >
              <ShoppingCart size={14} />
            </div>
            <span
              className="px-3 py-1.5 text-[11px] font-bold shadow-sm"
              style={{
                backgroundColor: editingTheme.accentColor,
                color: editingTheme.accentTextColor,
                borderRadius: editingTheme.borderRadius,
                fontFamily: editingTheme.fontBody,
              }}
            >
              Cardápio Online
            </span>
          </div>
        </div>

        {/* CONTEÚDO PRINCIPAL DO PREVIEW: LOGO + TÍTULO + SLOGAN + CARD DE PRODUTO */}
        <div className="p-6 flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* IDENTIDADE VISUAL: LOGO + TÍTULO + SLOGAN */}
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left z-10">
            <div className="p-3 rounded-2xl bg-black/25 backdrop-blur-sm border border-white/15 shadow-xl shrink-0">
              <BrandLogo className="h-16 w-16 sm:h-20 sm:w-20 drop-shadow-lg" />
            </div>
            <div className="space-y-1">
              <span
                className="text-[11px] uppercase tracking-widest text-white/80 font-semibold block"
                style={{ fontFamily: editingTheme.fontBody }}
              >
                Forno a Lenha & Tradição desde Caraguatatuba
              </span>
              <h1
                className="text-2xl sm:text-3xl font-black text-white drop-shadow-md leading-tight"
                style={{ fontFamily: editingTheme.fontDisplay }}
              >
                Capricho Pizzaria
              </h1>
              <p
                className="text-lg sm:text-xl italic drop-shadow"
                style={{
                  fontFamily: editingTheme.fontScript,
                  color: editingTheme.accentColor,
                }}
              >
                A melhor pizza artesanal feita no capricho!
              </p>
            </div>
          </div>

          {/* SIMULAÇÃO DE CARD DE PRODUTO */}
          <div
            className="w-full max-w-sm p-4 border transition-all shadow-2xl z-10 shrink-0"
            style={{
              backgroundColor: editingTheme.cardBg,
              color: editingTheme.cardText,
              borderColor: editingTheme.borderColor,
              borderRadius: editingTheme.borderRadius,
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1"
                style={{
                  color: editingTheme.accentColor,
                  fontFamily: editingTheme.fontBody,
                }}
              >
                <Pizza size={14} /> Pizza Tradicional
              </span>
              <span className="text-[10px] bg-red-500/25 text-red-200 px-2 py-0.5 rounded-full font-bold border border-red-400/30">
                Mais Pedida 🔥
              </span>
            </div>

            <h4
              className="text-lg font-bold text-white mb-1"
              style={{ fontFamily: editingTheme.fontDisplay }}
            >
              Calabresa com Catupiry
            </h4>
            <p
              className="text-xs text-gray-200/90 mb-3 line-clamp-2"
              style={{ fontFamily: editingTheme.fontBody }}
            >
              Molho de tomate artesanal, calabresa fatiada defumada, cebola fresca e Catupiry
              Original gratinado.
            </p>

            <div className="flex items-center justify-between pt-2.5 border-t border-white/15">
              <div style={{ fontFamily: editingTheme.fontBody }}>
                <span className="text-[10px] text-gray-300 block">Grande (8 fatias)</span>
                <span
                  className="text-base font-extrabold"
                  style={{ color: editingTheme.accentColor }}
                >
                  R$ 74,00
                </span>
              </div>
              <button
                type="button"
                className="px-4 py-2 text-xs font-bold transition-transform active:scale-95 shadow-md flex items-center gap-1.5"
                style={{
                  backgroundColor: editingTheme.accentColor,
                  color: editingTheme.accentTextColor,
                  borderRadius: editingTheme.borderRadius,
                  fontFamily: editingTheme.fontBody,
                }}
              >
                <ShoppingBag size={13} />
                Adicionar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
