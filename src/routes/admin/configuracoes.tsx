import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Megaphone, Moon, Palette, QrCode, Save, ShieldCheck, Store } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminPageHeader, AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminThemeSection } from "@/components/admin/settings/AdminThemeSection";
import { MarketingSettingsSection } from "@/components/admin/settings/MarketingSettingsSection";
import { NotificationsSettingsSection } from "@/components/admin/settings/NotificationsSettingsSection";
import { OperationalSettingsSection } from "@/components/admin/settings/OperationalSettingsSection";
import { PixSettingsSection } from "@/components/admin/settings/PixSettingsSection";
import { PrivacySettingsSection } from "@/components/admin/settings/PrivacySettingsSection";
import { SecuritySettingsSection } from "@/components/admin/settings/SecuritySettingsSection";
import { StoreCustomizer } from "@/components/admin/theme/StoreCustomizer";
import { type StoreSettings, useStoreSettings } from "@/data/queries";
import { useAdminTheme } from "@/hooks/useAdminTheme";
import { getPixConfig, savePixConfig, type PixConfig } from "@/lib/commerce/pix";
import {
  getPushPermissionStatus,
  getWebhookConfig,
  saveWebhookConfig,
  type WhatsAppWebhookConfig,
} from "@/lib/core/notifications";
import { ensureWritten, supabase } from "@/lib/core/supabase";
import {
  getAutoHoursConfig,
  localDateKey,
  saveAutoHoursConfig,
  type AutoHoursConfig,
} from "@/lib/store/store-hours";
import { useStoreOps } from "@/lib/store/store-ops";

export const Route = createFileRoute("/admin/configuracoes")({
  component: AdminConfiguracoes,
});

type SettingsGroup =
  | "operacional"
  | "loja_custom"
  | "pix"
  | "notificacoes"
  | "marketing"
  | "admin_theme"
  | "seguranca";

const SETTINGS_NAV: {
  id: SettingsGroup;
  label: string;
  icon: typeof Store;
}[] = [
  { id: "operacional", label: "Loja & Horários", icon: Store },
  { id: "loja_custom", label: "Visual da Loja", icon: Palette },
  { id: "pix", label: "Pagamento PIX", icon: QrCode },
  { id: "notificacoes", label: "Notificações", icon: Bell },
  { id: "marketing", label: "Pós-Venda & Google", icon: Megaphone },
  { id: "admin_theme", label: "Tema do Painel", icon: Moon },
  { id: "seguranca", label: "Segurança & LGPD", icon: ShieldCheck },
];

