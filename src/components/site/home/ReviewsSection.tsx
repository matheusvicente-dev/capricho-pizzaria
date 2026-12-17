import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";

const ALL_TESTIMONIALS = [
  {
    name: "Maria Aparecida",
    text: "A melhor pizza de Caraguatatuba, massa no ponto e recheio na medida certa.",
    stars: 5,
  },
  {
    name: "João Vitor",
    text: "Atendimento excelente e pizza deliciosa. Com certeza voltarei mais vezes!",
    stars: 5,
  },
  {
    name: "Carla Souza",
    text: "Pizza muito boa, assada no forno a lenha de verdade. O sabor é inconfundível.",
    stars: 5,
  },
  {
    name: "Roberto Alves",
    text: "Ambiente agradável e familiar. Pedimos a pizza da casa e estava maravilhosa.",
    stars: 5,
  },
  {
    name: "Fernanda Lima",
    text: "Entrega rápida e a pizza chegou quentinha. Super recomendo a todos.",
    stars: 5,
  },
  {
    name: "Lucas Mendes",
    text: "Ótimo custo-benefício. Pizzas bem recheadas e ingredientes de qualidade.",
    stars: 5,
  },
  {
    name: "Patrícia Ribeiro",
    text: "A borda recheada é sensacional. Melhor pizzaria da região sem dúvidas.",
    stars: 5,
  },
  {
    name: "Marcos Paulo",
    text: "Sou cliente há anos e a qualidade sempre se mantém. Parabéns à equipe!",
    stars: 5,
  },
];

export function ReviewsSection() {
  const [displayedTestimonials, setDisplayedTestimonials] = useState(() =>
    ALL_TESTIMONIALS.slice(0, 4),
  );

  useEffect(() => {
    const shuffled = [...ALL_TESTIMONIALS].sort(() => 0.5 - Math.random());
    setDisplayedTestimonials(shuffled.slice(0, 4));
  }, []);

  return (
    <section id="avaliacoes" className="relative scroll-mt-24 pb-10 pt-6">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal className="text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/35 bg-black/25 px-3.5 py-1 text-xs font-bold text-accent backdrop-blur-sm tabular-nums">
            <Star size={13} fill="currentColor" aria-hidden="true" />
            <span>5,0 ★ • Avaliações Reais</span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-accent">
            Quem prova, aprova
          </p>
          <h2 className="mt-3 font-display text-3xl md:text-4xl text-[#fff8de]">
            O que dizem nossos clientes
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {displayedTestimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 80}>
              <div className="capricho-card-elevated bg-card text-card-foreground backdrop-blur-md rounded-2xl border border-accent/20 p-6 h-full flex flex-col justify-between hover:border-accent/50 hover:-translate-y-0.5 transition-[border-color,transform] duration-200">
                <div>
                  <div className="flex gap-1 text-accent" aria-label={`${t.stars} de 5 estrelas`}>
                    {Array.from({ length: t.stars }).map((_, starIdx) => (
                      <Star key={starIdx} size={14} fill="currentColor" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="mt-4 text-sm italic leading-relaxed text-[#ebdcd0]">“{t.text}”</p>
                </div>
                <p className="mt-5 text-sm font-semibold text-accent">{t.name}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={180}>
          <p className="mt-8 text-center text-[11px] text-muted-foreground/60 tracking-wide font-normal">
            * As avaliações são retiradas das avaliações do Google e estão disponíveis publicamente.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
