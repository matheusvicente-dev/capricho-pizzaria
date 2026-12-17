import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  MessageCircle,
  Minus,
  Pizza,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { OrderItem, OrderRecord } from "@/lib/orders";
import type { Neighborhood } from "@/data/queries";
import {
  catalogPrice,
  calcOrderTotal,
  removeItemAt,
  updateItemCategory,
  updateItemPrice,
  updateItemProduct,
  updateItemQty,
  updateItemSize,
  type MenuCatalogItem,
  type ShowToastFn,
} from "./shared";

type OrderDraft = Omit<OrderRecord, "id" | "orderNumber" | "createdAt">;

export interface PasteWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  menuCatalog: MenuCatalogItem[];
  neighborhoodsList: Neighborhood[];
  parseWhatsAppOrderText: (
    rawText: string,
    options?: {
      neighborhoods?: { name: string; fee: number }[];
      products?: {
        name: string;
        category: string;
        broto?: number | null;
        grande?: number | null;
        price?: number | null;
      }[];
    },
  ) => {
    customerName: string;
    customerPhone?: string;
    deliveryType: "delivery" | "pickup";
    address?: string;
    neighborhood?: string;
    deliveryFee: number;
    subtotal: number;
    discount?: number;
    couponCode?: string;
    total: number;
    paymentMethod: string;
    changeFor?: string;
    items: OrderItem[];
    notes?: string;
    rawMessage: string;
  };
  onConfirmOrder: (draft: OrderDraft) => Promise<boolean>;
  showToast: ShowToastFn;
}

export function PasteWhatsAppModal(props: PasteWhatsAppModalProps) {
  if (!props.isOpen) return null;
  return <PasteWhatsAppModalContent {...props} />;
}

