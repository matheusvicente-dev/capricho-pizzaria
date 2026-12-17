import { Award, MessageCircle } from "lucide-react";
import {
  formatCurrencyBRL,
  type VipCustomerRankingItem,
} from "@/components/admin/analytics/metrics";

interface VipCustomersPanelProps {
  vipCustomersRanking: VipCustomerRankingItem[];
}

/** Displays the top 10 VIP customers in the selected period with 1-click WhatsApp CRM action. */
export function VipCustomersPanel({ vipCustomersRanking }: VipCustomersPanelProps) {
  return (
    <div className="bg-gray-950 rounded-xl border border-gray-800 p-6 shadow-lg mb-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-800 pb-4 mb-5">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Award className="text-amber-400" size={20} /> Ranking de Clientes Mais Fiéis (CRM VIP)
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Clientes que mais compraram no período selecionado. Envie um mimo ou cupom VIP em 1
            clique pelo WhatsApp!
          </p>
        </div>
        <span className="text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full">
          👑 Top {vipCustomersRanking.length} Clientes
        </span>
      </div>

      {vipCustomersRanking.length === 0 ? (
        <p className="text-center py-6 text-sm text-gray-500">
          Nenhum cliente registrado neste período.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-300">
            <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 uppercase">
              <tr>
                <th className="py-3 px-4">Posição & Cliente</th>
                <th className="py-3 px-4">Telefone</th>
                <th className="py-3 px-4 text-center">Pedidos</th>
                <th className="py-3 px-4 text-right">Total Gasto</th>
                <th className="py-3 px-4">Último Pedido</th>
                <th className="py-3 px-4 text-right">Ação CRM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/70">
              {vipCustomersRanking.map((cust, idx) => {
                const cleanDigits = cust.phone.replace(/\D/g, "");
                const whatsPhone =
                  cleanDigits.length >= 10
                    ? cleanDigits.startsWith("55")
                      ? cleanDigits
                      : `55${cleanDigits}`
                    : "";
                const vipMsg = encodeURIComponent(
                  `Olá, *${cust.name}*! 🍕❤️\n\nPassando para agradecer imensamente pela sua fidelidade e carinho de sempre com a *Capricho Pizzaria* (${cust.ordersCount} pedidos realizados conosco)! Clientes especiais como você fazem todo o nosso trabalho valer a pena. Muito obrigado pela confiança e preferência! ⭐`,
                );

                return (
                  <tr key={cust.key} className="hover:bg-gray-900/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                            idx === 0
                              ? "bg-amber-500 text-gray-950"
                              : idx === 1
                                ? "bg-gray-300 text-gray-950"
                                : idx === 2
                                  ? "bg-amber-700 text-white"
                                  : "bg-gray-800 text-gray-400"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div>
                          <span className="font-bold text-white block">{cust.name}</span>
                          <span className="text-[11px] text-gray-500 truncate block max-w-[220px]">
                            Último: {cust.lastItems}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-400">{cust.phone || "—"}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="bg-red-500/15 text-red-300 border border-red-500/30 px-2.5 py-0.5 rounded-full font-bold">
                        {cust.ordersCount}x
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-400">
                      R$ {formatCurrencyBRL(cust.totalSpent)}
                    </td>
                    <td className="py-3 px-4 text-gray-400">
                      {new Date(cust.lastOrderDate).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {whatsPhone ? (
                        <a
                          href={`https://wa.me/${whatsPhone}?text=${vipMsg}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                        >
                          <MessageCircle size={13} /> Enviar Cupom VIP
                        </a>
                      ) : (
                        <span className="text-gray-600 text-[11px]">Sem WhatsApp</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
