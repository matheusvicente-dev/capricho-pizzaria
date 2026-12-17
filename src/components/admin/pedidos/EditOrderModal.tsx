import { useMemo, useState } from "react";
import { Copy, Edit2, MessageCircle, Pizza, Plus, Trash2, X } from "lucide-react";
import type { OrderItem, OrderRecord, OrderStatus } from "@/lib/orders";
import type { Neighborhood } from "@/data/queries";
import {
  catalogPrice,
  calcOrderTotal,
  getCategoryMeta,
  groupOrderItemsByCategory,
  removeItemAt,
  updateItemCategory,
  updateItemPrice,
  updateItemProduct,
  updateItemQty,
  updateItemSize,
  type MenuCatalogItem,
  type ShowToastFn,
} from "./shared";

export interface EditOrderModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onSave: (updated: OrderRecord) => void;
  menuCatalog: MenuCatalogItem[];
  neighborhoodsList: Neighborhood[];
  showToast: ShowToastFn;
}

export function EditOrderModal(props: EditOrderModalProps) {
  if (!props.order) return null;
  return <EditOrderModalContent key={props.order.id} {...props} order={props.order} />;
}

interface EditOrderModalContentProps extends Omit<EditOrderModalProps, "order"> {
  order: OrderRecord;
}

