import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getContratos } from "@/server/queries";
import { criarContrato, editarContrato } from "@/server/mutations";

export const Route = createFileRoute("/contratos")({
  head: () => ({
    meta: [
      { title: "Contratos — SISTEL" },
      { name: "description", content: "Gestão de contratos com operadoras e fornecedores, com vigência e valores." },
      { property: "og:title", content: "Contratos — SISTEL" },
      { property: "og:description", content: "Gestão de contratos com operadoras e fornecedores, com vigência e valores." },
    ],
  }),
  loader: () => getContratos(),
  component: Contratos,
});

const tone = { Vigente: "success", "A vencer": "warning", Encerrado: "neutral" } as const;

function Contratos() {
  const { rows, fornecedores } = Route.useLoaderData();
  return (
    <InventoryPage
      title="Contratos"
      subtitle="Contratos com operadoras e fornecedores, vigência e valores"
      newLabel="Novo Contrato"
      modalTitle="Cadastro de Contrato"
      searchPlaceholder="Buscar por número, fornecedor ou objeto..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.numero} ${r.fornecedor} ${r.objeto}`}
      columns={[
        { header: "Nº", className: "font-mono font-semibold text-navy", render: (r) => r.numero },
        { header: "Fornecedor", render: (r) => <span className="font-medium">{r.fornecedor}</span> },
        { header: "Objeto", className: "text-muted-foreground", render: (r) => r.objeto },
        { header: "Vigência até", render: (r) => r.fim },
        { header: "Valor", className: "font-mono text-xs", render: (r) => r.valor },
        { header: "Status", render: (r) => <Pill tone={tone[r.status as keyof typeof tone]}>{r.status}</Pill> },
      ]}
      fields={[
        { name: "fornecedorNome", label: "Fornecedor", required: true, full: true, options: fornecedores },
        { name: "objetoContrato", label: "Objeto do Contrato", required: true, full: true, type: "textarea", placeholder: "Locação de aparelhos fixos / fornecimento de linhas móveis" },
        { name: "valorMensal", label: "Valor Mensal (R$)", required: true, type: "number", mono: true, placeholder: "0,00" },
        { name: "quantidadeAparelhosFixos", label: "Qtd. de Aparelhos Fixos", type: "number", hint: "Deixe em branco para contratos de linhas móveis." },
        { name: "dataInicioVigencia", label: "Início da Vigência", required: true, type: "date" },
        { name: "dataFimVigencia", label: "Fim da Vigência", required: true, type: "date" },
        { name: "metricasSla", label: "Métricas de SLA", full: true, type: "textarea", placeholder: "Ex: disponibilidade mínima de 99,5% ao mês" },
        { name: "contratoPdf", label: "Contrato (PDF)", full: true, type: "file" },
        { name: "status", label: "Status", required: true, options: ["Vigente", "A vencer", "Encerrado"] },
      ]}
      mapRowToForm={(r) => {
        const dFimParts = r.fim?.split("/");
        const dFimIso = dFimParts?.length === 3 ? `${dFimParts[2]}-${dFimParts[1]}-${dFimParts[0]}` : "";
        return {
          fornecedorNome: r.fornecedor,
          objetoContrato: r.objeto,
          valorMensal: r.valor.replace(/[^\d.,]/g, ""),
          dataFimVigencia: dFimIso,
          status: r.status,
        };
      }}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarContrato({ data: { ...data, id: orig.id } as any });
        }
        return criarContrato({ data: data as any });
      }}
    />
  );
}
