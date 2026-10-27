import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/logs")({
  head: () => ({
    meta: [
      { title: "Logs — SISTEL" },
      { name: "description", content: "Trilha de auditoria das ações realizadas no sistema." },
      { property: "og:title", content: "Logs — SISTEL" },
      { property: "og:description", content: "Trilha de auditoria das ações realizadas no sistema." },
    ],
  }),
  component: Logs,
});

const rows = [
  { id: "1", data: "27/10/2026 10:42:18", usuario: "Paulo Ribeiro", acao: "Criação", alvo: "Ramal 4310" },
  { id: "2", data: "27/10/2026 10:15:03", usuario: "Ana Costa", acao: "Empréstimo", alvo: "Celular IMEI 356938035643809" },
  { id: "3", data: "27/10/2026 09:50:47", usuario: "Marina Souza", acao: "Edição", alvo: "Contrato 045/2022" },
  { id: "4", data: "26/10/2026 17:22:30", usuario: "Paulo Ribeiro", acao: "Exclusão", alvo: "Chip (38) 99104-0004" },
  { id: "5", data: "26/10/2026 08:03:11", usuario: "Sistema", acao: "Varredura SIP", alvo: "6 ramais inativos detectados" },
];

const tone = { Criação: "success", Edição: "info", Exclusão: "danger", Empréstimo: "warning", "Varredura SIP": "neutral" } as const;

function Logs() {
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
