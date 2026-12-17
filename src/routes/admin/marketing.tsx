import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertTriangle, Award, CheckCircle2, Clock, Download, Settings, Users } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, AdminShell } from "@/components/admin/layout/AdminShell";
import { CampaignCardsGrid } from "@/components/admin/marketing/CampaignCardsGrid";
import { CampaignDispatchModal } from "@/components/admin/marketing/CampaignDispatchModal";
import { CustomersCrmTable } from "@/components/admin/marketing/CustomersCrmTable";
import { MarketingSettingsModal } from "@/components/admin/marketing/MarketingSettingsModal";
import {
  buildCampaignMessage,
  buildCustomerProfiles,
  computeCrmMetrics,
  exportCustomersCsv,
  filterAndSortCustomers,
  type CampaignType,
  type CustomerProfile,
  type SegmentFilter,
  type SortByOption,
} from "@/components/admin/marketing/crm";
import { buildWhatsAppDirectLink, useOrdersHistory } from "@/lib/orders";
import {
  isDefaultGoogleReviewUrl,
  type MarketingSettings,
  useStoreOps,
} from "@/lib/store/store-ops";

export const Route = createFileRoute("/admin/marketing")({
  component: AdminMarketingPage,
});

function AdminMarketingPage() {
  // shortcut: baixa o histórico inteiro (pedidos ficam 12 meses); se passar de ~20 mil, agregar no banco
  const { orders } = useOrdersHistory(null);
  const { ops, updateMarketingSettings } = useStoreOps();

  const [searchQuery, setSearchQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<SegmentFilter>("all");
  const [sortBy, setSortBy] = useState<SortByOption>("recent");

  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
  const [campaignType, setCampaignType] = useState<CampaignType>("recovery");
  const [customMessageText, setCustomMessageText] = useState("");

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [configForm, setConfigForm] = useState<MarketingSettings>(() => ops.marketingSettings);

  const customers = useMemo(() => buildCustomerProfiles(orders), [orders]);
  const metrics = useMemo(() => computeCrmMetrics(customers, orders), [customers, orders]);
  const filteredCustomers = useMemo(
    () => filterAndSortCustomers(customers, segmentFilter, searchQuery, sortBy),
    [customers, segmentFilter, searchQuery, sortBy],
  );

  const handleOpenWhatsAppModal = (
    customer: CustomerProfile,
    defaultType: CampaignType = "recovery",
  ) => {
    // LGPD: promoção só para quem marcou o aceite no pedido; pesquisa de satisfação é pós-venda
    if (!customer.marketingOptIn && defaultType !== "satisfaction") {
      toast.error(
        `${customer.name} não aceitou receber promoções. Só a pesquisa pós-venda é permitida.`,
      );
      return;
    }
    setSelectedCustomer(customer);
    setCampaignType(defaultType);
    setCustomMessageText(buildCampaignMessage(customer, defaultType, ops.marketingSettings));
  };

  const handleSendWhatsApp = () => {
    if (!selectedCustomer) return;
    if (!selectedCustomer.marketingOptIn && campaignType !== "satisfaction") {
      toast.error("Este cliente não aceitou receber promoções no WhatsApp.");
      return;
    }
    const text =
      customMessageText ||
      buildCampaignMessage(selectedCustomer, campaignType, ops.marketingSettings);
    const url = buildWhatsAppDirectLink(selectedCustomer.phone, text);
    window.open(url, "_blank");
    toast.success(`Mensagem aberta no WhatsApp para ${selectedCustomer.name}!`);
    setSelectedCustomer(null);
  };

  const handleOpenSettingsModal = () => {
    setConfigForm(ops.marketingSettings);
    setIsSettingsModalOpen(true);
  };

  const handleSaveSettings = () => {
    updateMarketingSettings(configForm);
    setIsSettingsModalOpen(false);
    toast.success("Configurações de Marketing salvas com sucesso!");
  };

  const handleExportCSV = () => {
    exportCustomersCsv(filteredCustomers);
    toast.success("Base de clientes exportada com sucesso!");
  };

  return (
    <AdminShell active="marketing">
      <div className="p-5 md:p-8 lg:p-10">
        <div className="max-w-7xl mx-auto space-y-6">
          <AdminPageHeader
            eyebrow="CRM & Pós-Venda"
            title="Marketing & Clientes"
            description="Recupere clientes inativos, fidelize clientes VIPs e colete avaliações 5 estrelas no Google pelo WhatsApp."
            actions={
              <>
                <button
                  type="button"
                  onClick={handleOpenSettingsModal}
                  className="inline-flex items-center gap-1.5 bg-gray-950 hover:bg-gray-900 text-gray-200 border border-gray-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                >
                  <Settings size={14} aria-hidden="true" />
                  Configurar Google Reviews
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                >
                  <Download size={14} aria-hidden="true" />
                  Exportar Clientes (.CSV)
                </button>
              </>
            }
          />

          {isDefaultGoogleReviewUrl(ops.marketingSettings.googleReviewUrl) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-amber-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0 text-amber-400"
                  aria-hidden="true"
                />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-amber-300">
                    Link real de avaliação no Google ainda não configurado
                  </p>
                  <p className="text-amber-200/85 mt-0.5">
                    As mensagens de pós-venda ainda usam o link de exemplo padrão. Cole o link
                    oficial do Google Meu Negócio para enviar os clientes direto para suas
                    avaliações.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleOpenSettingsModal}
                className="shrink-0 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs px-3.5 py-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Configurar Google Reviews
              </button>
            </div>
          )}

          {/* CARDS DE MÉTRICAS DO CRM */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-gray-950 border border-gray-800 hover:border-gray-700 rounded-2xl p-4 shadow-sm transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Users size={13} className="text-sky-400" aria-hidden="true" /> Total na Base
                </span>
                <span className="h-2 w-2 rounded-full bg-sky-400" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-white mt-2 tabular-nums">{metrics.total}</p>
              <span className="text-[11px] text-gray-400">clientes cadastrados</span>
            </div>

            <div className="bg-gray-950 border border-gray-800 hover:border-amber-500/40 rounded-2xl p-4 shadow-sm transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Award size={13} className="text-amber-400" aria-hidden="true" /> Clientes VIPs
                </span>
                <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-amber-400 mt-2 tabular-nums">{metrics.vips}</p>
              <span className="text-[11px] text-gray-400">maiores compradores</span>
            </div>

            <div className="bg-gray-950 border border-gray-800 hover:border-emerald-500/40 rounded-2xl p-4 shadow-sm transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-400" aria-hidden="true" /> Ativos
                  (&le; 15d)
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-emerald-400 mt-2 tabular-nums">
                {metrics.active}
              </p>
              <span className="text-[11px] text-gray-400">pediram recentemente</span>
            </div>

            <div className="bg-gray-950 border border-gray-800 hover:border-yellow-500/40 rounded-2xl p-4 shadow-sm transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock size={13} className="text-yellow-400" aria-hidden="true" /> Em Risco
                  (16–30d)
                </span>
                <span className="h-2 w-2 rounded-full bg-yellow-400" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-yellow-400 mt-2 tabular-nums">
                {metrics.atRisk}
              </p>
              <span className="text-[11px] text-gray-400">esquentando para esfriar</span>
            </div>

            <div className="bg-gray-950 border border-gray-800 hover:border-rose-500/40 rounded-2xl p-4 shadow-sm col-span-2 sm:col-span-1 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle size={13} className="text-rose-400" aria-hidden="true" /> Inativos
                  (&gt; 30d)
                </span>
                <span className="h-2 w-2 rounded-full bg-rose-400" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-rose-400 mt-2 tabular-nums">
                {metrics.inactive}
              </p>
              <span className="text-[11px] text-gray-400">prontos para recuperação</span>
            </div>
          </div>

          {/* 4 CAMPANHAS PRONTAS DE DISPARO RÁPIDO */}
          <CampaignCardsGrid metrics={metrics} onSelectSegment={setSegmentFilter} />

          {/* TABELA INTELIGENTE DE CLIENTES */}
          <CustomersCrmTable
            customers={filteredCustomers}
            metrics={metrics}
            segmentFilter={segmentFilter}
            onSegmentFilterChange={setSegmentFilter}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            onOpenWhatsAppModal={handleOpenWhatsAppModal}
          />
        </div>
      </div>

      {/* MODAL: DISPARO DE MENSAGEM PERSONALIZADA NO WHATSAPP */}
      {selectedCustomer && (
        <CampaignDispatchModal
          customer={selectedCustomer}
          campaignType={campaignType}
          customMessageText={customMessageText}
          marketingSettings={ops.marketingSettings}
          onSelectTemplate={(type, nextText) => {
            setCampaignType(type);
            setCustomMessageText(nextText);
          }}
          onCustomMessageChange={setCustomMessageText}
          onClose={() => setSelectedCustomer(null)}
          onSend={handleSendWhatsApp}
        />
      )}

      {/* MODAL: CONFIGURAÇÕES DE MARKETING & GOOGLE */}
      {isSettingsModalOpen && (
        <MarketingSettingsModal
          configForm={configForm}
          onUpdateConfigForm={(patch) => setConfigForm((prev) => ({ ...prev, ...patch }))}
          onClose={() => setIsSettingsModalOpen(false)}
          onSave={handleSaveSettings}
        />
      )}
    </AdminShell>
  );
}
