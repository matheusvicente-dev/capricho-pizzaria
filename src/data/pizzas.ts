export type Pizza = {
  slug: string;
  name: string;
  desc: string;
  broto: number;
  grande: number;
};

export type Bebida = {
  slug: string;
  name: string;
  price: number;
};

export type Borda = {
  name: string;
  broto: number;
  grande: number;
};

export type Adicional = {
  name: string;
  price: number;
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const rawSalgadas: Omit<Pizza, "slug">[] = [
  { name: "À Moda", desc: "Frango desfiado, catupiry e batata palha.", broto: 44, grande: 75 },
  { name: "Abobrinha", desc: "Abobrinha, muçarela e parmesão.", broto: 38, grande: 63 },
  { name: "Alho", desc: "Alho, muçarela e tomate.", broto: 39, grande: 64 },
  { name: "Atum", desc: "Atum e cebola.", broto: 39, grande: 64 },
  { name: "Atum II", desc: "Atum, muçarela e cebola.", broto: 40, grande: 67 },
  { name: "Atum III", desc: "Atum, catupiry e cebola.", broto: 42, grande: 70 },
  { name: "Bacon", desc: "Bacon e muçarela.", broto: 40, grande: 65 },
  { name: "Bacon II", desc: "Bacon e catupiry.", broto: 42, grande: 69 },
  { name: "Baiana", desc: "Calabresa, pimenta, ovos, muçarela e cebola.", broto: 43, grande: 73 },
  {
    name: "Baiana II",
    desc: "Calabresa, pimenta, ovos, catupiry e cebola.",
    broto: 45,
    grande: 76,
  },
  { name: "Bauru", desc: "Presunto, muçarela e tomate.", broto: 41, grande: 67 },
  { name: "Brócolis", desc: "Brócolis, bacon e muçarela.", broto: 41, grande: 68 },
  { name: "Brócolis II", desc: "Brócolis, bacon e catupiry.", broto: 43, grande: 72 },
  { name: "Caipira", desc: "Frango, muçarela e milho.", broto: 42, grande: 71 },
  { name: "Caipira II", desc: "Frango, catupiry e milho.", broto: 44, grande: 75 },
  { name: "Calabresa", desc: "Calabresa e cebola.", broto: 36, grande: 60 },
  { name: "Camarão", desc: "Camarão refogado, muçarela e catupiry.", broto: 61, grande: 107 },
  { name: "Champignon", desc: "Champignon, cebola e muçarela.", broto: 41, grande: 68 },
  { name: "Champignon II", desc: "Champignon, cebola e catupiry.", broto: 43, grande: 72 },
  {
    name: "Costela",
    desc: "Costela, muçarela, barbecue, pimenta biquinho e cebola.",
    broto: 50,
    grande: 90,
  },
  { name: "Dois Queijos", desc: "Muçarela e Catupiry.", broto: 42, grande: 71 },
  { name: "Escarola", desc: "Escarola refogada, bacon e muçarela.", broto: 40, grande: 67 },
  { name: "Frango", desc: "Frango desfiado e catupiry.", broto: 44, grande: 74 },
  { name: "Lombo", desc: "Lombo canadense e catupiry.", broto: 42, grande: 71 },
  { name: "Marguerita", desc: "Muçarela, tomate, majericão e parmesão.", broto: 38, grande: 64 },
  { name: "Milho", desc: "Muçarela e milho.", broto: 41, grande: 65 },
  { name: "Milho II", desc: "Catupiry e milho.", broto: 42, grande: 70 },
  { name: "Muçarela", desc: "Muçarela e tomate.", broto: 36, grande: 60 },
  { name: "Napolitana", desc: "Muçarela, tomate e parmesão.", broto: 38, grande: 64 },
  { name: "Nordestina", desc: "Carne Seca desfiada e muçarela.", broto: 49, grande: 86 },
  { name: "Nordestina II", desc: "Carne Seca desfiada e catupiry.", broto: 53, grande: 90 },
  { name: "Palmito", desc: "Palmito e muçarela.", broto: 41, grande: 68 },
  { name: "Palmito II", desc: "Palmito e catupiry.", broto: 43, grande: 73 },
  { name: "Pepperoni", desc: "Pepperoni e muçarela.", broto: 48, grande: 82 },
  { name: "Pepperoni II", desc: "Pepperoni e catupiry.", broto: 50, grande: 86 },
  {
    name: "Portuguesa",
    desc: "Presunto, muçarela, ovo, calabresa, ervilha, palmito e cebola.",
    broto: 43,
    grande: 73,
  },
  {
    name: "Quatro Queijos",
    desc: "Muçarela, catupiry, gorgonzola e parmesão.",
    broto: 45,
    grande: 76,
  },
  { name: "Rúcula", desc: "Rúcula, muçarela, tomate seco e bacon.", broto: 42, grande: 70 },
  { name: "Romana", desc: "Muçarela, aliche e tomate.", broto: 39, grande: 65 },
  { name: "Siciliana", desc: "Muçarela, champignon e bacon.", broto: 39, grande: 65 },
  { name: "Temaki", desc: "Muçarela, atum, tarê e cream cheese.", broto: 50, grande: 90 },
  { name: "Thais", desc: "Presunto, ovos e catupiry.", broto: 44, grande: 74 },
  { name: "Três Queijos", desc: "Muçarela, catupiry e parmesão.", broto: 44, grande: 74 },
  { name: "Toscana", desc: "Calabresa, muçarela e cebola.", broto: 39, grande: 65 },
  { name: "Toscana II", desc: "Calabresa, catupiry e cebola.", broto: 41, grande: 68 },
  { name: "Vegetariana", desc: "Muçarela, brócolis, palmito e milho.", broto: 40, grande: 66 },
  { name: "Vegetariana II", desc: "Catupiry, brócolis, palmito e milho.", broto: 42, grande: 71 },
];

const rawDoces: Omit<Pizza, "slug">[] = [
  { name: "Banana", desc: "Banana, muçarela, leite condensado e canela.", broto: 38, grande: 63 },
  { name: "Chocolate", desc: "Ganache de chocolate caseira e granulado.", broto: 39, grande: 64 },
  {
    name: "Chocolate com Banana",
    desc: "Ganache de chocolate caseira com banana.",
    broto: 43,
    grande: 67,
  },
  {
    name: "Prestigio",
    desc: "Ganache de chocolate, côco ralado e leite condensado.",
    broto: 43,
    grande: 67,
  },
];

const rawBebidas: Omit<Bebida, "slug">[] = [
  { name: "Coca-Cola 2L", price: 16 },
  { name: "Coca-Cola Zero 2L", price: 16 },
  { name: "Guaraná 1,5L", price: 13 },
  { name: "Guaraná Zero 1,5L", price: 13 },
  { name: "Guaraná 2L", price: 15 },
  { name: "Fanta Laranja 2L", price: 15 },
  { name: "Fanta Uva 2L", price: 15 },
  { name: "Sprite 2L", price: 15 },
  { name: "Água Mineral 500ml", price: 6 },
  { name: "Cerveja Heineken Long Neck", price: 12 },
];

export const bordas: Borda[] = [
  { name: "Sem Borda", broto: 0, grande: 0 },
  { name: "Borda de Catupiry", broto: 15, grande: 22 },
  { name: "Borda de Muçarela", broto: 13, grande: 19 },
];

export const adicionais: Adicional[] = [
  { name: "Alho frito", price: 7 },
  { name: "Bacon", price: 10 },
  { name: "Catupiry", price: 22 },
  { name: "Cebola", price: 5 },
  { name: "Muçarela", price: 19 },
  { name: "Tomate", price: 7 },
];

export const salgadas: Pizza[] = rawSalgadas.map((p) => ({ ...p, slug: slugify(p.name) }));
export const doces: Pizza[] = rawDoces.map((p) => ({ ...p, slug: slugify(p.name) }));
export const bebidas: Bebida[] = rawBebidas.map((p) => ({ ...p, slug: slugify(p.name) }));

// Mantemos o array unificado para que as rotas antigas de busca de pizza funcionem sem quebrar
export const pizzas: Pizza[] = [...salgadas, ...doces];

export function getPizzaBySlug(slug: string): Pizza | undefined {
  return pizzas.find((p) => p.slug === slug);
}
