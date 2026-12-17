import { useState } from "react";
import { Check, Layers, Pencil, Plus, Trash2, X } from "lucide-react";
import { BrandLogo } from "@/components/site/BrandLogo";
import { generateBackgroundCss, type StoreThemeConfig } from "@/lib/store/store-theme";

interface SavedProfilesSectionProps {
  activeTheme: StoreThemeConfig;
  editingTheme: StoreThemeConfig;
  customProfiles: StoreThemeConfig[];
  onSaveProfile: (name: string) => void;
  onSelectProfile: (profile: StoreThemeConfig) => void;
  onApplyTheme: (profile: StoreThemeConfig) => void;
  onRenameProfile: (profile: StoreThemeConfig, newName: string) => boolean;
  onDeleteProfile: (profileId: string, name: string) => void;
}

export function SavedProfilesSection({
  activeTheme,
  editingTheme,
  customProfiles,
  onSaveProfile,
  onSelectProfile,
  onApplyTheme,
  onRenameProfile,
  onDeleteProfile,
}: SavedProfilesSectionProps) {
  const [newProfileName, setNewProfileName] = useState("");
  const [renamingProfileId, setRenamingProfileId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const handleSubmitNewProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(newProfileName);
    setNewProfileName("");
  };

  const handleStartRename = (profile: StoreThemeConfig) => {
    setRenamingProfileId(profile.id);
    setRenameValue(profile.name);
  };

  const handleConfirmRename = (profile: StoreThemeConfig) => {
    if (onRenameProfile(profile, renameValue)) {
      setRenamingProfileId(null);
      setRenameValue("");
    }
  };

  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0">
          <Layers size={18} className="text-red-400 shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0">
            <h4 className="text-base font-bold text-white">Seus Perfis Salvos</h4>
            <p className="text-xs text-gray-400">
              Salve as combinações criadas no Editor de Elementos acima (ex: "Perfil 1 - Noite de
              Pizza", "Promoção Especial") para alternar quando quiser.
            </p>
          </div>
        </div>

        {/* FORMULÁRIO RÁPIDO PARA SALVAR CONFIGURAÇÃO ATUAL */}
        <form
          onSubmit={handleSubmitNewProfile}
          className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 w-full lg:w-auto"
        >
          <input
            type="text"
            placeholder="Nome do perfil (ex: Perfil 1)..."
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            className="flex-1 sm:w-52 bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-red-400 hover:text-red-300 border border-red-500/30 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer"
          >
            <Plus size={14} /> Salvar Perfil Atual
          </button>
        </form>
      </div>

      {customProfiles.length === 0 ? (
        <div className="p-6 text-center text-gray-500 text-xs border border-dashed border-gray-800 rounded-xl">
          Nenhum perfil customizado salvo ainda. Ajuste as opções no{" "}
          <strong>Editor de Elementos</strong> acima e clique em{" "}
          <strong>"Salvar Perfil Atual"</strong> para guardar suas próprias criações!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {customProfiles.map((profile) => {
            const isCurrentlyActive = activeTheme.id === profile.id;
            const isCurrentlyEditing = editingTheme.id === profile.id;
            const isRenaming = renamingProfileId === profile.id;
            const profileBg = generateBackgroundCss(profile);
            return (
              <div
                key={profile.id}
                onClick={() => onSelectProfile(profile)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all relative flex flex-col justify-between ${
                  isCurrentlyEditing
                    ? "bg-gray-900 border-red-500 ring-2 ring-red-500/20 shadow-lg"
                    : "bg-gray-900/60 border-gray-800 hover:border-gray-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    {isRenaming ? (
                      <div
                        className="flex items-center gap-1.5 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleConfirmRename(profile);
                            } else if (e.key === "Escape") {
                              setRenamingProfileId(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 min-w-0 bg-gray-950 border border-red-500 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleConfirmRename(profile)}
                          className="p-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 border border-emerald-500/30 transition-colors shrink-0"
                          title="Confirmar novo nome"
                        >
                          <Check size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingProfileId(null)}
                          className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white transition-colors shrink-0"
                          title="Cancelar"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="font-bold text-sm text-white truncate max-w-[165px]">
                          {profile.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartRename(profile);
                            }}
                            className="text-gray-400 hover:text-amber-400 p-1 rounded hover:bg-amber-500/10 transition-colors"
                            title="Renomear este perfil"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteProfile(profile.id, profile.name);
                            }}
                            className="text-gray-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-colors"
                            title="Excluir este perfil"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Mini prévia do perfil salvo */}
                  <div
                    className="theme-preview-dark w-full h-12 rounded-lg border border-white/15 mb-3 px-3 flex items-center justify-between overflow-hidden"
                    style={{
                      backgroundColor: profileBg.backgroundColor,
                      backgroundImage: profileBg.backgroundImage,
                      backgroundSize: profileBg.backgroundSize,
                      backgroundPosition: profileBg.backgroundPosition,
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <BrandLogo className="h-6 w-6 shrink-0" />
                      <span
                        className="text-xs font-bold text-white truncate drop-shadow"
                        style={{ fontFamily: profile.fontDisplay }}
                      >
                        Capricho
                      </span>
                    </div>
                    <span
                      className="px-2 py-0.5 text-[9px] font-bold shrink-0"
                      style={{
                        backgroundColor: profile.accentColor,
                        color: profile.accentTextColor,
                        borderRadius: profile.borderRadius,
                      }}
                    >
                      Pedir
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                      style={{ backgroundColor: profile.bgBase }}
                    />
                    <div
                      className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                      style={{ backgroundColor: profile.accentColor }}
                    />
                    <span className="text-[10px] text-gray-400 font-mono truncate">
                      {profile.fontDisplay} • {profile.borderRadius}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-800/80 flex items-center justify-between">
                  {isCurrentlyActive ? (
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <Check size={10} /> Ativo
                    </span>
                  ) : (
                    <span className="text-[10px] text-gray-400">Clique para pré-visualizar</span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onApplyTheme(profile);
                    }}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors"
                  >
                    Ativar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