function PasteWhatsAppModalContent({
  onClose,
  menuCatalog,
  neighborhoodsList,
  parseWhatsAppOrderText,
  onConfirmOrder,
  showToast,
}: PasteWhatsAppModalProps) {
  const [pasteStep, setPasteStep] = useState<"input" | "review">("input");
  const [pasteText, setPasteText] = useState("");
  const [parsedDraft, setParsedDraft] = useState<OrderDraft | null>(null);

  const [draftAddCategory, setDraftAddCategory] = useState("salgadas");
  const [draftAddProductName, setDraftAddProductName] = useState("Calabresa");
  const [draftAddSize, setDraftAddSize] = useState<"grande" | "broto" | "unica">("grande");
  const [draftAddQty, setDraftAddQty] = useState(1);

  const availableDraftAddProducts = useMemo(
    () => menuCatalog.filter((p) => p.category === draftAddCategory),
    [menuCatalog, draftAddCategory],
  );

  const selectedAddProductName = useMemo(() => {
    if (
      availableDraftAddProducts.some(
        (p) => p.name.toLowerCase() === draftAddProductName.toLowerCase(),
      )
    ) {
      return availableDraftAddProducts.find(
        (p) => p.name.toLowerCase() === draftAddProductName.toLowerCase(),
      )!.name;
    }
    return availableDraftAddProducts[0]?.name ?? draftAddProductName;
  }, [availableDraftAddProducts, draftAddProductName]);

  const handleAnalyzeWhatsApp = () => {
    if (!pasteText.trim()) return;
    const parsed = parseWhatsAppOrderText(pasteText, {
      neighborhoods: neighborhoodsList,
      products: menuCatalog,
    });
    setParsedDraft({
      customerName: parsed.customerName,
      customerPhone: parsed.customerPhone,
      deliveryType: parsed.deliveryType,
      address: parsed.address,
      neighborhood: parsed.neighborhood,
      deliveryFee: parsed.deliveryFee,
      subtotal: parsed.subtotal,
      discount: parsed.discount,
      couponCode: parsed.couponCode,
      total: parsed.total,
      paymentMethod: parsed.paymentMethod,
      changeFor: parsed.changeFor,
      status: "recebido",
      items: parsed.items,
      notes: parsed.notes,
      rawMessage: parsed.rawMessage,
    });
    setPasteStep("review");
  };

  const applyDraftItems = (items: OrderItem[]) => {
    if (!parsedDraft) return;
    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    setParsedDraft({
      ...parsedDraft,
      items,
      subtotal,
      total: calcOrderTotal(
        subtotal,
        parsedDraft.deliveryType,
        parsedDraft.deliveryFee,
        parsedDraft.discount,
      ),
    });
  };

  const handleAddCatalogItemToDraft = () => {
    const prod =
      menuCatalog.find(
        (p) => p.name === selectedAddProductName && p.category === draftAddCategory,
      ) || menuCatalog.find((p) => p.category === draftAddCategory);
    if (!prod || !parsedDraft) return;

    const { price, size: catalogSize } = catalogPrice(prod, draftAddSize);

    const newItem: OrderItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name: prod.name,
      category: prod.category,
      size: catalogSize,
      qty: draftAddQty,
      price,
    };

    applyDraftItems([...parsedDraft.items, newItem]);
    setDraftAddQty(1);
  };

  const handleDraftItemObsChange = (idx: number, obs: string) => {
    if (!parsedDraft) return;
    const items = [...parsedDraft.items];
    items[idx] = { ...items[idx], obs: obs || undefined };
    setParsedDraft({ ...parsedDraft, items });
  };

  // Unused helper import check: updateItemPrice kept for parity if needed in future
  void updateItemPrice;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        className={`bg-gray-950 border border-gray-800 rounded-2xl w-full p-6 md:p-8 shadow-2xl max-h-[94vh] overflow-y-auto transition-all ${
          pasteStep === "review" ? "max-w-6xl" : "max-w-3xl"
        }`}
      >
        {/* CABEÇALHO DO MODAL */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-5">
          <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-lg">
            <ClipboardPaste size={22} />
            <span>
              {pasteStep === "input"
                ? "Importar Pedido do WhatsApp (Leitor Inteligente)"
                : "Revisar e Confirmar Dados do Pedido"}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-900 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {pasteStep === "input" ? (
          /* PASSO 1: COLAR O TEXTO */
          <div className="space-y-4">
            <p className="text-xs text-gray-400 leading-relaxed">
              Cole a mensagem que o cliente enviou no WhatsApp (pode ser texto solto, lista de
              compras ou mensagem formal). No próximo passo, você poderá{" "}
              <strong>revisar, ajustar bairros, alterar tamanhos e sabores do cardápio</strong>{" "}
              antes de gravar na cozinha.
            </p>

            <textarea
              rows={9}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`Exemplos aceitos:\n\n1) Mensagem natural:\n"Olá, quero 1 pizza de calabresa grande e 1 coca 2l pra entregar na rua das flores, no centro, n120, pagamento cartao"\n\n2) Mensagem formatada do cardápio:\n*NOVO PEDIDO*\nCliente: Mariana Costa\nTelefone: (11) 98822-1144\n▫️ 1x Quatro Queijos (Grande) — R$ 50,00\n📍 Endereço: Av. Paulista, 1500 - Bela Vista\nForma de Pagamento: PIX`}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono"
            />

            <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setPasteText(
                      `rua das flores, no centro, n120, pagamento cartao e quero uma calabresa grande e uma coca`,
                    );
                  }}
                  className="text-emerald-400 hover:underline"
                >
                  Exemplo 1 (Texto Livre)
                </button>
                <span className="text-gray-600">|</span>
                <button
                  type="button"
                  onClick={() => {
                    setPasteText(
                      `*NOVO PEDIDO WHATSAPP*\nCliente: Carlos Eduardo\nTelefone: (11) 98765-4321\n▫️ 1x Frango com Catupiry (Grande) — R$ 48,00\n▫️ 1x Coca-Cola 2L — R$ 15,00\n📍 Endereço: Rua Tiradentes, 88 - Centro\nForma de Pagamento: PIX\nTOTAL: R$ 68,00`,
                    );
                  }}
                  className="text-emerald-400 hover:underline"
                >
                  Exemplo 2 (Formatado)
                </button>
                <span className="text-gray-600">|</span>
                <button
                  type="button"
                  onClick={() => {
                    setPasteText(
                      `[20:15, 08/11/2026] João Silva: Opa boa noite! Quero 1 pizza grande meia calabresa meia portuguesa com borda de catupiry sem cebola e 1 guaraná 2l.\n[20:16, 08/11/2026] João Silva: Entrega na Rua das Palmeiras, 420, Jardim das Flores. Vou pagar no PIX, meu zap é 11991234567`,
                    );
                  }}
                  className="text-amber-400 hover:underline font-semibold"
                >
                  Exemplo 3 (Conversa c/ Meia-a-Meia + Borda)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-900 text-gray-400 hover:text-white rounded-lg text-xs font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAnalyzeWhatsApp}
                  disabled={!pasteText.trim()}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 size={15} /> Analisar e Revisar Dados 🔍
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* PASSO 2: TELA DE REVISÃO E EDIÇÃO AMPLIADA */
          parsedDraft && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* COLUNA ESQUERDA: MENSAGEM ORIGINAL DO WHATSAPP */}
                <div className="lg:col-span-4 bg-gray-900/80 p-4 rounded-xl border border-gray-800 flex flex-col">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      <MessageCircle size={15} /> Mensagem Original (WhatsApp)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(pasteText);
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
                  <div className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-xs text-gray-300 font-mono flex-1 overflow-y-auto max-h-[460px] whitespace-pre-wrap leading-relaxed">
                    {pasteText}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-2.5">
                    💡 Verifique se os itens, bairro e valores foram capturados. Modifique ou
                    adicione produtos pelo cardápio ao lado.
                  </p>
                </div>

                {/* COLUNA DIREITA: DADOS EXTRAÍDOS AMPLOS E TOTALMENTE EDITÁVEIS */}
                <div className="lg:col-span-8 space-y-4">
                  {/* DADOS DO CLIENTE */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-400 font-medium">Nome do Cliente</label>
                      <input
                        type="text"
                        value={parsedDraft.customerName || ""}
                        onChange={(e) =>
                          setParsedDraft({ ...parsedDraft, customerName: e.target.value })
                        }
                        className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 font-medium">
                        Telefone / WhatsApp
                      </label>
                      <input
                        type="text"
                        value={parsedDraft.customerPhone || ""}
                        onChange={(e) =>
                          setParsedDraft({ ...parsedDraft, customerPhone: e.target.value })
                        }
                        placeholder="(11) 98765-4321"
                        className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>
                  </div>

                  {/* TIPO: DELIVERY OU RETIRADA */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const found = neighborhoodsList.find(
                          (n) =>
                            n.name.toLowerCase() === (parsedDraft.neighborhood || "").toLowerCase(),
                        );
                        const fee = found ? found.fee : 5;
                        setParsedDraft({
                          ...parsedDraft,
                          deliveryType: "delivery",
                          deliveryFee: fee,
                          total: calcOrderTotal(
                            parsedDraft.subtotal,
                            "delivery",
                            fee,
                            parsedDraft.discount,
                          ),
                        });
                      }}
                      className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        parsedDraft.deliveryType === "delivery"
                          ? "bg-emerald-600/15 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-950/40"
                          : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800"
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          parsedDraft.deliveryType === "delivery"
                            ? "border-emerald-400 bg-emerald-400"
                            : "border-gray-600"
                        }`}
                      >
                        {parsedDraft.deliveryType === "delivery" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-950" />
                        )}
                      </span>
                      <span>🛵 Delivery (Entrega)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setParsedDraft({
                          ...parsedDraft,
                          deliveryType: "pickup",
                          deliveryFee: 0,
                          total: calcOrderTotal(
                            parsedDraft.subtotal,
                            "pickup",
                            0,
                            parsedDraft.discount,
                          ),
                        })
                      }
                      className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                        parsedDraft.deliveryType === "pickup"
                          ? "bg-emerald-600/15 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-950/40"
                          : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800"
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          parsedDraft.deliveryType === "pickup"
                            ? "border-emerald-400 bg-emerald-400"
                            : "border-gray-600"
                        }`}
                      >
                        {parsedDraft.deliveryType === "pickup" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-950" />
                        )}
                      </span>
                      <span>🏪 Retirada no Balcão</span>
                    </button>
                  </div>

                  {/* ENDEREÇO E BAIRRO PREDEFINIDO COM FRETE AUTOMÁTICO */}
                  {parsedDraft.deliveryType === "delivery" && (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-gray-900/60 p-3 rounded-xl border border-gray-800">
                      <div className="sm:col-span-7">
                        <label className="text-xs text-gray-400 font-medium flex items-center justify-between">
                          <span>Endereço (Rua e Nº)</span>
                          <span className="text-[11px] text-gray-500">Ex: Rua das Flores, 120</span>
                        </label>
                        <input
                          type="text"
                          value={parsedDraft.address || ""}
                          onChange={(e) =>
                            setParsedDraft({ ...parsedDraft, address: e.target.value })
                          }
                          placeholder="Nome da rua, número, complemento..."
                          className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="text-xs text-gray-400 font-medium flex items-center justify-between">
                          <span>Bairro (com Frete Automático)</span>
                          <span className="text-emerald-400 font-bold text-[11px]">
                            Frete: R$ {(parsedDraft.deliveryFee || 0).toFixed(2).replace(".", ",")}
                          </span>
                        </label>
                        <select
                          value={parsedDraft.neighborhood || ""}
                          onChange={(e) => {
                            const selectedBairro = e.target.value;
                            const found = neighborhoodsList.find(
                              (n) => n.name.toLowerCase() === selectedBairro.toLowerCase(),
                            );
                            const fee = found
                              ? found.fee
                              : selectedBairro
                                ? parsedDraft.deliveryFee
                                : 0;
                            setParsedDraft({
                              ...parsedDraft,
                              neighborhood: selectedBairro,
                              deliveryFee: fee,
                              total: calcOrderTotal(
                                parsedDraft.subtotal,
                                parsedDraft.deliveryType,
                                fee,
                                parsedDraft.discount,
                              ),
                            });
                          }}
                          className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-emerald-500 font-medium"
                        >
                          <option value="">Selecione o Bairro...</option>
                          {neighborhoodsList.map((n) => (
                            <option key={n.id} value={n.name}>
                              {n.name} (Taxa: R$ {n.fee.toFixed(2).replace(".", ",")})
                            </option>
                          ))}
                          {parsedDraft.neighborhood &&
                            !neighborhoodsList.some(
                              (n) =>
                                n.name.toLowerCase() === parsedDraft.neighborhood?.toLowerCase(),
                            ) && (
                              <option value={parsedDraft.neighborhood}>
                                {parsedDraft.neighborhood} (Detectado do texto)
                              </option>
                            )}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* ABA DE ITENS DO PEDIDO */}
                  <div className="bg-gray-900/70 p-4 rounded-xl border border-gray-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                          <Pizza size={15} className="text-emerald-400" /> Itens Identificados
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                          {parsedDraft.items.length}{" "}
                          {parsedDraft.items.length === 1 ? "item" : "itens"}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400 font-mono">
                        Subtotal:{" "}
                        <strong className="text-emerald-400 font-bold">
                          R$ {parsedDraft.subtotal.toFixed(2).replace(".", ",")}
                        </strong>
                      </span>
                    </div>

                    {/* LISTA DE ITENS */}
                    <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                      {parsedDraft.items.length === 0 ? (
                        <div className="text-center py-6 text-gray-500 text-xs bg-gray-950/60 rounded-xl border border-gray-800">
                          Nenhum item no pedido. Adicione itens do cardápio abaixo.
                        </div>
                      ) : (
                        parsedDraft.items.map((item, index) => {
                          const isBebida = item.category === "bebidas";
                          return (
                            <div
                              key={item.id || index}
                              className="bg-gray-950 p-3.5 rounded-xl border border-gray-800/90 hover:border-gray-700 transition-colors shadow-sm space-y-2.5"
                            >
                              {/* LINHA 1 */}
                              <div className="flex items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  {/* Quantidade com botões +/- */}
                                  <div className="flex items-center border border-gray-800 bg-gray-900 rounded-lg overflow-hidden shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyDraftItems(
                                          updateItemQty(
                                            parsedDraft.items,
                                            index,
                                            Math.max(1, item.qty - 1),
                                          ),
                                        )
                                      }
                                      className="px-2 py-1 text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                                    >
                                      <Minus size={12} />
                                    </button>
                                    <span className="px-2 font-mono font-bold text-xs text-white min-w-[20px] text-center">
                                      {item.qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyDraftItems(
                                          updateItemQty(parsedDraft.items, index, item.qty + 1),
                                        )
                                      }
                                      className="px-2 py-1 text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>

                                  {/* Filtro de Categoria da Linha */}
                                  <div className="w-28 shrink-0">
                                    <select
                                      value={item.category || "salgadas"}
                                      onChange={(e) =>
                                        applyDraftItems(
                                          updateItemCategory(
                                            parsedDraft.items,
                                            index,
                                            e.target.value,
                                            menuCatalog,
                                          ),
                                        )
                                      }
                                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-xs text-gray-300 font-medium focus:outline-none focus:border-emerald-500"
                                      title="Filtrar categoria do item"
                                    >
                                      <option value="salgadas">🍕 Salgadas</option>
                                      <option value="doces">🍫 Doces</option>
                                      <option value="bebidas">🥤 Bebidas</option>
                                      <option value="combos">🎁 Combos</option>
                                      <option value="promocoes">🏷️ Promoções</option>
                                      <option value="outros">📦 Outros</option>
                                    </select>
                                  </div>

                                  {/* Seletor do produto filtrado pela categoria */}
                                  <div className="flex-1 min-w-[140px]">
                                    <select
                                      value={item.name}
                                      onChange={(e) =>
                                        applyDraftItems(
                                          updateItemProduct(
                                            parsedDraft.items,
                                            index,
                                            e.target.value,
                                            menuCatalog,
                                          ),
                                        )
                                      }
                                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-semibold focus:outline-none focus:border-emerald-500 truncate"
                                    >
                                      {!menuCatalog.some(
                                        (p) =>
                                          p.name.toLowerCase() === item.name.toLowerCase() &&
                                          p.category === item.category,
                                      ) && (
                                        <option value={item.name}>
                                          {item.name} (Personalizado)
                                        </option>
                                      )}
                                      {menuCatalog
                                        .filter(
                                          (p) => !item.category || p.category === item.category,
                                        )
                                        .map((p) => (
                                          <option key={p.id} value={p.name}>
                                            {p.name}
                                          </option>
                                        ))}
                                    </select>
                                  </div>
                                </div>

                                {/* Total do item e Botão Excluir */}
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="font-mono font-bold text-sm text-emerald-400">
                                    R$ {(item.qty * item.price).toFixed(2).replace(".", ",")}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      applyDraftItems(removeItemAt(parsedDraft.items, index))
                                    }
                                    className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                    title="Remover item"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </div>

                              {/* LINHA 2 */}
                              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-900 text-xs">
                                {!isBebida && (
                                  <div className="flex items-center gap-1 bg-gray-900 p-0.5 rounded-lg border border-gray-800 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyDraftItems(
                                          updateItemSize(
                                            parsedDraft.items,
                                            index,
                                            "grande",
                                            menuCatalog,
                                          ),
                                        )
                                      }
                                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                                        item.size === "grande"
                                          ? "bg-emerald-600 text-white shadow-sm"
                                          : "text-gray-400 hover:text-white"
                                      }`}
                                    >
                                      Grande
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyDraftItems(
                                          updateItemSize(
                                            parsedDraft.items,
                                            index,
                                            "broto",
                                            menuCatalog,
                                          ),
                                        )
                                      }
                                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                                        item.size === "broto"
                                          ? "bg-emerald-600 text-white shadow-sm"
                                          : "text-gray-400 hover:text-white"
                                      }`}
                                    >
                                      Broto
                                    </button>
                                  </div>
                                )}

                                {item.adicionais && item.adicionais.length > 0 && (
                                  <span className="px-2 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium text-[11px] shrink-0">
                                    + {item.adicionais.map((a) => a.name).join(", ")}
                                  </span>
                                )}

                                <div className="flex-1 min-w-[200px]">
                                  <input
                                    type="text"
                                    value={item.obs || ""}
                                    onChange={(e) =>
                                      handleDraftItemObsChange(index, e.target.value)
                                    }
                                    placeholder="Observação da pizza (ex: sem cebola, massa fina, bem assada...)"
                                    className="w-full bg-gray-900/90 border border-gray-800/80 rounded-lg px-2.5 py-1 text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* BARRA INFERIOR COMPACTA: + ADICIONAR ITEM DO CARDÁPIO */}
                    <div className="bg-gray-950 p-2.5 rounded-xl border border-gray-800/80 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-gray-400 font-semibold flex items-center gap-1 shrink-0 text-[11px]">
                        <Plus size={13} className="text-emerald-400" /> Incluir Item:
                      </span>

                      <select
                        value={draftAddCategory}
                        onChange={(e) => setDraftAddCategory(e.target.value)}
                        className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-gray-200 text-xs focus:outline-none focus:border-emerald-500"
                      >
                        <option value="salgadas">🍕 Salgadas</option>
                        <option value="doces">🍫 Doces</option>
                        <option value="bebidas">🥤 Bebidas</option>
                        <option value="combos">🎁 Combos</option>
                        <option value="promocoes">🏷️ Promoções</option>
                        <option value="outros">📦 Outros</option>
                      </select>

                      <select
                        value={selectedAddProductName}
                        onChange={(e) => setDraftAddProductName(e.target.value)}
                        className="flex-1 min-w-[150px] bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-white text-xs font-medium focus:outline-none focus:border-emerald-500 truncate"
                      >
                        {availableDraftAddProducts.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name}{" "}
                            {p.category === "bebidas"
                              ? `— R$ ${(p.price ?? 0).toFixed(2).replace(".", ",")}`
                              : `— Gr: R$ ${(p.grande ?? 0).toFixed(2).replace(".", ",")} | Br: R$ ${(p.broto ?? 0).toFixed(2).replace(".", ",")}`}
                          </option>
                        ))}
                      </select>

                      {draftAddCategory !== "bebidas" && (
                        <select
                          value={draftAddSize}
                          onChange={(e) =>
                            setDraftAddSize(e.target.value as "grande" | "broto" | "unica")
                          }
                          className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-gray-300 text-xs focus:outline-none focus:border-emerald-500"
                        >
                          <option value="grande">Grande</option>
                          <option value="broto">Broto</option>
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={handleAddCatalogItemToDraft}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors shrink-0 shadow-sm"
                      >
                        <Plus size={13} /> Adicionar
                      </button>
                    </div>
                  </div>

                  {/* FORMA DE PAGAMENTO E TOTAL CALCULADO */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-xs text-gray-400 font-medium">
                        Forma de Pagamento
                      </label>
                      <select
                        value={parsedDraft.paymentMethod}
                        onChange={(e) =>
                          setParsedDraft({ ...parsedDraft, paymentMethod: e.target.value })
                        }
                        className="w-full bg-gray-900 border border-gray-800 rounded-lg p-2.5 text-xs text-white mt-1 focus:outline-none focus:border-emerald-500 uppercase font-medium"
                      >
                        <option value="cartao">Cartão (Maquininha)</option>
                        <option value="pix">PIX</option>
                        <option value="dinheiro">Dinheiro</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between bg-gray-900/80 p-3.5 rounded-xl border border-gray-800">
                      <div>
                        <span className="text-xs text-gray-400 block font-medium">
                          Total com Frete:
                        </span>
                        <span className="text-[11px] text-gray-500">
                          (Itens: R$ {parsedDraft.subtotal.toFixed(2).replace(".", ",")} + Frete: R${" "}
                          {(parsedDraft.deliveryType === "delivery" ? parsedDraft.deliveryFee : 0)
                            .toFixed(2)
                            .replace(".", ",")}
                          )
                        </span>
                      </div>
                      <span className="text-xl font-black text-emerald-400 font-mono">
                        R${" "}
                        {calcOrderTotal(
                          parsedDraft.subtotal,
                          parsedDraft.deliveryType,
                          parsedDraft.deliveryFee,
                          parsedDraft.discount,
                        )
                          .toFixed(2)
                          .replace(".", ",")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* RODAPÉ DE AÇÕES */}
              <div className="flex justify-between items-center gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setPasteStep("input")}
                  className="px-4 py-2.5 bg-gray-900 text-gray-300 hover:text-white rounded-lg text-xs font-medium border border-gray-800 transition-colors"
                >
                  ← Voltar para o Texto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onConfirmOrder(parsedDraft).then((ok) => {
                      if (ok) onClose();
                    });
                  }}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5 transition-colors"
                >
                  <Check size={16} /> Confirmar & Criar Pedido Oficial
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
