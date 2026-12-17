import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/categorias")({
  beforeLoad: () => {
    throw redirect({
      to: "/admin",
      search: { tab: "categorias" },
      replace: true,
    });
  },
});
