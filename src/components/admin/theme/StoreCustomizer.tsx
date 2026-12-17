import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Save, Sliders } from "lucide-react";
import { toast } from "sonner";
import { useStoreSettings } from "@/data/queries";
import { ensureWritten, supabase } from "@/lib/core/supabase";
import {
  DEFAULT_STORE_THEME,
  deleteCustomStoreProfile,
  getCustomStoreProfiles,
  resolveStoreTheme,
  saveCustomStoreProfile,
  setActiveStoreTheme,
  type StoreThemeConfig,
} from "@/lib/store/store-theme";
import { BackgroundRadiusSection } from "./BackgroundRadiusSection";
import { ColorPaletteSection } from "./ColorPaletteSection";
import { LiveThemePreview } from "./LiveThemePreview";
import { SavedProfilesSection } from "./SavedProfilesSection";
import { SeasonalThemesSection } from "./SeasonalThemesSection";
import { TypographySection } from "./TypographySection";

export function StoreCustomizer() {
  const queryClient = useQueryClient();
  const { data: settings } = useStoreSettings();
  const [activeTheme, setActiveThemeState] = useState<StoreThemeConfig>(() =>
    resolveStoreTheme(settings),
  );
  const [editingTheme, setEditingTheme] = useState<StoreThemeConfig>(() =>
    resolveStoreTheme(settings),
  );
  const [customProfiles, setCustomProfiles] = useState<StoreThemeConfig[]>(getCustomStoreProfiles);
  const [isEditorExpanded, setIsEditorExpanded] = useState(true);

  useEffect(() => {
    const current = resolveStoreTheme(settings);
    setActiveThemeState(current);
    setEditingTheme(current);
    setCustomProfiles(getCustomStoreProfiles());
  }, [settings]);

  const persistThemeToCloud = async (theme: StoreThemeConfig) => {
    try {
      await ensureWritten(
        supabase
          .from("store_settings")
          .update({ site_media: { theme } }) // o banco junta com o resto do site_media
          .eq("id", 1)
          .select("id"),
      );
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
    } catch (err) {
      console.warn("Aviso ao sincronizar tema no Supabase:", err);
      toast.warning("Tema aplicado localmente, mas não foi possível salvar na nuvem.");
    }
  };

  const handleUpdateEditingTheme = (patch: Partial<StoreThemeConfig>) => {
    setEditingTheme((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyTheme = (theme: StoreThemeConfig) => {
    setActiveStoreTheme(theme);
    setActiveThemeState(theme);
    setEditingTheme(theme);
    void persistThemeToCloud(theme);
    toast.success(`Tema "${theme.name}" aplicado à loja pública!`);
  };

  const handleResetToDefault = () => {
    setActiveStoreTheme(DEFAULT_STORE_THEME);
    setActiveThemeState(DEFAULT_STORE_THEME);
    setEditingTheme(DEFAULT_STORE_THEME);
    void persistThemeToCloud(DEFAULT_STORE_THEME);
    toast.success("Padrão Oficial Capricho restaurado com sucesso!");
  };

  const handleSaveAsNewProfile = (rawName: string) => {
    const name = rawName.trim() || `Perfil Customizado ${customProfiles.length + 1}`;
    const newProfile: StoreThemeConfig = {
      ...editingTheme,
      id: `custom_${Date.now()}`,
      name,
      isBuiltIn: false,
      isCustom: true,
    };
    const updated = saveCustomStoreProfile(newProfile);
    setCustomProfiles(updated);
    setActiveStoreTheme(newProfile);
    setActiveThemeState(newProfile);
    setEditingTheme(newProfile);
    void persistThemeToCloud(newProfile);
    toast.success(`Perfil "${name}" salvo e ativado!`);
  };

  const handleRenameProfile = (profile: StoreThemeConfig, rawNewName: string): boolean => {
    const trimmed = rawNewName.trim();
    if (!trimmed) {
      toast.error("Informe um nome válido para o perfil.");
      return false;
    }
    const updatedProfile: StoreThemeConfig = { ...profile, name: trimmed };
    const updatedList = saveCustomStoreProfile(updatedProfile);
    setCustomProfiles(updatedList);
    if (activeTheme.id === profile.id) {
      setActiveStoreTheme(updatedProfile);
      setActiveThemeState(updatedProfile);
      void persistThemeToCloud(updatedProfile);
    }
    if (editingTheme.id === profile.id) {
      setEditingTheme((prev) => ({ ...prev, name: trimmed }));
    }
    toast.success(`Perfil renomeado para "${trimmed}"!`);
    return true;
  };

  const handleDeleteProfile = (profileId: string, name: string) => {
    const updated = deleteCustomStoreProfile(profileId);
    setCustomProfiles(updated);
    if (activeTheme.id === profileId) {
      handleResetToDefault();
    }
    toast.success(`Perfil "${name}" excluído.`);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* 1. EDITOR DE ELEMENTOS (AJUSTE FINO) COM PRÉ-VISUALIZAÇÃO INTEGRADA */}
      <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800">
        <div
          onClick={() => setIsEditorExpanded((prev) => !prev)}
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none ${
            isEditorExpanded ? "border-b border-gray-800 pb-4 mb-6" : ""
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sliders size={18} className="text-red-400 shrink-0" />
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                Editor de Elementos (Ajuste Fino)
              </h4>
              <p className="text-xs text-gray-400">
                Modifique livremente cada elemento abaixo e acompanhe a prévia ao vivo da pizzaria
                imediatamente.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-gray-400 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-xl">
              Editando: <strong className="text-white">{editingTheme.name}</strong>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsEditorExpanded((prev) => !prev);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-800 text-xs font-semibold transition-colors cursor-pointer"
              title={
                isEditorExpanded
                  ? "Recolher bloco do Editor de Elementos"
                  : "Expandir bloco do Editor de Elementos"
              }
            >
              <span>{isEditorExpanded ? "Recolher" : "Expandir"}</span>
              {isEditorExpanded ? (
                <ChevronUp size={16} className="text-red-400" />
              ) : (
                <ChevronDown size={16} className="text-red-400" />
              )}
            </button>
          </div>
        </div>

        {isEditorExpanded && (
          <div className="space-y-6 animate-fade-in">
            <LiveThemePreview editingTheme={editingTheme} />
            <TypographySection editingTheme={editingTheme} onUpdate={handleUpdateEditingTheme} />
            <ColorPaletteSection editingTheme={editingTheme} onUpdate={handleUpdateEditingTheme} />
            <BackgroundRadiusSection
              editingTheme={editingTheme}
              onUpdate={handleUpdateEditingTheme}
            />

            {/* BOTÃO PRINCIPAL DE SALVAR/APLICAR NO SITE */}
            <div className="pt-4 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-gray-400">
                Dica: você pode aplicar na loja agora ou salvar essa combinação em{" "}
                <strong>Seus Perfis Salvos</strong> logo abaixo.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetToDefault}
                  className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-800 text-xs font-semibold transition-colors"
                >
                  Restaurar Padrão Oficial
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyTheme(editingTheme)}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-lg shadow-red-600/20"
                >
                  <Save size={15} /> Aplicar e Salvar no Site
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. SEUS PERFIS PERSONALIZADOS (CRIADOS PELO DONO) */}
      <SavedProfilesSection
        activeTheme={activeTheme}
        editingTheme={editingTheme}
        customProfiles={customProfiles}
        onSaveProfile={handleSaveAsNewProfile}
        onSelectProfile={setEditingTheme}
        onApplyTheme={handleApplyTheme}
        onRenameProfile={handleRenameProfile}
        onDeleteProfile={handleDeleteProfile}
      />

      {/* 3. PERFIS SAZONAIS & TEMAS DO CALENDÁRIO */}
      <SeasonalThemesSection
        activeTheme={activeTheme}
        editingTheme={editingTheme}
        onSelectTheme={setEditingTheme}
        onApplyTheme={handleApplyTheme}
      />
    </div>
  );
}
