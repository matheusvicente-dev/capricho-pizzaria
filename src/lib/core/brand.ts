export const BRAND = {
  name: "Capricho Pizzaria",
  // LGPD: identificação do controlador nas páginas legais. Preencher com os dados oficiais.
  legalName: "",
  cnpj: "",
  tagline: "A melhor pizzaria da região",
  phone: "(12) 3887-6563",
  whatsappNumber: "5512997739886",
  address: "R. das Gaivotas, 98",
  city: "Caraguatatuba, SP",
  cep: "11676-110",
  email: "contato@caprichopizzaria.com.br",
  instagram: "https://instagram.com/diskcapricho",
  facebook: "https://facebook.com/diskcaprichopizzaria",
  hours: [
    { day: "Segunda", time: "Fechado" },
    { day: "Terça a Quinta", time: "18h – 23h" },
    { day: "Sexta e Sábado", time: "18h – 00h" },
    { day: "Domingo", time: "18h – 23h" },
  ],
} as const;

export const WHATSAPP_MESSAGE = encodeURIComponent(
  "Olá! Gostaria de fazer um pedido na Capricho Pizzaria 🍕",
);

export const getWhatsAppUrl = (phone?: string, text?: string) => {
  const number = phone || BRAND.whatsappNumber;
  const message = text ? encodeURIComponent(text) : WHATSAPP_MESSAGE;
  return `https://api.whatsapp.com/send?phone=${number}&text=${message}`;
};
