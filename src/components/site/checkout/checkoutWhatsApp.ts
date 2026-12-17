import type { CartItem } from "@/lib/commerce/cart";
import { getWhatsAppUrl } from "@/lib/core/brand";
import { placePublicOrder } from "@/lib/orders";
import { saveLastCustomerOrder } from "@/lib/store/store-ops";
import type { Neighborhood } from "@/data/queries";

export interface CheckoutWhatsAppInput {
  orderNumber?: number;
  orderId?: string;
  marketingOptIn?: boolean;
  customerName: string;
  customerPhone: string;
  items: CartItem[];
  deliveryType: "delivery" | "pickup";
  street: string;
  number: string;
  complement: string;
  neighborhoodName?: string;
  reference: string;
  cep: string;
  subtotal: number;
  couponCode?: string;
  discountAmount: number;
  deliveryFee: number;
  finalTotal: number;
  paymentMethod: "pix" | "cartao" | "dinheiro" | "";
  changeFor: string;
  whatsappNumber?: string;
}

export function formatPhoneMask(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export async function lookupAddressByCep(
  cepCode: string,
  neighborhoods?: Neighborhood[],
): Promise<{ street: string; neighborhoodId?: string } | null> {
  const res = await fetch(`https://viacep.com.br/ws/${cepCode}/json/`);
  const data = await res.json();
  if (data.erro) return null;
  const normalize = (str: string) =>
    str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const match = neighborhoods?.find((n) => normalize(n.name) === normalize(data.bairro));
  return { street: data.logradouro, neighborhoodId: match?.id };
}

export function buildCheckoutWhatsAppUrl(input: CheckoutWhatsAppInput): string {
  const num = input.orderNumber ?? "";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  let msg = `*🍕 NOVO PEDIDO #${num}*\n`;
  msg += `*Capricho Pizzaria*\n`;
  msg += `----------------------------------\n\n`;
  if (input.customerName.trim()) msg += `👤 *Cliente:* ${input.customerName.trim()}\n`;
  if (input.customerPhone.trim()) msg += `📱 *Telefone:* ${input.customerPhone.trim()}\n`;
  msg += `\n*📋 MEU PEDIDO:*\n`;

  const lines = input.items.map((i) => {
    const sizeText = i.size === "unica" ? "" : `(${i.size === "broto" ? "Broto" : "Grande"}) `;
    let details = `▫️ ${i.qty}x ${i.name} ${sizeText}— R$ ${(i.price * i.qty).toFixed(2).replace(".", ",")}`;
    if (i.adicionais && i.adicionais.length > 0) {
      details += `\n    ➕ Adicionais: ${i.adicionais.map((a) => a.name).join(", ")}`;
    }
    if (i.obs) details += `\n    📝 Obs: ${i.obs}`;
    return details;
  });
  msg += lines.join("\n");

  if (input.deliveryType === "delivery") {
    msg += `\n\n*🛵 ENTREGA:*`;
    msg += `\n📍 ${input.street}, ${input.number}`;
    if (input.complement) msg += ` - ${input.complement}`;
    msg += `\nBairro: ${input.neighborhoodName || "Não informado"}`;
    if (input.reference) msg += `\nReferência: ${input.reference}`;
    if (input.cep) msg += `\nCEP: ${input.cep}`;
  } else {
    msg += `\n\n*🛍️ RETIRADA NO BALCÃO*`;
  }

  msg += `\n\n*💵 PAGAMENTO:*`;
  msg += `\nSubtotal: R$ ${input.subtotal.toFixed(2).replace(".", ",")}`;
  if (input.couponCode && input.discountAmount > 0) {
    msg += `\n🎟️ Cupom (${input.couponCode}): - R$ ${input.discountAmount.toFixed(2).replace(".", ",")}`;
  }
  if (input.deliveryType === "delivery") {
    msg += `\nTaxa de entrega: R$ ${input.deliveryFee.toFixed(2).replace(".", ",")}`;
  }
  msg += `\n*TOTAL: R$ ${input.finalTotal.toFixed(2).replace(".", ",")}*`;

  let paymentText = "";
  if (input.paymentMethod === "pix") paymentText = "PIX";
  if (input.paymentMethod === "cartao") paymentText = "Cartão (Levar maquininha)";
  if (input.paymentMethod === "dinheiro") {
    paymentText = input.changeFor
      ? `Dinheiro (Troco para R$ ${parseFloat(input.changeFor).toFixed(2).replace(".", ",")})`
      : "Dinheiro (Sem troco)";
  }
  msg += `\nForma escolhida: ${paymentText}`;

  if (origin && input.orderId) {
    msg += `\n\n📍 *Acompanhar status ao vivo:*\n${origin}/pedido/${input.orderId}`;
  }

  return getWhatsAppUrl(input.whatsappNumber || "", msg);
}

/**
 * Registra o pedido no banco (que valida tudo) e abre o WhatsApp com o número oficial.
 * `popup` é uma aba aberta antes de qualquer await: o celular bloqueia window.open depois dele.
 */
export async function placeCheckoutOrder(
  input: CheckoutWhatsAppInput,
  popup: Window | null,
): Promise<{ id: string; orderNumber: number }> {
  const recordedOrder = await placePublicOrder({
    customerName: input.customerName.trim() || "Cliente",
    customerPhone: input.customerPhone.trim() || undefined,
    deliveryType: input.deliveryType,
    // a referência vai no endereço: endereço não sai na página pública de rastreio (observação sai)
    address:
      input.deliveryType === "delivery"
        ? `${input.street}, ${input.number}${input.complement ? " - " + input.complement : ""}${
            input.reference.trim() ? ` (Ref: ${input.reference.trim()})` : ""
          }`
        : undefined,
    neighborhood: input.neighborhoodName || undefined,
    deliveryFee: input.deliveryFee,
    subtotal: input.subtotal,
    discount: input.discountAmount > 0 ? input.discountAmount : undefined,
    couponCode: input.couponCode,
    total: input.finalTotal,
    paymentMethod: input.paymentMethod,
    changeFor: input.paymentMethod === "dinheiro" ? input.changeFor : undefined,
    marketingOptIn: input.marketingOptIn ?? false,
    items: input.items.map((i) => ({
      id: i.id,
      slug: i.slug,
      name: i.name,
      category:
        i.category ||
        (i.slug.startsWith("meia-") ? "meia-a-meia" : i.size === "unica" ? "bebidas" : "salgadas"),
      size: i.size,
      qty: i.qty,
      price: i.price,
      adicionais: i.adicionais?.map((a) => ({ name: a.name, price: a.price })),
      obs: i.obs,
    })),
  });

  saveLastCustomerOrder({
    orderId: recordedOrder.id,
    orderNumber: recordedOrder.orderNumber,
    customerName: input.customerName.trim() || "Cliente",
    createdAt: recordedOrder.createdAt,
    items: input.items,
  });

  const url = buildCheckoutWhatsAppUrl({
    ...input,
    orderNumber: recordedOrder.orderNumber,
    orderId: recordedOrder.id,
  });
  if (popup && !popup.closed) popup.location.href = url;
  else window.open(url, "_blank");
  return { id: recordedOrder.id, orderNumber: recordedOrder.orderNumber };
}