function EditOrderModalContent({
  order,
  onClose,
  onSave,
  menuCatalog,
  neighborhoodsList,
  showToast,
}: EditOrderModalContentProps) {
  const [editingOrder, setEditingOrder] = useState<OrderRecord>(order);
  const [editAddCategory, setEditAddCategory] = useState("salgadas");
  const [editAddProductName, setEditAddProductName] = useState("Calabresa");
  const [editAddSize, setEditAddSize] = useState<"grande" | "broto" | "unica">("grande");
  const [editAddQty, setEditAddQty] = useState(1);

  const availableEditAddProducts = useMemo(
    () => menuCatalog.filter((p) => p.category === editAddCategory),
    [menuCatalog, editAddCategory],
  );

  const selectedAddProductName = useMemo(() => {
    if (
      availableEditAddProducts.some(
        (p) => p.name.toLowerCase() === editAddProductName.toLowerCase(),
      )
    ) {
      return availableEditAddProducts.find(
        (p) => p.name.toLowerCase() === editAddProductName.toLowerCase(),
      )!.name;
    }
    return availableEditAddProducts[0]?.name ?? editAddProductName;
  }, [availableEditAddProducts, editAddProductName]);

  const groupedEditItems = useMemo(
    () => groupOrderItemsByCategory(editingOrder.items),
    [editingOrder.items],
  );

  const applyItems = (items: OrderItem[]) => {
    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    setEditingOrder({
      ...editingOrder,
      items,
      subtotal,
      total: calcOrderTotal(
        subtotal,
        editingOrder.deliveryType,
        editingOrder.deliveryFee,
        editingOrder.discount,
      ),
    });
  };

  const handleAddCatalogItemToEdit = () => {
    const prod =
      menuCatalog.find(
        (p) => p.name === selectedAddProductName && p.category === editAddCategory,
      ) || menuCatalog.find((p) => p.category === editAddCategory);
    if (!prod) return;

    const { price, size: catalogSize } = catalogPrice(prod, editAddSize);

    const newItem: OrderItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name: prod.name,
      category: prod.category,
      size: catalogSize,
      qty: editAddQty,
      price,
    };

    applyItems([...editingOrder.items, newItem]);
    setEditAddQty(1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subtotal = editingOrder.items.reduce((s, i) => s + i.qty * i.price, 0);
    const total = calcOrderTotal(
      subtotal,
      editingOrder.deliveryType,
      editingOrder.deliveryFee,
      editingOrder.discount,
    );
    onSave({ ...editingOrder, subtotal, total });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-6xl p-6 md:p-8 shadow-2xl max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-5">
          <div className="flex items-center gap-2.5 text-amber-400 font-bold text-lg">
            <Edit2 size={22} />
            <span>Editar Pedido #{editingOrder.orderNumber}</span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-900 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          <div
            className={`grid grid-cols-1 ${editingOrder.rawMessage ? "lg:grid-cols-12" : "grid-cols-1"} gap-5`}
          >
            {/* COLUNA ESQUERDA: MENSAGEM ORIGINAL DO WHATSAPP */}
            {editingOrder.rawMessage && (
              <div className="lg:col-span-4 bg-gray-900/80 p-4 rounded-xl border border-emerald-500/30 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                    <MessageCircle size={14} /> Mensagem Original (WhatsApp)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(editingOrder.rawMessage || "");
                      showToast(
                        "Mensagem copiada!",
                        "Texto copiado para a área de transferência.",
                        "info",
                      );
                    }}
                    className="text-[10px] text-gray-400 hover:text-white flex items-center gap-1 bg-gray-950 px-2 py-0.5 rounded border border-gray-800"
                  >
                    <Copy size={11} /> Copiar
                  </button>
                </div>
                <div className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-gray-300 font-mono whitespace-pre-wrap max-h-[460px] overflow-y-auto leading-relaxed flex-1">
                  {editingOrder.rawMessage}
                </div>
              </div>
            )}

            {/* COLUNA DIREITA OU CORPO PRINCIPAL DO FORMULÁRIO */}
            <div className={`${editingOrder.rawMessage ? "lg:col-span-8" : "w-full"} space-y-4`}>
              {/* DADOS DO CLIENTE */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-400 font-medium">Nome do Cliente</label>
                  <input
                    type="text"
                    required
                    value={editingOrder.customerName || ""}
                    onChange={(e) =>
                      setEditingOrder({ ...editingOrder, customerName: e.target.value })
                    }
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 font-medium">Telefone / WhatsApp</label>
                  <input
                    type="text"
                    value={editingOrder.customerPhone || ""}
                    onChange={(e) =>
                      setEditingOrder({ ...editingOrder, customerPhone: e.target.value })
                    }
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              {/* TIPO: DELIVERY OU RETIRADA */}
              <div className="flex gap-4 items-center">
                <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer bg-gray-900/60 px-3 py-1.5 rounded-lg border border-gray-800">
                  <input
                    type="radio"
                    name="editDeliveryType"
                    checked={editingOrder.deliveryType === "delivery"}
                    onChange={() => {
                      const found = neighborhoodsList.find(
                        (n) =>
                          n.name.toLowerCase() === (editingOrder.neighborhood || "").toLowerCase(),
                      );
                      const fee = found ? found.fee : editingOrder.deliveryFee || 5;
                      setEditingOrder({
                        ...editingOrder,
                        deliveryType: "delivery",
                        deliveryFee: fee,
                        total: calcOrderTotal(
                          editingOrder.subtotal,
                          "delivery",
                          fee,
                          editingOrder.discount,
                        ),
                      });
                    }}
                  />
                  <span className="font-medium">🛵 Delivery (Entrega)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer bg-gray-900/60 px-3 py-1.5 rounded-lg border border-gray-800">
                  <input
                    type="radio"
                    name="editDeliveryType"
                    checked={editingOrder.deliveryType === "pickup"}
                    onChange={() =>
                      setEditingOrder({
                        ...editingOrder,
                        deliveryType: "pickup",
                        deliveryFee: 0,
                        total: calcOrderTotal(
                          editingOrder.subtotal,
                          "pickup",
                          0,
                          editingOrder.discount,
                        ),
                      })
                    }
                  />
                  <span className="font-medium">🏪 Retirada no Balcão</span>
                </label>
              </div>

              {/* ENDEREÇO E BAIRRO COM FRETE AUTOMÁTICO */}
              {editingOrder.deliveryType === "delivery" && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-gray-900/60 p-3 rounded-xl border border-gray-800">
                  <div className="sm:col-span-7">
                    <label className="text-xs text-gray-400 font-medium flex items-center justify-between">
                      <span>Endereço (Rua e Nº)</span>
                      <span className="text-[11px] text-gray-500">Ex: Rua das Flores, 120</span>
                    </label>
                    <input
                      type="text"
                      value={editingOrder.address || ""}
                      onChange={(e) =>
                        setEditingOrder({ ...editingOrder, address: e.target.value })
                      }
                      placeholder="Rua, número, complemento..."
                      className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="text-xs text-gray-400 font-medium flex items-center justify-between">
                      <span>Bairro (com Frete Automático)</span>
                      <span className="text-emerald-400 font-bold text-[11px]">
                        Frete: R$ {(editingOrder.deliveryFee || 0).toFixed(2).replace(".", ",")}
                      </span>
                    </label>
                    <select
                      value={editingOrder.neighborhood || ""}
                      onChange={(e) => {
                        const selectedBairro = e.target.value;
                        const found = neighborhoodsList.find(
                          (n) => n.name.toLowerCase() === selectedBairro.toLowerCase(),
                        );
                        const fee = found
                          ? found.fee
                          : selectedBairro
                            ? editingOrder.deliveryFee
                            : 0;
                        setEditingOrder({
                          ...editingOrder,
                          neighborhood: selectedBairro,
                          deliveryFee: fee,
                          total: calcOrderTotal(
                            editingOrder.subtotal,
                            editingOrder.deliveryType,
                            fee,
                            editingOrder.discount,
                          ),
                        });
                      }}
                      className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500 font-medium"
                    >
                      <option value="">Selecione o Bairro...</option>
                      {neighborhoodsList.map((n) => (
                        <option key={n.id} value={n.name}>
                          {n.name} (Taxa: R$ {n.fee.toFixed(2).replace(".", ",")})
                        </option>
                      ))}
                      {editingOrder.neighborhood &&
                        !neighborhoodsList.some(
                          (n) => n.name.toLowerCase() === editingOrder.neighborhood?.toLowerCase(),
                        ) && (
                          <option value={editingOrder.neighborhood}>
                            {editingOrder.neighborhood} (Outro Bairro)
                          </option>
                        )}
                    </select>
                  </div>
                </div>
              )}

              {/* ABA DE ITENS DO PEDIDO */}
              <div className="bg-gray-900/60 p-4 rounded-xl border border-gray-800 space-y-3">
                <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Pizza size={15} className="text-amber-400" /> Itens do Pedido
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">
                      {editingOrder.items.length}{" "}
                      {editingOrder.items.length === 1 ? "item" : "itens"}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">
                    Subtotal Itens:{" "}
                    <strong className="text-white">
                      R${" "}
                      {editingOrder.items
                        .reduce((s, i) => s + i.qty * i.price, 0)
                        .toFixed(2)
                        .replace(".", ",")}
                    </strong>
                  </span>
                </div>

                {/* BARRA: + ADICIONAR ITEM DO CARDÁPIO */}
                <div className="bg-gray-950 p-3 rounded-xl border border-gray-800 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-amber-400 font-bold flex items-center gap-1 shrink-0">
                    <Plus size={14} /> Adicionar Item:
                  </span>

                  <select
                    value={editAddCategory}
                    onChange={(e) => setEditAddCategory(e.target.value)}
                    className="bg-gray-900 border border-gray-800 rounded px-2.5 py-1.5 text-gray-200 focus:outline-none focus:border-amber-500"
                  >
                    <option value="salgadas">🍕 Pizzas Salgadas</option>
                    <option value="doces">🍫 Pizzas Doces</option>
                    <option value="bebidas">🥤 Bebidas</option>
                    <option value="combos">🎁 Combos</option>
                    <option value="promocoes">🏷️ Promoções</option>
                    <option value="outros">📦 Outros</option>
                  </select>

                  <select
                    value={selectedAddProductName}
                    onChange={(e) => setEditAddProductName(e.target.value)}
                    className="flex-1 min-w-[180px] bg-gray-900 border border-gray-800 rounded px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-amber-500"
                  >
                    {availableEditAddProducts.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}{" "}
                        {p.category === "bebidas"
                          ? `— R$ ${(p.price ?? 0).toFixed(2).replace(".", ",")}`
                          : `— Gr: R$ ${(p.grande ?? 0).toFixed(2).replace(".", ",")} | Br: R$ ${(p.broto ?? 0).toFixed(2).replace(".", ",")}`}
                      </option>
                    ))}
                  </select>

                  {editAddCategory !== "bebidas" && (
                    <select
                      value={editAddSize}
                      onChange={(e) =>
                        setEditAddSize(e.target.value as "grande" | "broto" | "unica")
                      }
                      className="bg-gray-900 border border-gray-800 rounded px-2 py-1.5 text-gray-300 focus:outline-none focus:border-amber-500"
                    >
                      <option value="grande">Grande</option>
                      <option value="broto">Broto</option>
                    </select>
                  )}

                  <input
                    type="number"
                    min={1}
                    value={editAddQty}
                    onChange={(e) => setEditAddQty(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-14 bg-gray-900 border border-gray-800 rounded px-2 py-1.5 text-center text-white font-bold"
                    title="Quantidade"
                  />

                  <button
                    type="button"
                    onClick={handleAddCatalogItemToEdit}
                    className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded font-semibold flex items-center gap-1 shadow transition-colors shrink-0"
                  >
                    <Plus size={14} /> Adicionar
                  </button>
                </div>

                {/* LISTA DE ITENS AGRUPADOS POR CATEGORIA */}
                <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
                  {editingOrder.items.length === 0 ? (
                    <div className="text-center py-6 text-gray-500 text-xs">
                      Nenhum item neste pedido. Adicione itens do cardápio acima.
                    </div>
                  ) : (
                    Object.entries(groupedEditItems).map(([catKey, groupedList]) => {
                      const catMeta = getCategoryMeta(catKey);
                      const categoryProducts = menuCatalog.filter((p) => p.category === catKey);

                      return (
                        <div
                          key={catKey}
                          className="bg-gray-950/70 rounded-xl p-3 border border-gray-800/80 space-y-2.5 shadow-inner"
                        >
                          <div className="flex items-center justify-between border-b border-gray-800/60 pb-1.5">
                            <span
                              className={`text-xs font-bold flex items-center gap-1.5 ${catMeta.color}`}
                            >
                              <span>{catMeta.icon}</span>
                              <span>{catMeta.label}</span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-gray-800 text-gray-400 font-mono">
                                {groupedList.length} {groupedList.length === 1 ? "item" : "itens"}
                              </span>
                            </span>
                            <span className="text-[11px] text-gray-400 font-mono">
                              Subtotal: R${" "}
                              {groupedList
                                .reduce((s, g) => s + g.item.qty * g.item.price, 0)
                                .toFixed(2)
                                .replace(".", ",")}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {groupedList.map(({ item, index }) => {
                              const prodInCatalog =
                                menuCatalog.find(
                                  (p) =>
                                    p.name.toLowerCase() === item.name.toLowerCase() &&
                                    p.category === item.category,
                                ) ||
                                menuCatalog.find(
                                  (p) => p.name.toLowerCase() === item.name.toLowerCase(),
                                );

                              return (
                                <div
                                  key={item.id || index}
                                  className="bg-gray-900 p-2.5 rounded-lg border border-gray-800 hover:border-gray-700 transition-colors flex flex-col md:flex-row items-start md:items-center gap-2.5 text-xs"
                                >
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="text-[10px] text-gray-400 font-medium mr-1 md:hidden">
                                      Qtd:
                                    </span>
                                    <input
                                      type="number"
                                      min={1}
                                      value={item.qty}
                                      onChange={(e) =>
                                        applyItems(
                                          updateItemQty(
                                            editingOrder.items,
                                            index,
                                            parseInt(e.target.value) || 1,
                                          ),
                                        )
                                      }
                                      className="w-14 bg-gray-950 border border-gray-800 rounded px-2 py-1.5 text-center font-bold text-white focus:outline-none focus:border-amber-500"
                                      title="Quantidade"
                                    />
                                  </div>

                                  <div className="w-full md:w-36 shrink-0">
                                    <select
                                      value={item.category || "salgadas"}
                                      onChange={(e) =>
                                        applyItems(
                                          updateItemCategory(
                                            editingOrder.items,
                                            index,
                                            e.target.value,
                                            menuCatalog,
                                          ),
                                        )
                                      }
                                      className="w-full bg-gray-950 border border-gray-800 rounded px-2 py-1.5 text-gray-300 focus:outline-none focus:border-amber-500 font-medium text-[11px]"
                                      title="Mudar categoria do produto"
                                    >
                                      <option value="salgadas">🍕 Salgadas</option>
                                      <option value="doces">🍫 Doces</option>
                                      <option value="bebidas">🥤 Bebidas</option>
                                      <option value="combos">🎁 Combos</option>
                                      <option value="promocoes">🏷️ Promoções</option>
                                      <option value="outros">📦 Outros</option>
                                    </select>
                                  </div>

                                  <div className="flex-1 w-full min-w-[200px]">
                                    <select
                                      value={
                                        categoryProducts.some(
                                          (p) => p.name.toLowerCase() === item.name.toLowerCase(),
                                        )
                                          ? categoryProducts.find(
                                              (p) =>
                                                p.name.toLowerCase() === item.name.toLowerCase(),
                                            )?.name
                                          : item.name
                                      }
                                      onChange={(e) =>
                                        applyItems(
                                          updateItemProduct(
                                            editingOrder.items,
                                            index,
                                            e.target.value,
                                            menuCatalog,
                                          ),
                                        )
                                      }
                                      className="w-full bg-gray-950 border border-gray-800 rounded px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-amber-500"
                                      title="Selecionar produto do cardápio"
                                    >
                                      {!categoryProducts.some(
                                        (p) => p.name.toLowerCase() === item.name.toLowerCase(),
                                      ) && (
                                        <option value={item.name}>
                                          {item.name} (Personalizado)
                                        </option>
                                      )}
                                      {categoryProducts.map((p) => (
                                        <option key={p.id} value={p.name}>
                                          {p.name}{" "}
                                          {p.category === "bebidas"
                                            ? `(R$ ${(p.price ?? 0).toFixed(2).replace(".", ",")})`
                                            : `(Gr: R$ ${(p.grande ?? 0).toFixed(2).replace(".", ",")} | Br: R$ ${(p.broto ?? 0).toFixed(2).replace(".", ",")})`}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="w-full md:w-28 shrink-0">
                                    <select
                                      value={item.size || "grande"}
                                      disabled={item.category === "bebidas"}
                                      onChange={(e) =>
                                        applyItems(
                                          updateItemSize(
                                            editingOrder.items,
                                            index,
                                            e.target.value as "grande" | "broto" | "unica",
                                            menuCatalog,
                                          ),
                                        )
                                      }
                                      className="w-full bg-gray-950 border border-gray-800 disabled:opacity-50 rounded px-2 py-1.5 text-gray-300 focus:outline-none focus:border-amber-500 text-[11px]"
                                      title="Tamanho da Pizza"
                                    >
                                      {item.category === "bebidas" ? (
                                        <option value="unica">Único</option>
                                      ) : (
                                        <>
                                          <option value="grande">
                                            Grande{" "}
                                            {prodInCatalog?.grande
                                              ? `(R$ ${prodInCatalog.grande})`
                                              : ""}
                                          </option>
                                          <option value="broto">
                                            Broto{" "}
                                            {prodInCatalog?.broto
                                              ? `(R$ ${prodInCatalog.broto})`
                                              : ""}
                                          </option>
                                        </>
                                      )}
                                    </select>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="text-[10px] text-gray-500 font-mono">R$</span>
                                    <input
                                      type="number"
                                      step="0.50"
                                      value={item.price}
                                      onChange={(e) =>
                                        applyItems(
                                          updateItemPrice(
                                            editingOrder.items,
                                            index,
                                            parseFloat(e.target.value) || 0,
                                          ),
                                        )
                                      }
                                      className="w-20 bg-gray-950 border border-gray-800 rounded px-2 py-1.5 text-right font-mono font-bold text-white focus:outline-none focus:border-amber-500"
                                      title="Preço unitário pré-definido do cardápio"
                                    />
                                  </div>

                                  <div className="w-20 text-right font-mono font-bold text-emerald-400 shrink-0 hidden md:block">
                                    R$ {(item.qty * item.price).toFixed(2).replace(".", ",")}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      applyItems(removeItemAt(editingOrder.items, index))
                                    }
                                    className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors shrink-0"
                                    title="Remover item"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* PAGAMENTO, STATUS E TAXA */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-400 font-medium">Forma de Pagamento</label>
                  <select
                    value={editingOrder.paymentMethod}
                    onChange={(e) =>
                      setEditingOrder({ ...editingOrder, paymentMethod: e.target.value })
                    }
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500 uppercase font-medium"
                  >
                    <option value="cartao">Cartão</option>
                    <option value="pix">PIX</option>
                    <option value="dinheiro">Dinheiro</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-400 font-medium">Status do Pedido</label>
                  <select
                    value={editingOrder.status}
                    onChange={(e) =>
                      setEditingOrder({ ...editingOrder, status: e.target.value as OrderStatus })
                    }
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500 capitalize font-medium"
                  >
                    <option value="recebido">Recebido</option>
                    <option value="preparando">Preparando</option>
                    <option value="pronto">Pronto (Aguardando Motoboy)</option>
                    <option value="em_entrega">Em Entrega</option>
                    <option value="entregue">Entregue</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-400 font-medium">Taxa de Entrega (R$)</label>
                  <input
                    type="number"
                    step="0.50"
                    value={editingOrder.deliveryFee}
                    onChange={(e) => {
                      const fee = parseFloat(e.target.value) || 0;
                      setEditingOrder({
                        ...editingOrder,
                        deliveryFee: fee,
                        total: calcOrderTotal(
                          editingOrder.subtotal,
                          editingOrder.deliveryType,
                          fee,
                          editingOrder.discount,
                        ),
                      });
                    }}
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              {/* OBSERVAÇÕES */}
              <div>
                <label className="text-xs text-gray-400 font-medium">Observações / Detalhes</label>
                <input
                  type="text"
                  value={editingOrder.notes || ""}
                  onChange={(e) => setEditingOrder({ ...editingOrder, notes: e.target.value })}
                  placeholder="Ex: sem cebola, massa fina, troco para 50..."
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* RODAPÉ DO MODAL DE EDIÇÃO */}
              <div className="flex justify-between items-center pt-4 border-t border-gray-800">
                <div>
                  <span className="text-xs text-gray-400 block font-medium">
                    Novo Total do Pedido:
                  </span>
                  <span className="text-lg font-black text-emerald-400 font-mono">
                    R${" "}
                    {calcOrderTotal(
                      editingOrder.items.reduce((s, i) => s + i.qty * i.price, 0),
                      editingOrder.deliveryType,
                      editingOrder.deliveryFee,
                      editingOrder.discount,
                    )
                      .toFixed(2)
                      .replace(".", ",")}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 bg-gray-900 text-gray-400 hover:text-white rounded-lg text-xs font-medium border border-gray-800 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-md transition-colors"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
