import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getLogs } from "@/server/queries";

export const Route = createFileRoute("/logs")({
  head: () => ({
    meta: [
      { title: "Logs — SISTEL" },
      { name: "description", content: "Trilha de auditoria das ações realizadas no sistema." },
      { property: "og:title", content: "Logs — SISTEL" },
      { property: "og:description", content: "Trilha de auditoria das ações realizadas no sistema." },
    ],
  }),
  loader: () => getLogs(),
  component: Logs,
});

const tone = { Criação: "success", Edição: "info", Exclusão: "danger", Empréstimo: "warning", "Varredura SIP": "neutral" } as const;

function Logs() {
  const rows = Route.useLoaderData();
  return (
    <InventoryPage
      title="Logs"
      subtitle="Trilha de auditoria das ações no sistema"
      searchPlaceholder="Buscar por usuário, ação ou item..."
      rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => `${r.usuario} ${r.acao} ${r.alvo}`}
      columns={[
        { header: "Data/Hora", className: "font-mono text-xs", render: (r) => r.data },
        { header: "Usuário", render: (r) => <span className="font-medium">{r.usuario}</span> },
        { header: "Ação", render: (r) => <Pill tone={tone[r.acao as keyof typeof tone]}>{r.acao}</Pill> },
        { header: "Item", className: "text-muted-foreground", render: (r) => r.alvo },
      ]}
    />
  );
}