function AdminConfiguracoes() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useStoreSettings();
  const { theme, setTheme: setAdminTheme } = useAdminTheme();

  const [activeGroup, setActiveGroup] = useState<SettingsGroup>("operacional");
  const [formData, setFormData] = useState<Partial<StoreSettings>>({});
  const [autoHours, setAutoHours] = useState<AutoHoursConfig>({
    enabled: false,
    openTime: "18:00",
    closeTime: "23:30",
    closedDays: [1],
  });
  const [pixConfig, setPixConfig] = useState<PixConfig>({
    pixKey: "",
    merchantName: "PIZZARIA CAPRICHO",
    merchantCity: "SAO PAULO",
  });
  const [webhookConfig, setWebhookConfig] = useState<WhatsAppWebhookConfig>({
    enabled: false,
    webhookUrl: "",
    apiToken: "",
    autoSendOnStatusChange: true,
  });
  const [pushStatus, setPushStatus] = useState<string>("default");
  const { ops, updateMarketingSettings } = useStoreOps();
  const [marketingForm, setMarketingForm] = useState(() => ops.marketingSettings);
  // Depois que a pessoa mexe no formulário, recarregar os dados (outro aparelho, voltar à aba)
  // não apaga o que ela digitou; `baseRef` guarda a versão de onde ela partiu.
  const editedRef = useRef(false);
  const baseRef = useRef<StoreSettings | null>(null);
  const markEdited = () => {
    // no 1º toque o formulário ainda é igual aos dados carregados: é a versão de partida
    if (!editedRef.current) baseRef.current = settings ?? null;
    editedRef.current = true;
  };

  useEffect(() => {
    if (!editedRef.current) setMarketingForm(ops.marketingSettings);
  }, [ops.marketingSettings]);

  useEffect(() => {
    setPushStatus(getPushPermissionStatus());
    if (editedRef.current) return;
    setWebhookConfig(getWebhookConfig());
    if (settings) {
      setFormData(settings);
      setAutoHours(getAutoHoursConfig(settings));
      setPixConfig(getPixConfig(settings));
    }
  }, [settings]);

  const toggleClosedDay = (dayVal: number) => {
    markEdited();
    setAutoHours((prev) => ({
      ...prev,
      closedDays: prev.closedDays.includes(dayVal)
        ? prev.closedDays.filter((d) => d !== dayVal)
        : [...prev.closedDays, dayVal],
    }));
  };

  const saveMutation = useMutation({
    mutationFn: async (updated: Partial<StoreSettings>) => {
      saveAutoHoursConfig(autoHours);
      savePixConfig(pixConfig);
      saveWebhookConfig(webhookConfig);
      updateMarketingSettings(marketingForm);
      // compara com a versão de onde a pessoa partiu, não com a recarregada de outro aparelho
      const base = baseRef.current ?? settings;
      const justEnabledAutoHours = !base?.auto_hours_enabled && autoHours.enabled;
      const isOpenChanged = updated.is_open !== base?.is_open;
      // Só as colunas que a pessoa mudou nesta tela: o resto pode ter sido mudado em outro
      // aparelho desde que ela abriu (ex.: "fechar loja" no celular, banners)
      const changedColumns = Object.fromEntries(
        Object.entries(updated).filter(
          ([key, value]) =>
            key !== "site_media" &&
            JSON.stringify(value) !== JSON.stringify(base?.[key as keyof StoreSettings]),
        ),
      ) as Partial<StoreSettings>;
      // site_media: o banco junta as chaves (gatilho merge_site_media); a abertura manual só é
      // regravada quando esta tela mexe nela
      const siteMedia: NonNullable<StoreSettings["site_media"]> = {};
      if (JSON.stringify(pixConfig) !== JSON.stringify(getPixConfig(base)))
        siteMedia.pix = pixConfig;
      if (!autoHours.enabled || justEnabledAutoHours || isOpenChanged) {
        siteMedia.manualOverride =
          !autoHours.enabled || justEnabledAutoHours ? null : updated.is_open ? "open" : "closed";
        siteMedia.manualOverrideDate = localDateKey();
      }

      const autoHoursChanged =
        JSON.stringify(autoHours) !== JSON.stringify(getAutoHoursConfig(base));
      const payload: Partial<StoreSettings> = {
        ...changedColumns,
        ...(autoHoursChanged
          ? {
              auto_hours_enabled: autoHours.enabled,
              open_time: autoHours.openTime,
              close_time: autoHours.closeTime,
              closed_days: autoHours.closedDays,
            }
          : {}),
        site_media: siteMedia,
      };
      await ensureWritten(supabase.from("store_settings").update(payload).eq("id", 1).select("id"));
    },
    onSuccess: () => {
      editedRef.current = false; // próxima recarga traz o que foi salvo
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Configurações salvas com sucesso!");
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : String(err);
      toast.error("Erro ao salvar configurações: " + msg);
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const showGroup = (group: SettingsGroup) => activeGroup === group;

  return (
    <AdminShell active="configuracoes">
      <div className="p-5 md:p-8 lg:p-10">
        <div className="max-w-6xl mx-auto">
          <AdminPageHeader
            eyebrow="Sistema"
            title="Configurações da Loja"
            description="Horários de atendimento, personalização visual, pagamento PIX, notificações e tema do painel."
          />

          {/* Navegação horizontal compacta no Mobile/Tablet */}
          <div className="lg:hidden flex flex-wrap items-center gap-1.5 p-1.5 bg-gray-950 rounded-2xl border border-gray-800 mb-6">
            {SETTINGS_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeGroup === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveGroup(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                    isActive
                      ? "bg-red-600 text-white shadow-sm"
                      : "text-gray-400 hover:text-white hover:bg-gray-900"
                  }`}
                >
                  <Icon size={14} aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-[230px_1fr] gap-6 items-start">
            {/* Navegação lateral estilo Linear/Vercel em telas grandes */}
            <aside
              aria-label="Seções de configurações"
              className="hidden lg:flex flex-col gap-1 sticky top-6 rounded-2xl border border-gray-800 bg-gray-950 p-2"
            >
              {SETTINGS_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = activeGroup === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveGroup(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                      isActive
                        ? "bg-red-600/15 text-red-400 border border-red-500/25"
                        : "text-gray-400 hover:text-white hover:bg-gray-900 border border-transparent"
                    }`}
                  >
                    <Icon size={15} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </aside>

            {/* Conteúdo das configurações */}
            <div className="min-w-0 space-y-6">
              {showGroup("loja_custom") && (
                <div className="space-y-4">
                  <StoreCustomizer />
                </div>
              )}

              {isLoading ? (
                <div className="text-gray-400 text-center py-12 bg-gray-950 rounded-2xl border border-gray-800 text-sm">
                  Carregando configurações operacionais…
                </div>
              ) : (
                <form onSubmit={handleSave} className="space-y-6">
                  {showGroup("operacional") && (
                    <OperationalSettingsSection
                      formData={formData}
                      onUpdateFormData={(patch) => {
                        markEdited();
                        setFormData((prev) => ({ ...prev, ...patch }));
                      }}
                      autoHours={autoHours}
                      onUpdateAutoHours={(patch) => {
                        markEdited();
                        setAutoHours((prev) => ({ ...prev, ...patch }));
                      }}
                      onToggleClosedDay={toggleClosedDay}
                    />
                  )}

                  {showGroup("pix") && (
                    <PixSettingsSection
                      pixConfig={pixConfig}
                      onUpdatePix={(patch) => {
                        markEdited();
                        setPixConfig((prev) => ({ ...prev, ...patch }));
                      }}
                    />
                  )}

                  {showGroup("notificacoes") && (
                    <NotificationsSettingsSection
                      pushStatus={pushStatus}
                      onPushStatusChange={setPushStatus}
                      webhookConfig={webhookConfig}
                      onUpdateWebhook={(patch) => {
                        markEdited();
                        setWebhookConfig((prev) => ({ ...prev, ...patch }));
                      }}
                    />
                  )}

                  {showGroup("admin_theme") && (
                    <AdminThemeSection theme={theme} onSelectTheme={setAdminTheme} />
                  )}

                  {showGroup("marketing") && (
                    <MarketingSettingsSection
                      marketingForm={marketingForm}
                      onUpdateMarketing={(patch) => {
                        markEdited();
                        setMarketingForm((prev) => ({ ...prev, ...patch }));
                      }}
                    />
                  )}

                  {showGroup("seguranca") && (
                    <>
                      <SecuritySettingsSection />
                      <PrivacySettingsSection />
                    </>
                  )}

                  {activeGroup !== "loja_custom" && activeGroup !== "seguranca" && (
                    <div className="sticky bottom-4 z-20 flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={saveMutation.isPending}
                        className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 shadow-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                      >
                        <Save size={17} aria-hidden="true" />
                        {saveMutation.isPending ? "Salvando alterações…" : "Salvar Configurações"}
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
