import { salgadas, doces, bebidas } from "@/data/pizzas";
import type { OrderItem, OrderRecord, OrderStatus } from "@/lib/orders";

// Gera o texto puro da mensagem de status para WhatsApp ou Webhook
export function formatStatusWhatsAppText(order: OrderRecord, status: OrderStatus): string {
  const name = order.customerName ? order.customerName.trim() : "Cliente";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const trackingLine = origin ? `\n\n📍 *Acompanhe ao vivo:* ${origin}/pedido/${order.id}` : "";

  const itemsSummary =
    order.items && order.items.length > 0
      ? `\n\n*Itens:* ${order.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}`
      : "";

  switch (status) {
    case "recebido":
      return `Olá, *${name}*! 👋🍕\nSeu pedido *#${order.orderNumber}* foi *recebido* na *Pizzaria Capricho* e já está entrando em preparo na nossa cozinha!${itemsSummary}\n*Total:* R$ ${order.total.toFixed(2).replace(".", ",")}${trackingLine}`;
    case "preparando":
      return `Olá, *${name}*! 👨‍🍳🔥\nSeu pedido *#${order.orderNumber}* foi recebido na cozinha e já está *em preparo* no nosso forno com todo capricho!${itemsSummary}\nLogo estará pronto!${trackingLine}`;
    case "pronto":
      return order.deliveryType === "pickup"
        ? `Olá, *${name}*! 🍕✨\nSeu pedido *#${order.orderNumber}* já está PRONTO e quentinho esperando por você no balcão da *Pizzaria Capricho*!${trackingLine}`
        : `Olá, *${name}*! 🍕✨\nSeu pedido *#${order.orderNumber}* acabou de sair do forno e já está pronto aguardando o motoboy para entrega!${trackingLine}`;
    case "em_entrega":
      return `Olá, *${name}*! 🛵💨\nBoa notícia: Seu pedido *#${order.orderNumber}* acabou de sair para entrega com nosso entregador!\nFique atento(a) que logo chega aí.${trackingLine}`;
    case "entregue":
      return `Olá, *${name}*! 🎉🍕\nSeu pedido *#${order.orderNumber}* foi concluído com sucesso. Esperamos que goste muito! Bom apetite e obrigado pela preferência na *Pizzaria Capricho*! ⭐`;
    case "cancelado":
      return `Olá, *${name}*.\nInformamos que o seu pedido *#${order.orderNumber}* foi cancelado. Se tiver alguma dúvida ou desejar alterar algo, nos chame por aqui!`;
  }
}

// Gera link com mensagem automática para notificar o cliente pelo WhatsApp sobre o status
export function buildWhatsAppStatusMessage(order: OrderRecord, status: OrderStatus): string {
  const statusText = formatStatusWhatsAppText(order, status);
  return buildWhatsAppDirectLink(order.customerPhone || "", statusText);
}

// Gera link de WhatsApp para Pesquisa de Satisfação (Pós-Venda) e Avaliação no Google
export function buildWhatsAppPostSaleMessage(
  order: OrderRecord,
  customTemplate?: string,
  googleReviewUrl?: string,
): string {
  const name = order.customerName ? order.customerName.trim() : "Cliente";
  const defaultGoogleUrl = googleReviewUrl || "https://maps.google.com/?cid=capricho-pizzaria";

  let message =
    customTemplate ||
    `Olá, *{nome}*! 🍕✨ Aqui é da *Capricho Pizzaria*.\n\n` +
      `Sua pizza do pedido *#{pedido}* chegou quentinha e no capricho? Esperamos que você tenha adorado cada pedaço!\n\n` +
      `⭐ *Poderia nos avaliar rapidinho com 5 estrelas no Google? (Leva 15 segundos):*\n{link_google}\n\n` +
      `Sua avaliação é fundamental para nós. Muito obrigado pela preferência e tenha uma ótima noite! ❤️`;

  message = message
    .replace(/{nome}/g, name)
    .replace(/{pedido}/g, String(order.orderNumber))
    .replace(/{link_google}/g, defaultGoogleUrl);

  return buildWhatsAppDirectLink(order.customerPhone || "", message);
}

