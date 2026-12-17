import { Edit2, Pizza, Plus, PlusCircle, Trash2 } from "lucide-react";
import type { Addon, Crust } from "@/data/queries";
import type { DeleteConfirmState } from "./types";

interface ComplementsTabProps {
  crusts: Crust[] | undefined;
  addons: Addon[] | undefined;
  loadingCrusts: boolean;
  loadingAddons: boolean;
  onNewCrust: () => void;
  onEditCrust: (crust: Crust) => void;
  onDeleteCrust: (id: string) => void;
  onNewAddon: () => void;
  onEditAddon: (addon: Addon) => void;
  onDeleteAddon: (id: string) => void;
  onRequestDelete: (confirm: DeleteConfirmState) => void;
}

export function ComplementsTab({
  crusts,
  addons,
  loadingCrusts,
  loadingAddons,
  onNewCrust,
  onEditCrust,
  onDeleteCrust,
  onNewAddon,
  onEditAddon,
  onDeleteAddon,
  onRequestDelete,
}: ComplementsTabProps) {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white">Bordas Recheadas & Adicionais</h2>
        <p className="text-xs text-gray-400">
          Configure as opções extras que o cliente pode adicionar ao personalizar uma pizza.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Seção Bordas */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Pizza size={18} className="text-red-500" /> Bordas Recheadas
            </h3>
            <button
              onClick={onNewCrust}
              className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-md"
            >
              <Plus size={14} /> Nova Borda
            </button>
          </div>

          <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-hidden">
            {loadingCrusts ? (
              <div className="p-8 text-center text-gray-400">Carregando...</div>
            ) : crusts?.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-xs">Nenhuma borda cadastrada.</div>
            ) : (
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 text-xs uppercase font-medium">
                  <tr>
                    <th className="px-4 py-3">Nome</th>
                    <th className="px-4 py-3">Broto</th>
                    <th className="px-4 py-3">Grande</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {crusts?.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-900/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-white">{b.name}</td>
                      <td className="px-4 py-3 text-gray-400">
                        R$ {b.broto.toFixed(2).replace(".", ",")}
                      </td>
                      <td className="px-4 py-3 text-gray-400">
                        R$ {b.grande.toFixed(2).replace(".", ",")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => onEditCrust(b)}
                          className="p-1.5 text-gray-400 hover:text-white transition-colors"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => {
                            onRequestDelete({
                              isOpen: true,
                              title: `Excluir borda "${b.name}"?`,
                              description: "Esta opção de borda será removida da personalização.",
                              onConfirm: () => onDeleteCrust(b.id),
                            });
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors ml-1"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Seção Adicionais */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <PlusCircle size={18} className="text-amber-500" /> Adicionais Extras
            </h3>
            <button
              onClick={onNewAddon}
              className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-md"
            >
              <Plus size={14} /> Novo Adicional
            </button>
          </div>

          <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-hidden">
            {loadingAddons ? (
              <div className="p-8 text-center text-gray-400">Carregando...</div>
            ) : addons?.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-xs">
                Nenhum adicional cadastrado.
              </div>
            ) : (
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 text-xs uppercase font-medium">
                  <tr>
                    <th className="px-4 py-3">Nome</th>
                    <th className="px-4 py-3">Preço</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {addons?.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-900/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-white">{a.name}</td>
                      <td className="px-4 py-3 text-green-400 font-medium">
                        R$ {a.price.toFixed(2).replace(".", ",")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => onEditAddon(a)}
                          className="p-1.5 text-gray-400 hover:text-white transition-colors"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => {
                            onRequestDelete({
                              isOpen: true,
                              title: `Excluir adicional "${a.name}"?`,
                              description:
                                "Este ingrediente extra não aparecerá mais para os clientes.",
                              onConfirm: () => onDeleteAddon(a.id),
                            });
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors ml-1"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
