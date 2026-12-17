import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/complementos")({
  beforeLoad: () => {
    throw redirect({
      to: "/admin",
      search: { tab: "complementos" },
      replace: true,
    });
  },
});
