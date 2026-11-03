import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getChips } from "@/server/queries";
import { criarChip, editarChip } from "@/server/mutations";

export const Route = createFileRoute("/chips")({
  head: () => ({
    meta: [
      { title: "Chips — SISTEL" },
      { name: "description", content: "Inventário de chips SIM, ICCID, linhas e operadoras." },
      { property: "og:title", content: "Chips — SISTEL" },
      { property: "og:description", content: "Inventário de chips SIM, ICCID, linhas e operadoras." },
    ],
  }),
  loader: () => getChips(),
  component: Chips,
});

const tone = { Ativo: "success", Disponível: "info", Bloqueado: "danger", Cancelado: "neutral" } as const;

function Chips() {
  const { rows, fornecedores } = Route.useLoaderData();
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
        { name: "fornecedorNome", label: "Fornecedor / Operadora", required: true, options: fornecedores },
        { name: "numero", label: "Número da Linha", required: true, mono: true, type: "tel", mask: "phone", placeholder: "(00) 90000-0000" },
        { name: "iccid", label: "ICCID", required: true, mono: true, mask: "iccid", placeholder: "19-20 dígitos" },
        { name: "planoDados", label: "Plano de Dados", required: true, placeholder: "Ex: Corporativo 20GB" },
        { name: "status", label: "Status", required: true, options: ["Disponível", "Em Uso", "Bloqueado", "Cancelado"] },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
      mapRowToForm={(r) => ({
        fornecedorNome: r.operadora,
        numero: r.linha,
        iccid: r.iccid,
        planoDados: r.plano === "—" ? "" : r.plano,
        status: r.status,
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarChip({ data: { ...data, iccidOriginal: orig.iccid } as any });
        }
        return criarChip({ data: data as any });
      }}
    />
  );
}
