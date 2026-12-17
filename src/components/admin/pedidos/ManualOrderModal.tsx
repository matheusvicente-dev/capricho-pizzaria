import { useMemo, useState } from "react";
import { Pizza, Plus, PlusCircle, Trash2, X } from "lucide-react";
import type { OrderItem, OrderRecord } from "@/lib/orders";
import type { Neighborhood } from "@/data/queries";
import {
  catalogPrice,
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

export interface ManualOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Resolve true quando o banco gravou; em erro a janela fica aberta com o que foi digitado. */
  onCreateOrder: (
    orderInput: Omit<OrderRecord, "id" | "orderNumber" | "createdAt">,
  ) => Promise<boolean>;
  menuCatalog: MenuCatalogItem[];
  neighborhoodsList: Neighborhood[];
  showToast: ShowToastFn;
}

export function ManualOrderModal(props: ManualOrderModalProps) {
  if (!props.isOpen) return null;
  return <ManualOrderModalContent {...props} />;
}

function ManualOrderModalContent({
  onClose,
  onCreateOrder,
  menuCatalog,
  neighborhoodsList,
  showToast,
}: ManualOrderModalProps) {
  const [manualCustomer, setManualCustomer] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualDeliveryType, setManualDeliveryType] = useState<"delivery" | "pickup">("delivery");
  const [manualAddress, setManualAddress] = useState("");
  const [manualNeighborhood, setManualNeighborhood] = useState("");
  const [manualDeliveryFee, setManualDeliveryFee] = useState("5.00");
  const [manualPayment, setManualPayment] = useState("pix");
  const [manualNotes, setManualNotes] = useState("");

  const [manualAddCategory, setManualAddCategory] = useState("salgadas");
  const [manualAddProductName, setManualAddProductName] = useState("Calabresa");
  const [manualAddSize, setManualAddSize] = useState<"grande" | "broto" | "unica">("grande");
  const [manualAddPrice, setManualAddPrice] = useState("");
  const [manualAddQty, setManualAddQty] = useState(1);
  const [manualItems, setManualItems] = useState<OrderItem[]>([]);

  const availableManualAddProducts = useMemo(
    () => menuCatalog.filter((p) => p.category === manualAddCategory),
    [menuCatalog, manualAddCategory],
  );

  const selectedAddProductName = useMemo(() => {
    if (
      availableManualAddProducts.some(
        (p) => p.name.toLowerCase() === manualAddProductName.toLowerCase(),
      )
    ) {
      return availableManualAddProducts.find(
        (p) => p.name.toLowerCase() === manualAddProductName.toLowerCase(),
      )!.name;
    }
    return availableManualAddProducts[0]?.name ?? manualAddProductName;
  }, [availableManualAddProducts, manualAddProductName]);

  const groupedManualItems = useMemo(() => groupOrderItemsByCategory(manualItems), [manualItems]);

  const handleManualCategoryChange = (newCat: string) => {
    setManualAddCategory(newCat);
    const catProducts = menuCatalog.filter((p) => p.category === newCat);
    if (
      catProducts.length > 0 &&
      !catProducts.some((p) => p.name.toLowerCase() === manualAddProductName.toLowerCase())
    ) {
      const first = catProducts[0];
      setManualAddProductName(first.name);
      setManualAddPrice(catalogPrice(first, manualAddSize).price.toFixed(2));
    }
  };

  const handleManualAddProductChange = (prodName: string) => {
    setManualAddProductName(prodName);
    const prod = menuCatalog.find((p) => p.name === prodName);
    if (prod) setManualAddPrice(catalogPrice(prod, manualAddSize).price.toFixed(2));
  };

  const handleManualAddSizeChange = (size: "grande" | "broto" | "unica") => {
    setManualAddSize(size);
    const prod = menuCatalog.find((p) => p.name === selectedAddProductName);
    if (prod) setManualAddPrice(catalogPrice(prod, size).price.toFixed(2));
  };

  const handleAddCatalogItemToManual = () => {
    const prod =
      menuCatalog.find(
        (p) => p.name === selectedAddProductName && p.category === manualAddCategory,
      ) || menuCatalog.find((p) => p.category === manualAddCategory);
    if (!prod) return;

    const fromCatalog = catalogPrice(prod, manualAddSize);
    let price = parseFloat(manualAddPrice);
    if (isNaN(price) || price <= 0) price = fromCatalog.price;

    const newItem: OrderItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name: prod.name,
      category: prod.category,
      size: fromCatalog.size,
      qty: manualAddQty,
      price,
    };

    setManualItems((prev) => [...prev, newItem]);
    setManualAddQty(1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualItems.length === 0) {
      showToast("Atenção", "Adicione pelo menos 1 item ao pedido antes de salvar.", "warning");
      return;
    }

    const subtotal = manualItems.reduce((s, i) => s + i.qty * i.price, 0);
    const fee = manualDeliveryType === "delivery" ? parseFloat(manualDeliveryFee) || 0 : 0;
    const total = subtotal + fee;

    void onCreateOrder({
      customerName: manualCustomer.trim() || "Cliente Balcão",
      customerPhone: manualPhone.trim() || undefined,
      deliveryType: manualDeliveryType,
      address: manualDeliveryType === "delivery" ? manualAddress.trim() : undefined,
      neighborhood: manualDeliveryType === "delivery" ? manualNeighborhood.trim() : undefined,
      deliveryFee: fee,
      subtotal,
      total,
      paymentMethod: manualPayment,
      status: "recebido",
      items: manualItems,
      notes: manualNotes.trim() || undefined,
    }).then((ok) => {
      if (ok) onClose();
    });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-5xl md:max-w-6xl p-6 md:p-8 shadow-2xl max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-5">
          <div className="flex items-center gap-2.5 text-red-500 font-bold text-lg">
            <PlusCircle size={22} />
            <div>
              <span>Lançamento Rápido de Pedido (Balcão / Telefone)</span>
              <p className="text-xs text-gray-400 font-normal mt-0.5">
                Cadastre novos pedidos com cardápio integrado e frete automático por bairro.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-900 transition-colors"
            title="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* SEÇÃO 1: DADOS DO CLIENTE & ENTREGA */}
          <div className="bg-gray-900/60 p-4 rounded-xl border border-gray-800 space-y-3">
            <span className="text-xs font-bold text-white uppercase tracking-wider block">
              1. Informações do Cliente & Entrega
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 font-medium">Nome do Cliente *</label>
                <input
                  type="text"
                  required
                  value={manualCustomer}
                  onChange={(e) => setManualCustomer(e.target.value)}
                  placeholder="Ex: João da Silva"
                  className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-red-500 font-medium"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 font-medium">Telefone / WhatsApp</label>
                <input
                  type="text"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  placeholder="(12) 99999-9999"
                  className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-red-500 font-mono"
                />
              </div>
            </div>

            {/* TIPO DE ENTREGA */}
            <div className="flex gap-4 items-center pt-1">
              <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer bg-gray-950 px-3 py-1.5 rounded-lg border border-gray-800">
                <input
                  type="radio"
                  name="manualDeliveryType"
                  checked={manualDeliveryType === "delivery"}
                  onChange={() => {
                    setManualDeliveryType("delivery");
                    const found = neighborhoodsList.find(
                      (n) => n.name.toLowerCase() === manualNeighborhood.toLowerCase(),
                    );
                    if (found) setManualDeliveryFee(found.fee.toFixed(2));
                  }}
                  className="text-red-500 focus:ring-0"
                />
                <span className="font-medium">🛵 Delivery (Entrega)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer bg-gray-950 px-3 py-1.5 rounded-lg border border-gray-800">
                <input
                  type="radio"
                  name="manualDeliveryType"
                  checked={manualDeliveryType === "pickup"}
                  onChange={() => setManualDeliveryType("pickup")}
                  className="text-red-500 focus:ring-0"
                />
                <span className="font-medium">🏪 Retirada no Balcão</span>
              </label>
            </div>

            {/* CAMPOS DE ENDEREÇO SE FOR DELIVERY */}
            {manualDeliveryType === "delivery" && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-gray-950 p-3 rounded-xl border border-gray-800">
                <div className="sm:col-span-7">
                  <label className="text-xs text-gray-400 font-medium flex items-center justify-between">
                    <span>Endereço (Rua e Nº)</span>
                    <span className="text-[11px] text-gray-500">Ex: Rua das Flores, 123</span>
                  </label>
                  <input
                    type="text"
                    value={manualAddress}
                    onChange={(e) => setManualAddress(e.target.value)}
                    placeholder="Rua, número, complemento..."
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="text-xs text-gray-400 font-medium flex items-center justify-between">
                    <span>Bairro (com Frete Automático)</span>
                    <span className="text-emerald-400 font-bold text-[11px]">
                      Frete: R$ {(parseFloat(manualDeliveryFee) || 0).toFixed(2).replace(".", ",")}
                    </span>
                  </label>
                  <select
                    value={manualNeighborhood}
                    onChange={(e) => {
                      const selectedBairro = e.target.value;
                      setManualNeighborhood(selectedBairro);
                      const found = neighborhoodsList.find(
                        (n) => n.name.toLowerCase() === selectedBairro.toLowerCase(),
                      );
                      if (found) {
                        setManualDeliveryFee(found.fee.toFixed(2));
                      }
                    }}
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-red-500 font-medium"
                  >
                    <option value="">Selecione o Bairro...</option>
                    {neighborhoodsList.map((n) => (
                      <option key={n.id} value={n.name}>
                        {n.name} (Taxa: R$ {n.fee.toFixed(2).replace(".", ",")})
                      </option>
                    ))}
                    {manualNeighborhood &&
                      !neighborhoodsList.some(
                        (n) => n.name.toLowerCase() === manualNeighborhood.toLowerCase(),
                      ) && (
                        <option value={manualNeighborhood}>
                          {manualNeighborhood} (Outro Bairro)
                        </option>
                      )}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* SEÇÃO 2: ITENS DO PEDIDO */}
          <div className="bg-gray-900/60 p-4 rounded-xl border border-gray-800 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Pizza size={15} className="text-red-500" /> 2. Itens do Pedido
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 font-bold border border-red-500/30">
                  {manualItems.length} {manualItems.length === 1 ? "item" : "itens"}
                </span>
              </div>
              <span className="text-xs text-gray-400 font-mono">
                Subtotal Itens:{" "}
                <strong className="text-white">
                  R${" "}
                  {manualItems
                    .reduce((s, i) => s + i.qty * i.price, 0)
                    .toFixed(2)
                    .replace(".", ",")}
                </strong>
              </span>
            </div>

            {/* BARRA: + ADICIONAR ITEM DO CARDÁPIO */}
            <div className="bg-gray-950 p-3 rounded-xl border border-gray-800 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-red-400 font-bold flex items-center gap-1 shrink-0">
                <Plus size={14} /> Adicionar Item:
              </span>

              <select
                value={manualAddCategory}
                onChange={(e) => handleManualCategoryChange(e.target.value)}
                className="bg-gray-900 border border-gray-800 rounded px-2.5 py-1.5 text-gray-200 focus:outline-none focus:border-red-500"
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
                onChange={(e) => handleManualAddProductChange(e.target.value)}
                className="flex-1 min-w-[180px] bg-gray-900 border border-gray-800 rounded px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-red-500"
              >
                {availableManualAddProducts.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}{" "}
                    {p.category === "bebidas"
                      ? `— R$ ${(p.price ?? 0).toFixed(2).replace(".", ",")}`
                      : `— Gr: R$ ${(p.grande ?? 0).toFixed(2).replace(".", ",")} | Br: R$ ${(p.broto ?? 0).toFixed(2).replace(".", ",")}`}
                  </option>
                ))}
              </select>

              {manualAddCategory !== "bebidas" && (
                <select
                  value={manualAddSize}
                  onChange={(e) =>
                    handleManualAddSizeChange(e.target.value as "grande" | "broto" | "unica")
                  }
                  className="bg-gray-900 border border-gray-800 rounded px-2 py-1.5 text-gray-300 focus:outline-none focus:border-red-500"
                >
                  <option value="grande">Grande</option>
                  <option value="broto">Broto</option>
                </select>
              )}

              <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded px-2 py-1">
                <span className="text-[10px] text-gray-500 font-mono">R$</span>
                <input
                  type="number"
                  step="0.50"
                  value={manualAddPrice}
                  onChange={(e) => setManualAddPrice(e.target.value)}
                  className="w-16 bg-transparent text-white font-mono focus:outline-none text-xs"
                  title="Preço Unitário"
                />
              </div>

              <input
                type="number"
                min={1}
                value={manualAddQty}
                onChange={(e) => setManualAddQty(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-14 bg-gray-900 border border-gray-800 rounded px-2 py-1.5 text-center text-white font-bold"
                title="Quantidade"
              />

              <button
                type="button"
                onClick={handleAddCatalogItemToManual}
                className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded font-semibold flex items-center gap-1 shadow transition-colors shrink-0"
              >
                <Plus size={14} /> Inserir
              </button>
            </div>

            {/* LISTA DE ITENS AGRUPADOS POR CATEGORIA */}
            <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
              {manualItems.length === 0 ? (
                <div className="text-center py-8 text-gray-500 text-xs bg-gray-950/40 rounded-xl border border-dashed border-gray-800">
                  Nenhum item neste pedido ainda. Escolha produtos do cardápio acima e clique em
                  "Inserir".
                </div>
              ) : (
                Object.entries(groupedManualItems).map(([catKey, groupedList]) => {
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
                                    setManualItems((prev) =>
                                      updateItemQty(prev, index, parseInt(e.target.value) || 1),
                                    )
                                  }
                                  className="w-14 bg-gray-950 border border-gray-800 rounded px-2 py-1.5 text-center font-bold text-white focus:outline-none focus:border-red-500"
                                  title="Quantidade"
                                />
                              </div>

                              <div className="w-full md:w-36 shrink-0">
                                <select
                                  value={item.category || "salgadas"}
                                  onChange={(e) =>
                                    setManualItems((prev) =>
                                      updateItemCategory(prev, index, e.target.value, menuCatalog),
                                    )
                                  }
                                  className="w-full bg-gray-950 border border-gray-800 rounded px-2 py-1.5 text-gray-300 focus:outline-none focus:border-red-500 font-medium text-[11px]"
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
                                          (p) => p.name.toLowerCase() === item.name.toLowerCase(),
                                        )?.name
                                      : item.name
                                  }
                                  onChange={(e) =>
                                    setManualItems((prev) =>
                                      updateItemProduct(prev, index, e.target.value, menuCatalog),
                                    )
                                  }
                                  className="w-full bg-gray-950 border border-gray-800 rounded px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-red-500"
                                  title="Selecionar produto do cardápio"
                                >
                                  {!categoryProducts.some(
                                    (p) => p.name.toLowerCase() === item.name.toLowerCase(),
                                  ) && (
                                    <option value={item.name}>{item.name} (Personalizado)</option>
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
                                    setManualItems((prev) =>
                                      updateItemSize(
                                        prev,
                                        index,
                                        e.target.value as "grande" | "broto" | "unica",
                                        menuCatalog,
                                      ),
                                    )
                                  }
                                  className="w-full bg-gray-950 border border-gray-800 disabled:opacity-50 rounded px-2 py-1.5 text-gray-300 focus:outline-none focus:border-red-500 text-[11px]"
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
                                        {prodInCatalog?.broto ? `(R$ ${prodInCatalog.broto})` : ""}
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
                                    setManualItems((prev) =>
                                      updateItemPrice(prev, index, parseFloat(e.target.value) || 0),
                                    )
                                  }
                                  className="w-20 bg-gray-950 border border-gray-800 rounded px-2 py-1.5 text-right font-mono text-white focus:outline-none focus:border-red-500"
                                  title="Preço unitário editável"
                                />
                              </div>

                              <div className="w-24 text-right font-bold text-emerald-400 font-mono shrink-0">
                                R$ {(item.qty * item.price).toFixed(2).replace(".", ",")}
                              </div>

                              <button
                                type="button"
                                onClick={() => setManualItems((prev) => removeItemAt(prev, index))}
                                className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-gray-950 rounded transition-colors shrink-0 ml-auto md:ml-0"
                                title="Remover item"
                              >
                                <Trash2 size={15} />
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

          {/* SEÇÃO 3: PAGAMENTO, OBSERVAÇÕES & RESUMO FINANCEIRO */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6 space-y-3">
              <div>
                <label className="text-xs text-gray-400 font-medium">Forma de Pagamento</label>
                <select
                  value={manualPayment}
                  onChange={(e) => setManualPayment(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-red-500 uppercase font-semibold"
                >
                  <option value="pix">PIX</option>
                  <option value="cartao">Cartão de Crédito / Débito</option>
                  <option value="dinheiro">Dinheiro</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 font-medium">Observações / Detalhes</label>
                <input
                  type="text"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Ex: sem cebola, borda recheada, troco para R$ 100..."
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="sm:col-span-6 bg-gray-900/80 p-4 rounded-xl border border-gray-800 flex flex-col justify-between">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal dos Itens:</span>
                  <span className="font-mono text-white">
                    R${" "}
                    {manualItems
                      .reduce((s, i) => s + i.qty * i.price, 0)
                      .toFixed(2)
                      .replace(".", ",")}
                  </span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Taxa de Entrega:</span>
                  <span className="font-mono text-white">
                    {manualDeliveryType === "delivery"
                      ? `R$ ${(parseFloat(manualDeliveryFee) || 0).toFixed(2).replace(".", ",")}`
                      : "Grátis (Balcão)"}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm font-bold text-white pt-2 border-t border-gray-800">
                  <span>Total do Pedido:</span>
                  <span className="text-emerald-400 text-lg font-mono">
                    R${" "}
                    {(
                      manualItems.reduce((s, i) => s + i.qty * i.price, 0) +
                      (manualDeliveryType === "delivery" ? parseFloat(manualDeliveryFee) || 0 : 0)
                    )
                      .toFixed(2)
                      .replace(".", ",")}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800/80 mt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white rounded-xl text-xs font-semibold transition-colors border border-gray-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-red-950/50 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  Concluir & Criar Pedido
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
