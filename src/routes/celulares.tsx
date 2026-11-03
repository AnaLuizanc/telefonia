import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getCelulares } from "@/server/queries";
import { criarCelular, editarCelular } from "@/server/mutations";

export const Route = createFileRoute("/celulares")({
  head: () => ({
    meta: [
      { title: "Celulares Móveis — SISTEL" },
      { name: "description", content: "Inventário de aparelhos celulares, IMEI e responsáveis." },
      { property: "og:title", content: "Celulares Móveis — SISTEL" },
      { property: "og:description", content: "Inventário de aparelhos celulares, IMEI e responsáveis." },
    ],
  }),
  loader: () => getCelulares(),
  component: Celulares,
});

const tone = { Disponível: "info", Emprestado: "success", "Em Manutenção": "warning", Inativo: "danger" } as const;

function Celulares() {
  const rows = Route.useLoaderData();
  return (
    <InventoryPage
      title="Celulares Móveis"
      subtitle="Aparelhos celulares institucionais e seus responsáveis"
      newLabel="Novo Celular"
      modalTitle="Cadastro de Celular"
      searchPlaceholder="Buscar por IMEI, modelo ou responsável..."
      rows={rows}
      rowKey={(r) => r.imei}
      searchText={(r) => `${r.imei} ${r.modelo} ${r.resp} ${r.setor}`}
      columns={[
        { header: "Modelo", render: (r) => <span className="font-medium">{r.modelo}</span> },
        { header: "IMEI", className: "font-mono text-xs", render: (r) => r.imei },
        { header: "Responsável", render: (r) => r.resp },
        { header: "Setor", className: "text-muted-foreground", render: (r) => r.setor },
        { header: "Estado", render: (r) => <Pill tone={tone[r.estado as keyof typeof tone]}>{r.estado}</Pill> },
      ]}
      fields={[
        { name: "imei", label: "IMEI", required: true, mono: true, mask: "imei", placeholder: "15 dígitos" },
        { name: "marca", label: "Marca", required: true, placeholder: "Ex: Samsung" },
        { name: "modelo", label: "Modelo", required: true, placeholder: "Ex: Galaxy A34" },
        { name: "dataAquisicao", label: "Data de Aquisição", required: true, type: "date" },
        { name: "statusConservacao", label: "Estado de Conservação", required: true, options: ["Novo", "Bom", "Regular", "Ruim"] },
        { name: "statusOperacional", label: "Status Operacional", required: true, options: ["Disponível", "Emprestado", "Em Manutenção"] },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
      mapRowToForm={(r) => {
        const parts = r.modelo.split(" ");
        return {
          marca: parts[0] || "",
          modelo: parts.slice(1).join(" ") || r.modelo,
          imei: r.imei,
          statusOperacional: r.estado,
          statusConservacao: "Bom",
        };
      }}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarCelular({ data: { ...data, imeiOriginal: orig.imei } as any });
        }
        return criarCelular({ data: data as any });
      }}
    />
  );
}
