import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/fornecedores")({
  head: () => ({
    meta: [
      { title: "Fornecedores — SISTEL" },
      { name: "description", content: "Cadastro de fornecedores e operadoras de telefonia." },
      { property: "og:title", content: "Fornecedores — SISTEL" },
      { property: "og:description", content: "Cadastro de fornecedores e operadoras de telefonia." },
    ],
  }),
  component: Fornecedores,
});

const rows = [
  { cnpj: "02.558.157/0001-62", nome: "Telefônica Brasil S.A. (Vivo)", tipo: "Operadora", contato: "contato@vivo.com.br", ativo: true },
  { cnpj: "40.432.544/0001-47", nome: "Claro S.A.", tipo: "Operadora", contato: "empresas@claro.com.br", ativo: true },
  { cnpj: "33.000.118/0001-79", nome: "Oi S.A.", tipo: "Operadora", contato: "governo@oi.com.br", ativo: false },
  { cnpj: "82.901.000/0001-27", nome: "Intelbras S.A.", tipo: "Equipamentos", contato: "vendas@intelbras.com.br", ativo: true },
  { cnpj: "12.345.678/0001-90", nome: "TecnoVoz Comércio de Telefonia", tipo: "Equipamentos", contato: "comercial@tecnovoz.com.br", ativo: true },
];

function Fornecedores() {
  return (
    <InventoryPage
      title="Fornecedores"
      subtitle="Operadoras e fornecedores de equipamentos de telefonia"
      newLabel="Novo Fornecedor"
      modalTitle="Cadastro de Fornecedor"
      searchPlaceholder="Buscar por nome ou CNPJ..."
      rows={rows}
      rowKey={(r) => r.cnpj}
      searchText={(r) => `${r.nome} ${r.cnpj} ${r.tipo}`}
      columns={[
        { header: "Razão Social", render: (r) => <span className="font-medium">{r.nome}</span> },
        { header: "CNPJ", className: "font-mono text-xs", render: (r) => r.cnpj },
        { header: "Tipo", render: (r) => <Pill tone="neutral">{r.tipo}</Pill> },
        { header: "Contato", className: "text-muted-foreground", render: (r) => r.contato },
        { header: "Status", render: (r) => <Pill tone={r.ativo ? "success" : "danger"}>{r.ativo ? "Ativo" : "Inativo"}</Pill> },
      ]}
      fields={[
        { name: "razaoSocial", label: "Razão Social", required: true, full: true, placeholder: "Nome da empresa" },
        { name: "cnpj", label: "CNPJ", required: true, mono: true, placeholder: "00.000.000/0000-00" },
        { name: "status", label: "Status", required: true, options: ["Ativo", "Inativo"] },
        { name: "email", label: "E-mail", required: true, type: "email", placeholder: "contato@empresa.com.br" },
        { name: "telefone", label: "Telefone", required: true, type: "tel", placeholder: "(00) 0000-0000" },
        { name: "urlSite", label: "Site", type: "url", full: true, placeholder: "https://" },
        { name: "emailSuporte", label: "E-mail de Suporte", type: "email", placeholder: "suporte@empresa.com.br" },
        { name: "telefoneSuporte", label: "Telefone de Suporte", type: "tel", placeholder: "0800 000 0000" },
        { name: "urlSiteSuporte", label: "Site de Suporte", type: "url", full: true, placeholder: "https://" },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
    />
  );
}
