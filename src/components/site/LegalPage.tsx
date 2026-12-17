import type { ReactNode } from "react";

export const LEGAL_UPDATED_AT = "26 de novembro de 2026";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 md:py-16">
      <h1 className="font-display text-3xl md:text-4xl text-white">{title}</h1>
      <p className="mt-2 text-xs text-muted-foreground">Atualizado em {LEGAL_UPDATED_AT}</p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#ebdcd0] [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:underline [&_a:hover]:text-accent">
        {children}
      </div>
    </main>
  );
}
