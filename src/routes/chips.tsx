import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/chips")({
  head: () => ({
    meta: [
      { title: "Chips — SISTEL" },
      { name: "description", content: "Inventário de chips SIM, ICCID, linhas e operadoras." },
      { property: "og:title", content: "Chips — SISTEL" },
      { property: "og:description", content: "Inventário de chips SIM, ICCID, linhas e operadoras." },
    ],
  }),
  component: Chips,
});

const rows = [
  { iccid: "8955 1010 2300 4567 8901", linha: "(38) 99101-0001", operadora: "Vivo", plano: "Corporativo 20GB", status: "Ativo" },
  { iccid: "8955 0310 4500 1234 5678", linha: "(38) 99102-0002", operadora: "Claro", plano: "Corporativo 10GB", status: "Ativo" },
  { iccid: "8955 1010 2300 9999 1122", linha: "(38) 99103-0003", operadora: "Vivo", plano: "Corporativo 20GB", status: "Estoque" },
  { iccid: "8955 0310 4500 7777 3344", linha: "(38) 99104-0004", operadora: "Claro", plano: "Corporativo 10GB", status: "Bloqueado" },
];

const tone = { Ativo: "success", Estoque: "info", Bloqueado: "danger" } as const;

function Chips() {
  return (
    <InventoryPage
      title="Chips"
      subtitle="Chips SIM, linhas e operadoras do inventário"
      newLabel="Novo Chip"
      modalTitle="Cadastro de Chip"
      searchPlaceholder="Buscar por ICCID, linha ou operadora..."
      rows={rows}
      rowKey={(r) => r.iccid}
      searchText={(r) => `${r.iccid} ${r.linha} ${r.operadora} ${r.plano}`}
      columns={[
        { header: "Linha", className: "font-mono font-semibold text-navy", render: (r) => r.linha },
        { header: "ICCID", className: "font-mono text-xs", render: (r) => r.iccid },
        { header: "Operadora", render: (r) => r.operadora },
        { header: "Plano", className: "text-muted-foreground", render: (r) => r.plano },
        { header: "Status", render: (r) => <Pill tone={tone[r.status as keyof typeof tone]}>{r.status}</Pill> },
      ]}
      fields={[
        { name: "numero", label: "Número da Linha", required: true, mono: true, type: "tel", placeholder: "(00) 90000-0000" },
        { name: "iccid", label: "ICCID", required: true, mono: true, placeholder: "19-20 dígitos" },
        { name: "planoDados", label: "Plano de Dados", required: true, placeholder: "Ex: Corporativo 20GB" },
        { name: "status", label: "Status", required: true, options: ["Disponível", "Em Uso", "Bloqueado", "Cancelado"] },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
    />
  );
}
