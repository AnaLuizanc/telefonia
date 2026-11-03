import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getFornecedores } from "@/server/queries";
import { criarFornecedor, editarFornecedor } from "@/server/mutations";

export const Route = createFileRoute("/fornecedores")({
  head: () => ({
    meta: [
      { title: "Fornecedores — SISTEL" },
      { name: "description", content: "Cadastro de fornecedores e operadoras de telefonia." },
      { property: "og:title", content: "Fornecedores — SISTEL" },
      { property: "og:description", content: "Cadastro de fornecedores e operadoras de telefonia." },
    ],
  }),
  loader: () => getFornecedores(),
  component: Fornecedores,
});

function Fornecedores() {
  const rows = Route.useLoaderData();
  return (
    <InventoryPage
      title="Fornecedores"
      subtitle="Operadoras e fornecedores de equipamentos de telefonia"
      newLabel="Novo Fornecedor"
      modalTitle="Cadastro de Fornecedor"
      searchPlaceholder="Buscar por nome ou CNPJ..."
      rows={rows}
      rowKey={(r) => r.cnpj}
      searchText={(r) => `${r.nome} ${r.cnpj} ${r.email}`}
      columns={[
        { header: "Razão Social", render: (r) => <span className="font-medium">{r.nome}</span> },
        { header: "CNPJ", className: "font-mono text-xs", render: (r) => r.cnpj },
        { header: "Telefone", className: "font-mono text-xs", render: (r) => r.telefone },
        { header: "Contato", className: "text-muted-foreground", render: (r) => r.email },
        { header: "Status", render: (r) => <Pill tone={r.ativo ? "success" : "danger"}>{r.ativo ? "Ativo" : "Inativo"}</Pill> },
      ]}
      fields={[
        { name: "razaoSocial", label: "Razão Social", required: true, full: true, placeholder: "Nome da empresa" },
        { name: "cnpj", label: "CNPJ", required: true, mono: true, mask: "cnpj", placeholder: "00.000.000/0000-00" },
        { name: "status", label: "Status", required: true, options: ["Ativo", "Inativo"] },
        { name: "email", label: "E-mail", required: true, type: "email", mask: "email", placeholder: "contato@empresa.com.br" },
        { name: "telefone", label: "Telefone", required: true, type: "tel", mask: "phone", placeholder: "(00) 0000-0000" },
        { name: "urlSite", label: "Site", type: "url", full: true, placeholder: "https://" },
        { name: "emailSuporte", label: "E-mail de Suporte", type: "email", mask: "email", placeholder: "suporte@empresa.com.br" },
        { name: "telefoneSuporte", label: "Telefone de Suporte", type: "tel", mask: "phone", placeholder: "0800 000 0000" },
        { name: "urlSiteSuporte", label: "Site de Suporte", type: "url", full: true, placeholder: "https://" },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
      mapRowToForm={(r) => ({
        razaoSocial: r.nome,
        cnpj: r.cnpj,
        status: r.ativo ? "Ativo" : "Inativo",
        telefone: r.telefone === "—" ? "" : r.telefone,
        email: r.email === "—" ? "" : r.email,
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarFornecedor({ data: { ...data, cnpjOriginal: orig.cnpj } as any });
        }
        return criarFornecedor({ data: data as any });
      }}
    />
  );
}