// Gera link genérico de WhatsApp para mensagens de Marketing e CRM
export function buildWhatsAppDirectLink(phone: string, text: string): string {
  const clean = (phone || "").replace(/\D/g, "");
  const encoded = encodeURIComponent(text);
  if (clean && clean.length >= 10) {
    const formatted = clean.startsWith("55") ? clean : `55${clean}`;
    return `https://wa.me/${formatted}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

// ============================================================================
// Motor Inteligente V2 de Interpretação de Mensagens do WhatsApp
// Suporta: Conversa natural, Cópias do WhatsApp Web com [hora, data],
// Meia-a-Meia ("1/2 X 1/2 Y", "meia X meia Y"), Bordas, Adicionais, Obs e Catálogo Completo
// ============================================================================

interface CatalogEntry {
  name: string;
  category: string;
  brotoPrice?: number;
  grandePrice?: number;
  price?: number;
  keywords: string[];
}

function normalizeStr(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function generateKeywordsForProduct(name: string): string[] {
  const base = normalizeStr(name);
  const variants = new Set<string>([base]);

  const replacements: [RegExp, string][] = [
    [/\bii\b/g, "2"],
    [/\biii\b/g, "3"],
    [/\biv\b/g, "4"],
    [/\bv\b/g, "5"],
    [/\bquatro queijos\b/g, "4 queijos"],
    [/\btres queijos\b/g, "3 queijos"],
    [/\bdois queijos\b/g, "2 queijos"],
    [/\bcinco queijos\b/g, "5 queijos"],
    [/\bmucarela\b/g, "mussarela"],
    [/\bmarguerita\b/g, "margherita"],
    [/\bcoca-cola\b/g, "coca cola"],
    [/\bcoca-cola 2l\b/g, "coca 2l"],
    [/\bguarana antarctica\b/g, "guarana"],
  ];

  for (const [regex, rep] of replacements) {
    if (regex.test(base)) {
      variants.add(base.replace(regex, rep));
    }
  }

  if (base === "frango") {
    variants.add("frango com catupiry");
    variants.add("frango c catupiry");
    variants.add("frango c/ catupiry");
    variants.add("frango catupiry");
  }
  if (base === "mucarela") {
    variants.add("mussarela");
    variants.add("mozarela");
  }
  if (base.includes("coca-cola 2l")) {
    variants.add("coca 2 litros");
    variants.add("coca 2l");
    variants.add("coca cola 2l");
    variants.add("coca");
  }
  if (base.includes("fanta laranja")) {
    variants.add("fanta laranja 2l");
    variants.add("fanta laranja");
    variants.add("fanta");
  }
  if (base.includes("fanta uva")) {
    variants.add("fanta uva 2l");
    variants.add("fanta uva");
  }

  return Array.from(variants).sort((a, b) => b.length - a.length);
}

function buildCompleteCatalog(
  customProducts?: {
    name: string;
    category: string;
    broto?: number | null;
    grande?: number | null;
    price?: number | null;
  }[],
): CatalogEntry[] {
  const map = new Map<string, CatalogEntry>();

  for (const p of salgadas) {
    map.set(normalizeStr(p.name), {
      name: p.name,
      category: "salgadas",
      brotoPrice: p.broto,
      grandePrice: p.grande,
      price: p.grande,
      keywords: generateKeywordsForProduct(p.name),
    });
  }
  for (const p of doces) {
    map.set(normalizeStr(p.name), {
      name: p.name,
      category: "doces",
      brotoPrice: p.broto,
      grandePrice: p.grande,
      price: p.grande,
      keywords: generateKeywordsForProduct(p.name),
    });
  }
  for (const b of bebidas) {
    map.set(normalizeStr(b.name), {
      name: b.name,
      category: "bebidas",
      price: b.price,
      keywords: generateKeywordsForProduct(b.name),
    });
  }

  if (customProducts && customProducts.length > 0) {
    for (const p of customProducts) {
      map.set(normalizeStr(p.name), {
        name: p.name,
        category: p.category || "salgadas",
        brotoPrice: p.broto ?? undefined,
        grandePrice: p.grande ?? undefined,
        price: p.price ?? p.grande ?? p.broto ?? 45,
        keywords: generateKeywordsForProduct(p.name),
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.name.length - a.name.length);
}

export interface WhatsAppParserOptions {
  neighborhoods?: { name: string; fee: number }[];
  products?: {
    name: string;
    category: string;
    broto?: number | null;
    grande?: number | null;
    price?: number | null;
  }[];
}

export function parseWhatsAppOrderText(
  rawText: string,
  options?: WhatsAppParserOptions,
): {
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
  paymentMethod: "pix" | "cartao" | "dinheiro" | string;
  changeFor?: string;
  items: OrderItem[];
  notes?: string;
  rawMessage: string;
} {
  let headerSenderName = "";
  let headerSenderPhone = "";

  const cleanedLines = rawText.split("\n").map((line) => {
    const waHeaderMatch = line.match(
      /^\[?\d{1,2}:\d{2}(?::\d{2})?(?:,?\s+\d{1,2}\/\d{1,2}\/\d{2,4})?\]?\s*[-–]?\s*([^:]{2,35}):\s*(.*)$/,
    );
    if (waHeaderMatch) {
      const sender = waHeaderMatch[1].trim();
      const content = waHeaderMatch[2].trim();
      const senderNorm = normalizeStr(sender);
      if (
        !senderNorm.includes("capricho") &&
        !senderNorm.includes("pizzaria") &&
        !senderNorm.includes("atendimento")
      ) {
        if (/\d{8,}/.test(sender)) {
          headerSenderPhone = sender;
        } else if (!headerSenderName) {
          headerSenderName = sender;
        }
      }
      return content;
    }
    return line;
  });

  const cleanBody = cleanedLines.join("\n");
  const norm = normalizeStr(cleanBody);
  const catalog = buildCompleteCatalog(options?.products);

  // 1. Forma de Pagamento
  let paymentMethod: "pix" | "cartao" | "dinheiro" = "pix";
  if (
    norm.includes("cartao") ||
    norm.includes("credito") ||
    norm.includes("debito") ||
    norm.includes("maquininha") ||
    norm.includes("vr") ||
    norm.includes("vale")
  ) {
    paymentMethod = "cartao";
  } else if (norm.includes("dinheiro") || norm.includes("troco") || norm.includes("especie")) {
    paymentMethod = "dinheiro";
  } else if (norm.includes("pix")) {
    paymentMethod = "pix";
  }

  // 2. Troco
  let changeFor: string | undefined = undefined;
  const trocoMatch = norm.match(/troco\s*(?:para|pra|p\/)?\s*r?\$?\s*(\d+(?:[.,]\d{1,2})?)/);
  if (trocoMatch) changeFor = trocoMatch[1].replace(",", ".");

  // 3. Tipo de entrega
  let deliveryType: "delivery" | "pickup" = "delivery";
  if (
    norm.includes("retirada") ||
    norm.includes("balcao") ||
    norm.includes("vou buscar") ||
    norm.includes("vou retirar") ||
    norm.includes("pegar ai") ||
    norm.includes("pego ai") ||
    norm.includes("retirar no local")
  ) {
    deliveryType = "pickup";
  }

  // 4. Telefone
  let customerPhone: string | undefined = undefined;
  const phoneSource = cleanBody + " " + headerSenderPhone;
  const phoneMatch = phoneSource.match(
    /(?:(?:\+?55\s*)?(?:\(?([1-9]{2})\)?\s*)?(9\d{4}[-.\s]?\d{4}|\d{4}[-.\s]?\d{4}))/,
  );
  if (phoneMatch) {
    const ddd = phoneMatch[1] || "12";
    const num = phoneMatch[2].replace(/\D/g, "");
    if (num.length >= 8) {
      customerPhone = `(${ddd}) ${
        num.length === 9
          ? num.slice(0, 5) + "-" + num.slice(5)
          : num.slice(0, 4) + "-" + num.slice(4)
      }`;
    }
  }

  // 5. Nome do Cliente
  let customerName = headerSenderName || "Cliente WhatsApp";
  const nameExplicitMatch = cleanBody.match(
    /(?:👤\s*\*?cliente\*?|cliente|meu nome e|meu nome é|nome|sou o|sou a|aqui e o|aqui e a|falar com)[:\s*]+([a-zA-ZÀ-ÿ\s]{2,35}?)(?:\n|,|\.|-|$)/i,
  );
  if (nameExplicitMatch && nameExplicitMatch[1].trim().length > 1) {
    customerName = nameExplicitMatch[1].trim();
  }

  // 6. Cupom de Desconto
  let couponCode: string | undefined = undefined;
  let discount: number | undefined = undefined;
  const couponMatch = cleanBody.match(/Cupom\s*\(([^)]+)\)\s*:\s*-\s*R\$\s*([\d.,]+)/i);
  if (couponMatch) {
    couponCode = couponMatch[1].trim().toUpperCase();
    discount = parseFloat(couponMatch[2].replace(".", "").replace(",", ".")) || undefined;
  }

  // 7. Bairro e Taxa de Entrega
  let neighborhood: string | undefined = undefined;
  let deliveryFee = deliveryType === "delivery" ? 5.0 : 0;

  // Endereço e bairro são lidos mesmo se o texto falar em retirada: o robô avisa o conflito
  const explicitBairroMatch = cleanBody.match(/Bairro:\s*([^\n,]+)/i);
  if (explicitBairroMatch) {
    const candidateBairro = explicitBairroMatch[1].trim();
    if (candidateBairro && normalizeStr(candidateBairro) !== "nao informado") {
      neighborhood = candidateBairro;
    }
  }

  if (options?.neighborhoods && options.neighborhoods.length > 0) {
    const sortedNeighs = [...options.neighborhoods].sort((a, b) => b.name.length - a.name.length);
    for (const n of sortedNeighs) {
      const nNorm = normalizeStr(n.name);
      if ((neighborhood && normalizeStr(neighborhood) === nNorm) || norm.includes(nNorm)) {
        neighborhood = n.name;
        if (deliveryType === "delivery") deliveryFee = n.fee;
        break;
      }
    }
  }

  const explicitFeeMatch = cleanBody.match(/Taxa de entrega[^:]*:\s*R\$\s*([\d.,]+)/i);
  if (explicitFeeMatch && deliveryType === "delivery") {
    const parsedFee = parseFloat(explicitFeeMatch[1].replace(".", "").replace(",", "."));
    if (!isNaN(parsedFee)) deliveryFee = parsedFee;
  }

  // 8. Endereço Completo
  let address: string | undefined = undefined;
  const explicitPinMatch = cleanBody.match(/📍\s*([^\n]+)/);
  if (explicitPinMatch && !explicitPinMatch[1].includes("http")) {
    address = explicitPinMatch[1].trim();
    const refMatch = cleanBody.match(/Refer[êe]ncia:\s*([^\n]+)/i);
    if (refMatch) {
      address += ` (Ref: ${refMatch[1].trim()})`;
    }
  } else {
    const numberMatch = cleanBody.match(/(?:n[ºo°.]?|numero|num|,)\s*(\d{1,5}[a-zA-Z]?)\b/i);
    const numberFound = numberMatch ? numberMatch[1] : undefined;

    const streetMatch = cleanBody.match(
      /(?:rua|av\.?|avenida|alameda|travessa|estrada|rodovia|praca|praça|r\.)\s+([a-zA-ZÀ-ÿ0-9\s.'-]+?)(?:,|\s+n[ºo°.]|\s+numero|\s+bairro|\s+no\s+bairro|\s+perto|\s+proximo|\s+pagamento|\s+pix|\s+cartao|\s+dinheiro|$|\n)/i,
    );
    if (streetMatch) {
      let streetFull = streetMatch[0]
        .replace(/(\s+(?:,\s*)?(?:no\s+)?(?:bairro|pagamento|pix|cartao|dinheiro).*)$/i, "")
        .replace(/\s+no\s*$/i, "")
        .replace(/[,.\s]+$/, "")
        .trim();
      streetFull = streetFull.charAt(0).toUpperCase() + streetFull.slice(1);
      if (numberFound && !streetFull.includes(numberFound)) {
        address = `${streetFull}, ${numberFound}`;
      } else {
        address = streetFull;
      }
    }
  }

  // 9. Extração de Itens
  const items: OrderItem[] = [];
  const lines = cleanBody
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const structuredMatch = line.match(
      /^(?:▫️|\*|-|•)\s*(\d+)x\s+(.+?)(?:\s*\((Broto|Grande|Única|Unica)\))?\s*(?:—|\s+-)\s*R\$\s*([\d.,]+)/i,
    );
    if (structuredMatch) {
      const qty = parseInt(structuredMatch[1], 10) || 1;
      const rawName = structuredMatch[2].trim();
      const sizeStr = normalizeStr(structuredMatch[3] || "");
      const totalLinePrice =
        parseFloat(structuredMatch[4].replace(".", "").replace(",", ".")) || 45;
      const unitPrice = Math.round((totalLinePrice / qty) * 100) / 100;

      const size: "broto" | "grande" | "unica" = sizeStr.includes("broto")
        ? "broto"
        : sizeStr.includes("grande")
          ? "grande"
          : rawName.toLowerCase().includes("coca") || rawName.toLowerCase().includes("guaran")
            ? "unica"
            : "grande";

      const matchedCat =
        catalog.find((c) => normalizeStr(c.name) === normalizeStr(rawName))?.category ||
        (rawName.toLowerCase().includes("meia")
          ? "meia-a-meia"
          : size === "unica"
            ? "bebidas"
            : "salgadas");

      const itemObj: OrderItem = {
        id: `item_${Date.now()}_${i}`,
        name: rawName,
        category: matchedCat,
        size,
        qty,
        price: unitPrice,
      };

      while (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (nextLine.startsWith("➕") || /^adicionais:/i.test(nextLine)) {
          const addNames = nextLine
            .replace(/^(?:➕\s*)?adicionais:\s*/i, "")
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean);
          itemObj.adicionais = addNames.map((name) => ({ name, price: 0 }));
          i++;
        } else if (nextLine.startsWith("📝") || /^obs:/i.test(nextLine)) {
          itemObj.obs = nextLine.replace(/^(?:📝\s*)?obs:\s*/i, "").trim();
          i++;
        } else {
          break;
        }
      }

      items.push(itemObj);
    }
  }

  if (items.length === 0) {
    const detectedObs: string[] = [];
    const obsPatterns = [
      /\b(sem\s+[a-zA-ZÀ-ÿ]+(?:\s+e\s+sem\s+[a-zA-ZÀ-ÿ]+)?)/gi,
      /\b(tirar\s+(?:a\s+|o\s+)?[a-zA-ZÀ-ÿ]+)/gi,
      /\b(bem\s+assad[ao]|massa\s+fina|massa\s+grossa|pouco\s+queijo|capricha\s+n[oa]\s+[a-zA-ZÀ-ÿ]+)/gi,
    ];
    for (const pat of obsPatterns) {
      let m: RegExpExecArray | null;
      while ((m = pat.exec(cleanBody)) !== null) {
        const val = m[1].trim();
        if (!detectedObs.includes(val)) detectedObs.push(val);
      }
    }

    const detectedBordas: { name: string; price: number }[] = [];
    if (/borda\s+(?:recheada\s+)?(?:de\s+)?catupiry/i.test(norm)) {
      detectedBordas.push({ name: "Borda Catupiry", price: 12 });
    } else if (/borda\s+(?:recheada\s+)?(?:de\s+)?cheddar/i.test(norm)) {
      detectedBordas.push({ name: "Borda Cheddar", price: 12 });
    } else if (/borda\s+(?:recheada\s+)?(?:de\s+)?chocolate/i.test(norm)) {
      detectedBordas.push({ name: "Borda Chocolate", price: 14 });
    }

    const pizzaEntries = catalog.filter((c) => c.category === "salgadas" || c.category === "doces");
    const usedSpans: [number, number][] = [];

    const overlapsSpan = (start: number, end: number) =>
      usedSpans.some(([s, e]) => Math.max(start, s) < Math.min(end, e));

    const halfRegex =
      /(?:meia|metade|1\/2)\s+(?:de\s+)?([a-z0-9\s]{3,28}?)\s*(?:e\s+|,|\/|\s+)(?:meia|metade|1\/2)\s+(?:de\s+)?([a-z0-9\s]{3,28}?)(?=\s+(?:com|sem|borda|e\s+uma|e\s+1|rua|av|no\s+bairro|pix|cartao|dinheiro)|[,.!\n]|$)/gi;

    const findBestPizzaMatch = (fragment: string): CatalogEntry | null => {
      const fNorm = normalizeStr(fragment);
      for (const entry of pizzaEntries) {
        for (const kw of entry.keywords) {
          if (fNorm === kw || fNorm.includes(kw) || kw.includes(fNorm)) {
            return entry;
          }
        }
      }
      return null;
    };

    let halfMatch: RegExpExecArray | null;
    while ((halfMatch = halfRegex.exec(norm)) !== null) {
      const flavor1 = findBestPizzaMatch(halfMatch[1]);
      const flavor2 = findBestPizzaMatch(halfMatch[2]);
      if (flavor1 && flavor2) {
        const start = halfMatch.index;
        const end = start + halfMatch[0].length;
        usedSpans.push([start, end]);

        const contextWindow = norm.substring(
          Math.max(0, start - 30),
          Math.min(norm.length, end + 25),
        );
        const isBroto = contextWindow.includes("broto") || contextWindow.includes("pequena");
        const size: "broto" | "grande" = isBroto ? "broto" : "grande";

        const p1 = isBroto ? (flavor1.brotoPrice ?? 38) : (flavor1.grandePrice ?? 65);
        const p2 = isBroto ? (flavor2.brotoPrice ?? 38) : (flavor2.grandePrice ?? 65);
        const basePrice = Math.max(p1, p2);
        const bordaExtra = detectedBordas.reduce((s, b) => s + b.price, 0);

        items.push({
          id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: `Meia ${flavor1.name} / Meia ${flavor2.name}`,
          category: "meia-a-meia",
          size,
          qty: 1,
          price: basePrice + bordaExtra,
          adicionais: detectedBordas.length > 0 ? [...detectedBordas] : undefined,
          obs: detectedObs.length > 0 ? detectedObs.join(", ") : undefined,
        });
      }
    }

    for (const entry of catalog) {
      for (const kw of entry.keywords) {
        const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const kwRegex = new RegExp(`\\b${escapedKw}\\b`, "gi");
        let m: RegExpExecArray | null;

        while ((m = kwRegex.exec(norm)) !== null) {
          const start = m.index;
          const end = start + kw.length;
          if (overlapsSpan(start, end)) continue;

          const beforeText = norm.substring(Math.max(0, start - 20), start);
          if (/borda\s+(?:de\s+)?$/.test(beforeText)) continue;

          usedSpans.push([start, end]);

          let qty = 1;
          const qtyPre = norm.substring(Math.max(0, start - 28), start);
          const qtyMatch = qtyPre.match(
            /(?:(\b[1-9]\b)\s*x?|\b(uma|duas|tres|quatro)\b)\s*(?:pizzas?\s+)?(?:grandes?\s+|brotos?\s+)?(?:de\s+)?$/,
          );
          if (qtyMatch) {
            if (qtyMatch[1]) qty = parseInt(qtyMatch[1], 10);
            else if (qtyMatch[2] === "duas") qty = 2;
            else if (qtyMatch[2] === "tres") qty = 3;
            else if (qtyMatch[2] === "quatro") qty = 4;
          }

          const contextWindow = norm.substring(
            Math.max(0, start - 25),
            Math.min(norm.length, end + 25),
          );
          let size: "grande" | "broto" | "unica" = "grande";
          let itemPrice = entry.grandePrice ?? entry.price ?? 60;

          if (
            entry.category === "bebidas" ||
            entry.category === "combos" ||
            entry.category === "promocoes"
          ) {
            size = "unica";
            itemPrice = entry.price ?? 15;
          } else if (contextWindow.includes("broto") || contextWindow.includes("pequena")) {
            size = "broto";
            itemPrice = entry.brotoPrice ?? 38;
          }

          const isFirstPizza =
            items.length === 0 && (entry.category === "salgadas" || entry.category === "doces");
          const bordaExtra = isFirstPizza ? detectedBordas.reduce((s, b) => s + b.price, 0) : 0;

          items.push({
            id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            name: entry.name,
            category: entry.category,
            size,
            qty,
            price: itemPrice + bordaExtra,
            adicionais: isFirstPizza && detectedBordas.length > 0 ? [...detectedBordas] : undefined,
            obs: isFirstPizza && detectedObs.length > 0 ? detectedObs.join(", ") : undefined,
          });
          break;
        }
      }
    }
  }

  if (items.length === 0) {
    items.push({
      id: `item_${Date.now()}`,
      name: "Calabresa",
      category: "salgadas",
      size: "grande",
      qty: 1,
      price: 60.0,
      obs: "Revisar sabores na mensagem original",
    });
  }

  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const discountedSub = Math.max(0, subtotal - (discount || 0));
  const finalTotal = deliveryType === "delivery" ? discountedSub + deliveryFee : discountedSub;

  return {
    customerName,
    customerPhone,
    deliveryType,
    address,
    neighborhood,
    deliveryFee,
    subtotal,
    discount,
    couponCode,
    total: finalTotal,
    paymentMethod,
    changeFor,
    items,
    notes: "Importado via Leitor Inteligente do WhatsApp",
    rawMessage: rawText,
  };
}

// ============================================================================
// Robô do WhatsApp: preços do cardápio do banco, nunca os escritos na mensagem
// ============================================================================

export interface WhatsAppPriceCatalog {
  products: {
    id?: string;
    name: string;
    broto?: number | null;
    grande?: number | null;
    price?: number | null;
  }[];
  pausedProductIds?: string[];
  /** promoção do dia (store_ops_public.day_promos) e o dia da semana em São Paulo (0 = domingo) */
  dayPromos?: Record<string, { days?: number[]; discountPercent?: number } | undefined>;
  dow?: number;
  crusts: { name: string; broto?: number | null; grande?: number | null }[];
  addons: { name: string; price?: number | null; available?: boolean | null }[];
  neighborhoods: { name: string; fee: number; active?: boolean | null }[];
}

const positive = (v?: number | null) => (typeof v === "number" && v > 0 ? v : null);

/**
 * Recalcula itens, taxa e total pelo cardápio. O que não dá para conferir (sabor, borda ou
 * bairro fora do cadastro) mantém o valor da mensagem e entra na lista `unverified`.
 * Cupom/desconto da mensagem não é aplicado: o atendente confere e aplica.
 */
export function repriceWhatsAppOrder(
  order: {
    items: OrderItem[];
    deliveryType: "delivery" | "pickup";
    neighborhood?: string;
    address?: string;
  },
  catalog: WhatsAppPriceCatalog,
): {
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  unverified: string[];
} {
  const unverified: string[] = [];
  const paused = new Set(catalog.pausedProductIds ?? []);
  const findProduct = (name: string) =>
    catalog.products.find((p) => normalizeStr(p.name) === normalizeStr(name));
  // Produto sem broto/grande (bebida, combo) tem preço único, qualquer que seja o tamanho lido
  const sizePrice = (p: WhatsAppPriceCatalog["products"][number] | undefined, size?: string) => {
    if (!p || (p.id && paused.has(String(p.id)))) return null;
    const base =
      p.broto == null && p.grande == null
        ? positive(p.price)
        : positive(size === "broto" ? p.broto : size === "unica" ? p.price : p.grande);
    // mesma regra do banco (product_floor_price): desconto do dia arredondado em centavos
    const promo = p.id ? catalog.dayPromos?.[String(p.id)] : undefined;
    const pct = Number(promo?.discountPercent) || 0;
    if (base === null || !promo?.days?.includes(catalog.dow ?? -1) || pct <= 0 || pct >= 100) {
      return base;
    }
    return Math.round(base * (1 - pct / 100) * 100) / 100;
  };
  const sizeWords = new Set(["broto", "grande", "unica", "única", "pequena"]);

  const items = order.items.map((item) => {
    const size = item.size || "grande";
    const baseName = item.name.replace(/\([^)]*\)/g, "").trim();
    const half = baseName.match(/^(?:meio a meio:|meia)\s*(.+?)\s*\/\s*(?:meia\s+)?(.+)$/i);
    let base: number | null;
    if (half) {
      const p1 = sizePrice(findProduct(half[1]), size);
      const p2 = sizePrice(findProduct(half[2]), size);
      base = p1 !== null && p2 !== null ? Math.max(p1, p2) : null;
    } else {
      base = sizePrice(findProduct(baseName), size);
    }

    const nameNorm = normalizeStr(item.name);
    const product = half ? undefined : findProduct(baseName);
    const isPizza =
      size !== "unica" &&
      (!!half || !!(product && (product.broto != null || product.grande != null)));
    const crustsInName = isPizza
      ? catalog.crusts.filter((c) => c.name.trim() && nameNorm.includes(normalizeStr(c.name)))
      : [];
    let extra = crustsInName.reduce(
      (sum, c) => sum + (positive(size === "broto" ? c.broto : c.grande) ?? 0),
      0,
    );
    let extrasOk = true;
    // Texto entre parênteses que não é borda nem tamanho: adicional cobrado ou marcado para conferir
    for (const [, inside] of item.name.matchAll(/\(([^)]*)\)/g)) {
      const word = normalizeStr(inside);
      if (!word || sizeWords.has(word) || crustsInName.some((c) => normalizeStr(c.name) === word)) {
        continue;
      }
      const addon = catalog.addons.find(
        (x) => x.available !== false && normalizeStr(x.name) === word,
      );
      if (addon && positive(addon.price) !== null) extra += positive(addon.price) ?? 0;
      else extrasOk = false;
    }
    const adicionais = item.adicionais?.map((a) => {
      const addon = catalog.addons.find(
        (x) => x.available !== false && normalizeStr(x.name) === normalizeStr(a.name),
      );
      const crustWord = normalizeStr(a.name).replace(/^borda\s+(de\s+)?/, "");
      // "Borda de " vazio casava a primeira borda do cardápio
      const crust =
        isPizza && /^borda/i.test(a.name.trim()) && crustWord.length >= 3
          ? catalog.crusts.find(
              (c) => normalizeStr(c.name).replace(/^borda\s+(de\s+)?/, "") === crustWord,
            )
          : undefined;
      const price = addon
        ? (positive(addon.price) ?? 0)
        : crust
          ? positive(size === "broto" ? crust.broto : crust.grande)
          : null;
      if (price === null) extrasOk = false;
      extra += price ?? 0;
      return { name: a.name, price: price ?? a.price };
    });

    if (base === null) {
      unverified.push(item.name);
      return item;
    }
    if (!extrasOk) unverified.push(item.name);
    return { ...item, price: Math.round((base + extra) * 100) / 100, adicionais };
  });

  let deliveryFee = 0;
  // "balcão" numa observação virava retirada e zerava a taxa de quem mandou endereço
  if (order.deliveryType === "pickup" && (order.address || order.neighborhood)) {
    unverified.push("entrega ou retirada (mensagem tem endereço, mas o robô entendeu retirada)");
  }
  if (order.deliveryType === "delivery") {
    const nb = catalog.neighborhoods.find(
      (n) => n.active !== false && normalizeStr(n.name) === normalizeStr(order.neighborhood || ""),
    );
    if (nb) deliveryFee = nb.fee;
    else unverified.push(`taxa de entrega (bairro "${order.neighborhood || "não informado"}")`);
  }

  const subtotal = Math.round(items.reduce((s, i) => s + i.qty * i.price, 0) * 100) / 100;
  return {
    items,
    subtotal,
    deliveryFee,
    total: Math.round((subtotal + deliveryFee) * 100) / 100,
    unverified,
  };
}
