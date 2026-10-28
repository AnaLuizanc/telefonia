import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/contratos")({
  head: () => ({
    meta: [
      { title: "Contratos — SISTEL" },
      { name: "description", content: "Gestão de contratos com operadoras e fornecedores, com vigência e valores." },
      { property: "og:title", content: "Contratos — SISTEL" },
      { property: "og:description", content: "Gestão de contratos com operadoras e fornecedores, com vigência e valores." },
    ],
  }),
  component: Contratos,
});

const rows = [
  { numero: "012/2023", fornecedor: "Telefônica Brasil S.A. (Vivo)", objeto: "Telefonia móvel corporativa", fim: "31/12/2026", valor: "R$ 184.000,00", status: "Vigente" },
  { numero: "045/2022", fornecedor: "Claro S.A.", objeto: "Linhas móveis e dados", fim: "30/11/2026", valor: "R$ 96.500,00", status: "A vencer" },
  { numero: "003/2021", fornecedor: "Oi S.A.", objeto: "Telefonia fixa (STFC)", fim: "31/12/2024", valor: "R$ 72.000,00", status: "Encerrado" },
  { numero: "028/2024", fornecedor: "Intelbras S.A.", objeto: "Aquisição de telefones IP", fim: "15/08/2027", valor: "R$ 58.300,00", status: "Vigente" },
];

const tone = { Vigente: "success", "A vencer": "warning", Encerrado: "neutral" } as const;

function Contratos() {
  return (
    <InventoryPage
      title="Contratos"
      subtitle="Contratos com operadoras e fornecedores, vigência e valores"
      newLabel="Novo Contrato"
      modalTitle="Cadastro de Contrato"
      searchPlaceholder="Buscar por número, fornecedor ou objeto..."
      rows={rows}
      rowKey={(r) => r.numero}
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
        { name: "fornecedor", label: "Fornecedor", required: true, full: true, options: ["Telefônica Brasil S.A. (Vivo)", "Claro S.A.", "Oi S.A.", "Intelbras S.A."] },
        { name: "objetoContrato", label: "Objeto do Contrato", required: true, full: true, type: "textarea", placeholder: "Locação de aparelhos fixos / fornecimento de linhas móveis" },
        { name: "valorMensal", label: "Valor Mensal (R$)", required: true, type: "number", mono: true, placeholder: "0,00" },
        { name: "quantidadeAparelhosFixos", label: "Qtd. de Aparelhos Fixos", type: "number", hint: "Deixe em branco para contratos de linhas móveis." },
        { name: "dataInicioVigencia", label: "Início da Vigência", required: true, type: "date" },
        { name: "dataFimVigencia", label: "Fim da Vigência", required: true, type: "date" },
        { name: "metricasSla", label: "Métricas de SLA", full: true, type: "textarea", placeholder: "Ex: disponibilidade mínima de 99,5% ao mês" },
        { name: "contratoPdf", label: "Contrato (PDF)", full: true, type: "file" },
        { name: "status", label: "Status", required: true, options: ["Vigente", "A vencer", "Encerrado"] },
      ]}
    />
  );
}
