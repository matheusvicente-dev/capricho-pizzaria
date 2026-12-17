import { Clock, Store } from "lucide-react";
import type { StoreSettings } from "@/data/queries";
import { WEEKDAYS, type AutoHoursConfig } from "@/lib/store/store-hours";

interface OperationalSettingsSectionProps {
  formData: Partial<StoreSettings>;
  onUpdateFormData: (patch: Partial<StoreSettings>) => void;
  autoHours: AutoHoursConfig;
  onUpdateAutoHours: (patch: Partial<AutoHoursConfig>) => void;
  onToggleClosedDay: (dayVal: number) => void;
}

export function OperationalSettingsSection({
  formData,
  onUpdateFormData,
  autoHours,
  onUpdateAutoHours,
  onToggleClosedDay,
}: OperationalSettingsSectionProps) {
  return (
    <div className="p-6 bg-gray-950 rounded-2xl border border-gray-800 space-y-6">
      <div className="flex items-center gap-2.5 border-b border-gray-800 pb-3">
        <Store className="text-red-500" size={20} />
        <div>
          <h3 className="text-base font-bold text-white">Operacional & Atendimento da Loja</h3>
          <p className="text-xs text-gray-400">
            Status de recebimento de pedidos, número do WhatsApp e horários de funcionamento.
          </p>
        </div>
      </div>

      {/* Ligar / Desligar Loja */}
      <div className="flex items-center justify-between p-4 bg-gray-900 rounded-xl border border-gray-800">
        <div>
          <h4 className="text-sm font-bold text-white">Status da Loja</h4>
          <p className="text-xs text-gray-400">
            Abre ou fecha a loja imediatamente no site, independente do horário automático.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onUpdateFormData({ is_open: !formData.is_open })}
          className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors cursor-pointer ${
            formData.is_open ? "bg-green-500" : "bg-red-600"
          }`}
        >
          <span
            className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
              formData.is_open ? "translate-x-7" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* Número do WhatsApp */}
      <div>
        <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
          Número do WhatsApp da Loja (apenas números com DDD)
        </label>
        <input
          required
          value={formData.whatsapp_number || ""}
          onChange={(e) =>
            onUpdateFormData({
              whatsapp_number: e.target.value.replace(/\D/g, ""),
            })
          }
          className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 font-mono"
          placeholder="Ex: 5512997739886"
        />
        <p className="text-[11px] text-gray-500 mt-1">
          Para este número serão direcionados os pedidos feitos no carrinho do cliente.
        </p>
      </div>

      {/* Mensagem de Horário no Site */}
      <div>
        <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
          Horário de Funcionamento (Mensagem exibida no site)
        </label>
        <input
          required
          value={formData.opening_hours || ""}
          onChange={(e) => onUpdateFormData({ opening_hours: e.target.value })}
          className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-red-500"
          placeholder="Ex: Terça a Domingo das 18h às 23:30h"
        />
        <p className="text-[11px] text-gray-500 mt-1">
          Exibido no topo do site e no rodapé para informar os clientes.
        </p>
      </div>

      {/* Bloqueio Automático por Horário */}
      <div className="p-4 bg-gray-900 rounded-xl border border-gray-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-600/10 text-red-400 border border-red-500/20">
              <Clock size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Bloqueio Automático por Horário</h4>
              <p className="text-xs text-gray-400">
                Abre e fecha pedidos automaticamente de acordo com o relógio e dias de folga.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateAutoHours({ enabled: !autoHours.enabled })}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
              autoHours.enabled ? "bg-green-500" : "bg-gray-700"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                autoHours.enabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {autoHours.enabled && (
          <div className="pt-4 border-t border-gray-800 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Horário de Abertura
              </label>
              <input
                type="time"
                value={autoHours.openTime}
                onChange={(e) => onUpdateAutoHours({ openTime: e.target.value })}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Horário de Fechamento
              </label>
              <input
                type="time"
                value={autoHours.closeTime}
                onChange={(e) => onUpdateAutoHours({ closeTime: e.target.value })}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:border-red-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                Dias em que a Pizzaria FECHA (Folgas)
              </label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const isClosed = autoHours.closedDays.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => onToggleClosedDay(day.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        isClosed
                          ? "bg-red-600/20 text-red-400 border-red-500/40"
                          : "bg-gray-950 text-gray-400 border-gray-800 hover:text-white"
                      }`}
                    >
                      {day.full} {isClosed ? "(Fechado)" : "(Aberto)"}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
