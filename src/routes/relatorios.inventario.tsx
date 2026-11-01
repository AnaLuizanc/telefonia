import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Btn, Pill } from "@/components/sistel/ui";
import { getInventario } from "@/server/queries";

export const Route = createFileRoute("/relatorios/inventario")({
  head: () => ({
    meta: [
      { title: "Relatórios de Inventário — SISTEL" },
      { name: "description", content: "Posição consolidada do inventário de aparelhos, chips e ramais por setor." },
      { property: "og:title", content: "Relatórios de Inventário — SISTEL" },
      { property: "og:description", content: "Posição consolidada do inventário de aparelhos, chips e ramais por setor." },
    ],
  }),
  loader: () => getInventario(),
  component: RelatoriosInventario,
});

function RelatoriosInventario() {
  const rows = Route.useLoaderData();
  return (
    <InventoryPage
      title="Relatórios de Inventário"
      subtitle="Posição consolidada de ativos por setor"
      searchPlaceholder="Buscar por setor..."
      rows={rows}
      rowKey={(r) => r.setor}
      searchText={(r) => r.setor}
      columns={[
        { header: "Setor", render: (r) => <span className="font-medium">{r.setor}</span> },
        { header: "Aparelhos Fixos", render: (r) => r.fixos },
        { header: "Celulares", render: (r) => r.moveis },
        { header: "Chips", render: (r) => r.chips },
        { header: "Ramais", render: (r) => r.ramais },
        { header: "Total de Ativos", render: (r) => <Pill tone="info">{r.fixos + r.moveis + r.chips}</Pill> },
        { header: "Exportar", render: () => <Btn variant="outline" className="h-8 px-3"><Download className="h-4 w-4" /> CSV</Btn> },
      ]}
    />
  );
}
