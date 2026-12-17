import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/bairros")({
  beforeLoad: () => {
    throw redirect({
      to: "/admin",
      search: { tab: "bairros" },
      replace: true,
    });
  },
});
