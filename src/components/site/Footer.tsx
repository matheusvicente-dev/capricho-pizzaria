import { Link } from "@tanstack/react-router";
import { Instagram, Facebook, MapPin, Phone, Clock } from "lucide-react";
import { BRAND } from "@/lib/core/brand";
import { useStoreSettings } from "@/data/queries";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const { data: settings } = useStoreSettings();

  return (
    <footer className="relative mt-8 border-t border-accent/20 bg-black/25 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-3">
        <div>
          <Link
            to="/"
            className="inline-flex items-center hover:opacity-90 transition-opacity"
            aria-label="Capricho Pizzaria"
          >
            <BrandLogo className="h-12 w-auto" />
          </Link>
          <p className="mt-3 text-sm font-semibold text-foreground" translate="no">
            {BRAND.name}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground max-w-xs">
            Massa artesanal assada no forno a lenha e ingredientes selecionados em Caraguatatuba/SP.
          </p>
        </div>

        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-accent flex items-center gap-2">
            <Clock size={14} aria-hidden="true" /> Horário & Navegação
          </h4>
          <p className="text-sm text-foreground/85 leading-relaxed">
            {settings?.opening_hours || "Carregando…"}
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
            <li>
              <Link to="/" hash="cardapio-completo" className="hover:text-accent transition-colors">
                Cardápio
              </Link>
            </li>
            <li>
              <Link to="/" hash="nossa-casa" className="hover:text-accent transition-colors">
                A Casa
              </Link>
            </li>
            <li>
              <Link to="/" hash="avaliacoes" className="hover:text-accent transition-colors">
                Avaliações
              </Link>
            </li>
            <li>
              <Link to="/carrinho" className="hover:text-accent transition-colors">
                Carrinho
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Contato & Redes
          </h4>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <span>
                {BRAND.address} — {BRAND.city}
              </span>
            </li>
            <li className="flex items-center gap-2 tabular-nums">
              <Phone size={16} className="shrink-0 text-accent" aria-hidden="true" />
              <span>{BRAND.phone}</span>
            </li>
          </ul>
          <div className="mt-4 flex gap-3">
            <a
              href={BRAND.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-border/80 bg-black/20 p-2.5 text-foreground/80 transition-[border-color,color,transform] duration-200 hover:border-accent hover:text-accent active:scale-95"
              aria-label="Instagram da Capricho Pizzaria"
            >
              <Instagram size={16} aria-hidden="true" />
            </a>
            <a
              href={BRAND.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-border/80 bg-black/20 p-2.5 text-foreground/80 transition-[border-color,color,transform] duration-200 hover:border-accent hover:text-accent active:scale-95"
              aria-label="Facebook da Capricho Pizzaria"
            >
              <Facebook size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-accent/15">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-muted-foreground md:flex-row">
          <p>
            © {new Date().getFullYear()} <span translate="no">{BRAND.name}</span>. Todos os direitos
            reservados.
          </p>
          <p className="flex gap-4">
            <Link to="/privacidade" className="hover:text-accent transition-colors">
              Privacidade
            </Link>
            <Link to="/termos" className="hover:text-accent transition-colors">
              Termos de Uso
            </Link>
          </p>
          <p>
            Feito com{" "}
            <span className="text-accent" aria-hidden="true">
              ♥
            </span>{" "}
            em Caraguatatuba/SP
          </p>
        </div>
      </div>
    </footer>
  );
}
