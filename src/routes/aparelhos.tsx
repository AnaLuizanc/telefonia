import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getAparelhos } from "@/server/queries";
import { criarAparelho, editarAparelho } from "@/server/mutations";

export const Route = createFileRoute("/aparelhos")({
  head: () => ({
    meta: [
      { title: "Aparelhos Fixos — SISTEL" },
      { name: "description", content: "Inventário de telefones IP fixos, com IP, MAC e localização." },
      { property: "og:title", content: "Aparelhos Fixos — SISTEL" },
      { property: "og:description", content: "Inventário de telefones IP fixos, com IP, MAC e localização." },
    ],
  }),
  loader: () => getAparelhos(),
  component: Aparelhos,
});

const tone = { "Em Uso": "success", Disponível: "info", "Em Manutenção": "warning", Inativo: "danger" } as const;

function Aparelhos() {
  const { rows, fornecedores } = Route.useLoaderData();
  return (
    <InventoryPage
      title="Aparelhos Fixos"
      subtitle="Telefones IP fixos cadastrados no inventário"
      newLabel="Novo Aparelho"
      modalTitle="Cadastro de Aparelho Fixo"
      searchPlaceholder="Buscar por IP, MAC, modelo ou local..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.ip} ${r.modelo} ${r.local}`}
      columns={[
        { header: "Modelo", render: (r) => <span className="font-medium">{r.modelo}</span> },
        { header: "IP", className: "font-mono text-xs", render: (r) => r.ip },
        { header: "Localização", className: "text-muted-foreground", render: (r) => r.local },
        { header: "Estado", render: (r) => <Pill tone={tone[r.estado as keyof typeof tone]}>{r.estado}</Pill> },
      ]}
      fields={[
        { name: "fornecedorNome", label: "Fornecedor", required: true, full: true, options: fornecedores },
        { name: "marca", label: "Marca", required: true, placeholder: "Ex: Yealink" },
        { name: "modelo", label: "Modelo", required: true, placeholder: "Ex: T31P" },
        { name: "tecnologia", label: "Tecnologia", required: true, options: ["SIP / VoIP", "IP PoE", "Analógico com ATA"] },
        { name: "enderecoIp", label: "Endereço IP", required: true, mono: true, placeholder: "10.0.0.1" },
        { name: "localizacao", label: "Localização", required: true, full: true, placeholder: "Setor, sala" },
        { name: "statusConservacao", label: "Estado de Conservação", required: true, options: ["Novo", "Bom", "Regular", "Ruim"] },
        { name: "statusOperacional", label: "Status Operacional", required: true, options: ["Disponível", "Em Uso", "Em Manutenção", "Inativo"] },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
      mapRowToForm={(r) => {
        const parts = r.modelo.split(" ");
        return {
          marca: parts[0] || "",
          modelo: parts.slice(1).join(" ") || r.modelo,
          enderecoIp: r.ip === "—" ? "" : r.ip,
          localizacao: r.local === "—" ? "" : r.local,
          statusOperacional: r.estado,
          statusConservacao: "Bom",
          tecnologia: "SIP / VoIP",
        };
      }}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarAparelho({ data: { ...data, id: orig.id } as any });
        }
        return criarAparelho({ data: data as any });
      }}
    />
  );
}
