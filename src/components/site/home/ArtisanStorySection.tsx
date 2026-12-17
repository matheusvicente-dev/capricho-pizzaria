import { Flame, MapPin, MessageCircle, Sparkles, Clock } from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/lib/core/brand";
import type { StoreSettings } from "@/data/queries";
import { Reveal } from "@/components/site/Reveal";

interface ArtisanStorySectionProps {
  settings?: StoreSettings | null;
  photos: [string, string];
}

export function ArtisanStorySection({ settings, photos }: ArtisanStorySectionProps) {
  return (
    <section id="nossa-casa" className="relative scroll-mt-24 py-10">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <div className="capricho-card-elevated grid items-center gap-8 rounded-3xl border border-accent/25 bg-card p-6 sm:p-8 lg:grid-cols-12 lg:p-10 backdrop-blur-md">
            {/* Composicao fotografica real da casa e das pizzas */}
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
              <div className="group overflow-hidden rounded-2xl border border-accent/20 bg-black/30 aspect-[4/3]">
                <img
                  src={photos[0]}
                  alt="Nossa casa — Capricho Pizzaria"
                  width={720}
                  height={540}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="group overflow-hidden rounded-2xl border border-accent/20 bg-black/30 aspect-[16/9]">
                <img
                  src={photos[1]}
                  alt="Pizza artesanal da Capricho Pizzaria"
                  width={720}
                  height={405}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
            </div>

            {/* Narrativa artesanal e dados reais da casa */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
                <Sparkles size={13} aria-hidden="true" /> Nossa Casa
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl text-[#fff8de]">
                Tradição de forno a lenha em Caraguatatuba
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#ebdcd0]">
                Cada disco é aberto à mão com massa de fermentação cuidada, molho de tomate
                selecionado e cobertura generosa do centro até a borda — assado no ponto certo para
                chegar crocante e quentinho à sua mesa.
              </p>

              <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent border border-accent/30">
                    <Flame size={15} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">Forno a Lenha & Massa Leve</p>
                    <p className="text-xs text-[#ebdcd0]/85">
                      Borda dourada, sabor marcante e opção Meia a Meia em todos os sabores.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent border border-accent/30">
                    <Clock size={15} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">Horário de Atendimento</p>
                    <p className="text-xs text-[#ebdcd0]/85">
                      {settings?.opening_hours || "Terça a Domingo a partir das 18h."}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent border border-accent/30">
                    <MapPin size={15} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Retirada no Balcão ou Delivery
                    </p>
                    <p className="text-xs text-[#ebdcd0]/85">
                      {BRAND.address} — {BRAND.city}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={getWhatsAppUrl(settings?.whatsapp_number)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-accent-foreground shadow-md transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]"
                >
                  <MessageCircle size={16} aria-hidden="true" /> Pedir pelo WhatsApp
                </a>
                <a
                  href="#cardapio-completo"
                  className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-black/25 px-5 py-3 text-sm font-semibold text-[#fff8de] transition-[border-color,background-color,transform] duration-200 hover:border-accent hover:bg-black/45 active:scale-[0.97]"
                >
                  Explorar Sabores
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
