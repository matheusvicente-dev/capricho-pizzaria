# 🍕 Pizzaria Capricho — Sistema de Pedidos, Cardápio Digital e Painel de Cozinha

Plataforma completa de cardápio digital, autoatendimento com montagem de pizzas (incluindo meia-a-meia), rastreio de pedidos ao vivo e painel administrativo com monitor de cozinha e impressão térmica.

---

## 📂 Estrutura de Pastas e Arquivos Organizada

```text
capricho-pizzaria/
├── public/                       # Arquivos estáticos públicos (favicon, robots.txt, _headers)
├── supabase/migrations/
│   └── 20261108_orders_and_features.sql  # Script SQL da tabela de pedidos e Realtime
├── src/
│   ├── assets/                   # Imagens da marca e fotos ilustrativas
│   ├── components/
│   │   ├── admin/                # Componentes exclusivos do Painel Administrativo
│   │   │   ├── AdminSidebar.tsx          # Menu lateral do Admin com contador ao vivo
│   │   │   └── ThermalReceiptModal.tsx   # Modal e layout de Impressão Térmica (58mm/80mm)
│   │   ├── site/                 # Componentes da vitrine pública (Cardápio)
│   │   │   ├── BrandLogo.tsx             # Logotipo da Pizzaria Capricho
│   │   │   ├── Footer.tsx                # Rodapé com horários e endereço
│   │   │   ├── Navbar.tsx                # Topo com carrinho e selo Aberta/Fechada
│   │   │   ├── PromoPopup.tsx            # Pop-up de cupom com ativação em 1 clique
│   │   │   ├── Reveal.tsx                # Animações suaves de entrada na rolagem
│   │   │   └── WhatsAppFloat.tsx         # Botão flutuante de atendimento rápido
│   │   └── ui/                   # Componentes base de interface (Toaster/Sonner)
│   ├── data/
│   │   ├── pizzas.ts             # Catálogo base de sabores e bebidas
│   │   └── queries.ts            # Consultas React Query integradas ao Supabase
│   ├── lib/
│   │   ├── brand.ts              # Dados institucionais e gerador de links do WhatsApp
│   │   ├── cart.tsx              # Contexto global do Carrinho de Compras
│   │   ├── orders.ts             # Motor de Pedidos + Sincronização Supabase Realtime + Som
│   │   ├── store-hours.ts        # Horário automático de funcionamento + Validador de Cupons
│   │   ├── supabase.ts           # Cliente de conexão com o banco Supabase
│   │   └── utils.ts              # Utilitários de estilização (Tailwind merge)
│   ├── routes/                   # Rotas da aplicação (TanStack File-Based Routing)
│   │   ├── _public.index.tsx             # Página Inicial (Cardápio Digital Completo)
│   │   ├── _public.pizza.$slug.tsx       # Página de detalhes da pizza, bordas e adicionais
│   │   ├── _public.pizza.meia-a-meia.tsx # Montador interativo de Pizza Meia-a-Meia
│   │   ├── _public.carrinho.tsx          # Carrinho, cálculo de frete por CEP/Bairro e Cupom
│   │   ├── _public.pedido.$id.tsx        # Rastreio de Pedido ao Vivo para o Cliente
│   │   └── admin/                        # Painel Administrativo Protegido
│   │       ├── login.tsx                 # Autenticação segura do Administrador
│   │       ├── pedidos.tsx               # Monitor de Pedidos (Kanban, PDV e Impressão)
│   │       ├── estatisticas.tsx          # Relatórios financeiros, gráficos e filtros por data
│   │       ├── index.tsx                 # Gestão de Produtos, Categorias, Bairros e Banners
│   │       └── configuracoes.tsx         # Status da loja, WhatsApp e Horário Automático
│   └── styles.css                # Tema visual e regras de impressão térmica (@media print)
└── .env.example                  # Exemplo de variáveis de ambiente do Supabase
```

---

## 🚀 Principais Funcionalidades

1. **Cardápio Digital & Montador Meia-a-Meia**: Seleção de tamanhos (Broto/Grande), bordas recheadas, adicionais e observações.
2. **Checkout Inteligente**: Busca automática de endereço por CEP (ViaCEP), taxa de entrega dinâmica por bairro, validador de cupom de desconto e envio formatado para o WhatsApp.
3. **Monitor de Cozinha em Tempo Real (`/admin/pedidos`)**: Sincronizado com **Supabase Realtime**, alerta sonoro para novos pedidos, quadro Kanban de produção e PDV manual.
4. **Rastreio de Pedido ao Vivo (`/pedido/$id`)**: Linha do tempo em tempo real para o cliente acompanhar quando a pizza entra no forno e quando sai para entrega.
5. **Impressão Térmica (58mm e 80mm)**: Comanda otimizada em alto contraste preto e branco para impressoras térmicas de balcão.
6. **Horário de Funcionamento Automático**: Abertura e fechamento programados por horário e dias de folga da semana.

---

## 🛠️ Como Executar Localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Configure o arquivo `.env` com suas chaves do Supabase (`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`).
3. Execute o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Gere a versão de produção:
   ```bash
   npm run build
   ```

