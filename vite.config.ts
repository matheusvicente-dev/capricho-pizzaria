import path from "node:path";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";

export default defineConfig(({ command }) => {
  const isTest = Boolean(process.env.VITEST);

  return {
    plugins: isTest
      ? []
      : [
          tailwindcss(),
          tanstackStart({
            server: { entry: "server" },
            importProtection: {
              behavior: "error",
              client: {
                files: ["**/server/**"],
                specifiers: ["server-only"],
              },
            },
          }),
          ...(command === "build" ? [nitro({ defaultPreset: "vercel" })] : []),
          viteReact(),
        ],
    resolve: {
      tsconfigPaths: true,
      alias: {
        "@": path.resolve(process.cwd(), "src"),
      },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
      ignoreOutdatedRequests: true,
    },
    server: {
      port: 5173,
      strictPort: true,
      headers: {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https: wss://*.supabase.co; frame-ancestors 'self'; form-action 'self'; base-uri 'self';",
      },
    },
  };
});
