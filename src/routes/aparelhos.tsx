import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/aparelhos")({
  head: () => ({
    meta: [
      { title: "Aparelhos Fixos — SISTEL" },
      { name: "description", content: "Inventário de telefones IP fixos, com IP, MAC e localização." },
      { property: "og:title", content: "Aparelhos Fixos — SISTEL" },
      { property: "og:description", content: "Inventário de telefones IP fixos, com IP, MAC e localização." },
    ],
  }),
  component: Aparelhos,
});

const rows = [
  { ip: "10.10.0.1", mac: "00:15:65:AA:10:01", modelo: "Yealink T31P", local: "Gabinete, Recepção", estado: "Em uso" },
  { ip: "10.10.2.102", mac: "00:0B:82:3C:21:02", modelo: "Grandstream GXP1610", local: "Fazenda, Tributação", estado: "Em uso" },
  { ip: "10.12.4.41", mac: "00:15:65:9C:44:41", modelo: "Yealink T31P", local: "UBS Centro, Triagem", estado: "Em uso" },
  { ip: "10.14.3.5", mac: "80:5E:C0:1A:22:05", modelo: "Intelbras TIP 125", local: "Compras, Sala 1", estado: "Em uso" },
  { ip: "10.14.3.8", mac: "80:5E:C0:1A:22:F1", modelo: "Intelbras TIP 125", local: "Compras, Sala 3", estado: "Disponível" },
  { ip: "10.12.4.60", mac: "00:0B:82:9C:11:A0", modelo: "Grandstream GXP1610", local: "UBS Centro, Recepção", estado: "Manutenção" },
];

const tone = { "Em uso": "success", Disponível: "info", Manutenção: "warning" } as const;

function Aparelhos() {
  return (
    <InventoryPage
      title="Aparelhos Fixos"
      subtitle="Telefones IP fixos cadastrados no inventário"
      newLabel="Novo Aparelho"
      modalTitle="Cadastro de Aparelho Fixo"
      searchPlaceholder="Buscar por IP, MAC, modelo ou local..."
      rows={rows}
      rowKey={(r) => r.mac}
      searchText={(r) => `${r.ip} ${r.mac} ${r.modelo} ${r.local}`}
      columns={[
        { header: "Modelo", render: (r) => <span className="font-medium">{r.modelo}</span> },
        { header: "IP", className: "font-mono text-xs", render: (r) => r.ip },
        { header: "MAC", className: "font-mono text-xs", render: (r) => r.mac },
        { header: "Localização", className: "text-muted-foreground", render: (r) => r.local },
        { header: "Estado", render: (r) => <Pill tone={tone[r.estado as keyof typeof tone]}>{r.estado}</Pill> },
      ]}
      fields={[
        { name: "marca", label: "Marca", required: true, placeholder: "Ex: Yealink" },
        { name: "modelo", label: "Modelo", required: true, placeholder: "Ex: T31P" },
        { name: "tecnologia", label: "Tecnologia", required: true, options: ["SIP / VoIP", "IP PoE", "Analógico com ATA"] },
        { name: "enderecoIp", label: "Endereço IP", required: true, mono: true, placeholder: "10.0.0.1" },
        { name: "localizacao", label: "Localização", required: true, full: true, placeholder: "Setor, sala" },
        { name: "statusConservacao", label: "Estado de Conservação", required: true, options: ["Novo", "Bom", "Regular", "Ruim"] },
        { name: "statusOperacional", label: "Status Operacional", required: true, options: ["Disponível", "Em Uso", "Em Manutenção", "Inativo"] },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
    />
  );
}
