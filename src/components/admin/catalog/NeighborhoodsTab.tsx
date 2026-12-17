import { Edit2, Plus, Trash2 } from "lucide-react";
import type { Neighborhood } from "@/data/queries";
import type { DeleteConfirmState } from "./types";

interface NeighborhoodsTabProps {
  neighborhoods: Neighborhood[] | undefined;
  loadingNeighborhoods: boolean;
  onNewNeighborhood: () => void;
  onEditNeighborhood: (neighborhood: Neighborhood) => void;
  onRequestDelete: (confirm: DeleteConfirmState) => void;
  onDeleteNeighborhood: (id: string) => void;
}

export function NeighborhoodsTab({
  neighborhoods,
  loadingNeighborhoods,
  onNewNeighborhood,
  onEditNeighborhood,
  onRequestDelete,
  onDeleteNeighborhood,
}: NeighborhoodsTabProps) {
  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Bairros e Taxas de Entrega</h2>
          <p className="text-xs text-gray-400">
            Configure os bairros atendidos e o valor do frete automático no checkout.
          </p>
        </div>
        <button
          onClick={onNewNeighborhood}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-md"
        >
          <Plus size={16} /> Novo Bairro
        </button>
      </div>

      <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-hidden">
        {loadingNeighborhoods ? (
          <div className="p-8 text-center text-gray-400">Carregando bairros...</div>
        ) : (
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 text-xs uppercase font-medium">
              <tr>
                <th className="px-6 py-4">Bairro</th>
                <th className="px-6 py-4">Taxa de Entrega</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {neighborhoods?.map((item) => (
                <tr key={item.id} className="hover:bg-gray-900/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{item.name}</td>
                  <td className="px-6 py-4 text-green-400 font-semibold">
                    R$ {item.fee?.toFixed(2).replace(".", ",")}
                  </td>
                  <td className="px-6 py-4">
                    {item.active ? (
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-green-500/10 text-green-400 border border-green-500/20 rounded-full">
                        Ativo
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-red-500/10 text-red-400 border border-red-500/20 rounded-full">
                        Inativo
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => onEditNeighborhood(item)}
                      className="p-2 text-gray-400 hover:text-white transition-colors"
                      title="Editar"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => {
                        onRequestDelete({
                          isOpen: true,
                          title: `Excluir bairro "${item.name}"?`,
                          description:
                            "Este bairro não aparecerá mais como opção no cálculo de frete.",
                          onConfirm: () => onDeleteNeighborhood(item.id),
                        });
                      }}
                      className="p-2 text-gray-400 hover:text-red-500 transition-colors ml-2"
                      title="Excluir"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
