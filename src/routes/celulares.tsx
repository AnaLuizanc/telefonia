import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/celulares")({
  head: () => ({
    meta: [
      { title: "Celulares Móveis — SISTEL" },
      { name: "description", content: "Inventário de aparelhos celulares, IMEI e responsáveis." },
      { property: "og:title", content: "Celulares Móveis — SISTEL" },
      { property: "og:description", content: "Inventário de aparelhos celulares, IMEI e responsáveis." },
    ],
  }),
  component: Celulares,
});

const rows = [
  { imei: "356938035643809", modelo: "Samsung Galaxy A34", resp: "Carlos Henrique Lima", setor: "Gabinete do Prefeito", estado: "Em uso" },
  { imei: "490154203237518", modelo: "Motorola Moto G54", resp: "João Pedro Santos", setor: "Saúde · UBS Centro", estado: "Em uso" },
  { imei: "352099001761481", modelo: "Samsung Galaxy A14", resp: "—", setor: "Almoxarifado de TI", estado: "Em estoque" },
  { imei: "867530902123456", modelo: "Xiaomi Redmi 12", resp: "Fernanda Alves", setor: "Fazenda · Tributação", estado: "Em uso" },
  { imei: "359876543210987", modelo: "Motorola Moto E13", resp: "—", setor: "Almoxarifado de TI", estado: "Perdido/Roubado" },
];

const tone = { "Em uso": "success", "Em estoque": "info", "Perdido/Roubado": "danger" } as const;

function Celulares() {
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
        { name: "imei", label: "IMEI", required: true, mono: true, placeholder: "15 dígitos" },
        { name: "marca", label: "Marca", required: true, placeholder: "Ex: Samsung" },
        { name: "modelo", label: "Modelo", required: true, placeholder: "Ex: Galaxy A34" },
        { name: "dataAquisicao", label: "Data de Aquisição", required: true, type: "date" },
        { name: "statusConservacao", label: "Estado de Conservação", required: true, options: ["Novo", "Bom", "Regular", "Ruim"] },
        { name: "statusOperacional", label: "Status Operacional", required: true, options: ["Disponível", "Emprestado", "Em Manutenção"] },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
    />
  );
}
