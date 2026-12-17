import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { supabase } from "@/lib/core/supabase";
import { salgadas, doces } from "@/data/pizzas";

interface SitemapEntry {
  path: string;
  changefreq: "weekly" | "monthly";
  priority: string;
}

const FALLBACK_BASE_URL = "https://caprichopizzaria.com.br";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

function resolveBaseUrl(request: Request): string {
  const envUrl = typeof process !== "undefined" ? process.env?.VITE_SITE_URL?.trim() : undefined;
  if (envUrl) {
    return stripTrailingSlash(envUrl);
  }

  try {
    const origin = new URL(request.url).origin;
    if (origin && origin !== "null") {
      return stripTrailingSlash(origin);
    }
  } catch {
    // Ignore invalid request URL and use canonical fallback
  }

  return FALLBACK_BASE_URL;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function fetchActiveProductSlugs(): Promise<string[]> {
  try {
    const [{ data: products, error: productsError }, { data: opsPublic }] = await Promise.all([
      supabase.from("products").select("id, slug").order("name"),
      supabase.from("store_ops_public").select("paused_product_ids").eq("id", 1).maybeSingle(),
    ]);

    if (!productsError && Array.isArray(products) && products.length > 0) {
      const pausedIds = new Set(
        Array.isArray(opsPublic?.paused_product_ids)
          ? opsPublic.paused_product_ids.map((id: unknown) => String(id))
          : [],
      );
      const activeSlugs = products
        .filter((p) => p.slug && !pausedIds.has(String(p.id)))
        .map((p) => String(p.slug).trim())
        .filter(Boolean);

      if (activeSlugs.length > 0) {
        return Array.from(new Set(activeSlugs));
      }
    }
  } catch {
    // Fall back to static pizza catalog when Supabase is unavailable
  }

  return Array.from(new Set([...salgadas, ...doces].map((p) => p.slug).filter(Boolean)));
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const baseUrl = resolveBaseUrl(request);
        const productSlugs = await fetchActiveProductSlugs();

        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/carrinho", changefreq: "monthly", priority: "0.5" },
          { path: "/pizza/meia-a-meia", changefreq: "weekly", priority: "0.8" },
          { path: "/privacidade", changefreq: "monthly", priority: "0.2" },
          { path: "/termos", changefreq: "monthly", priority: "0.2" },
          ...productSlugs.map((slug) => ({
            path: `/pizza/${encodeURIComponent(slug)}`,
            changefreq: "weekly" as const,
            priority: "0.8",
          })),
        ];

        const urls = entries.map(
          (e) =>
            `  <url>\n    <loc>${escapeXml(`${baseUrl}${e.path}`)}</loc>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
        );
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
