import { Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import type { AdminTheme } from "@/hooks/useAdminTheme";

interface AdminThemeSectionProps {
  theme: AdminTheme;
  onSelectTheme: (theme: AdminTheme) => void;
}

export function AdminThemeSection({ theme, onSelectTheme }: AdminThemeSectionProps) {
  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-4">
      <div className="flex items-center gap-2.5 border-b border-gray-800 pb-3">
        <Moon className="text-purple-400" size={20} />
        <div>
          <h3 className="text-base font-bold text-white">
            Aparência & Tema do Painel Administrativo
          </h3>
          <p className="text-xs text-gray-400">
            Escolha entre o tema escuro padrão ou o tema claro para o visual de controle e pedidos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Opção Escuro (Padrão) */}
        <button
          type="button"
          onClick={() => {
            onSelectTheme("dark");
            toast.success("Tema Escuro ativado!");
          }}
          className={`flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer ${
            theme === "dark"
              ? "bg-gray-900 border-red-500 ring-2 ring-red-500/20 shadow-lg"
              : "bg-gray-900/60 border-gray-800 hover:border-gray-700"
          }`}
        >
          <div
            className={`p-2.5 rounded-lg shrink-0 ${theme === "dark" ? "bg-red-500/20 text-red-400" : "bg-gray-800 text-gray-400"}`}
          >
            <Moon size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-white">Tema Escuro</span>
              <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-semibold border border-red-500/30">
                Padrão
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Fundo escuro de alto contraste, ideal para uso noturno, cozinha e monitores KDS.
            </p>
          </div>
        </button>

        {/* Opção Claro */}
        <button
          type="button"
          onClick={() => {
            onSelectTheme("light");
            toast.success("Tema Claro ativado!");
          }}
          className={`flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer ${
            theme === "light"
              ? "bg-gray-900 border-red-500 ring-2 ring-red-500/20 shadow-lg"
              : "bg-gray-900/60 border-gray-800 hover:border-gray-700"
          }`}
        >
          <div
            className={`p-2.5 rounded-lg shrink-0 ${theme === "light" ? "bg-amber-500/20 text-amber-500" : "bg-gray-800 text-gray-400"}`}
          >
            <Sun size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-white">Tema Claro</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-semibold border border-emerald-500/30">
                Disponível
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Visual claro, limpo e suave, ideal para recepção, escritório e ambientes iluminados.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
