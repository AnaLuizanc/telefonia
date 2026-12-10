import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import { getFornecedores } from "@/server/queries";
import { criarFornecedor, editarFornecedor, excluirFornecedor } from "@/server/mutations";

export const Route = createFileRoute("/fornecedores")({
  head: () => ({
    meta: [
      { title: "Fornecedores" },
      { name: "description", content: "Cadastro de operadoras e fornecedores de equipamentos de telefonia." },
      { property: "og:title", content: "Fornecedores" },
      { property: "og:description", content: "Cadastro de operadoras e fornecedores de equipamentos de telefonia." },
    ],
  }),
  loader: () => getFornecedores(),
  component: Fornecedores,
});

function Fornecedores() {
  const rows = Route.useLoaderData();
  const { usuario } = useAuth();

  return (
    <InventoryPage
      modulo="FORNECEDORES"
      title="Fornecedores"
      subtitle="Cadastro de operadoras e fornecedores de equipamentos"
      newLabel="Novo Fornecedor"
      modalTitle="Cadastro de Fornecedor"
      searchPlaceholder="Buscar por razão social, CNPJ ou e-mail..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.razaoSocial} ${r.cnpj} ${r.cnpjRaw} ${r.email} ${r.telefone}`}
      getAudit={(r) => r.audit}
      deleteConfirmLabel={(r) => `${r.razaoSocial} (${r.cnpj})`}
      defaultFormData={{ ativo: "true" }}
      mapRowToForm={(r) => ({
        razaoSocial: r.razaoSocial,
        cnpj: r.cnpj,
        email: r.email,
        telefone: r.telefoneRaw ? r.telefone : "",
        urlSite: r.urlSite,
        emailSuporte: r.emailSuporte,
        telefoneSuporte: r.telefoneSuporteRaw ? r.telefoneSuporte : "",
        urlSiteSuporte: r.urlSiteSuporte,
        ativo: r.ativo ? "true" : "false",
        observacoes: r.observacoes,
      })}
      onSave={async (d, isEdit, row) => {
        const payload = {
          razaoSocial: String(d.razaoSocial ?? ""),
          cnpj: String(d.cnpj ?? ""),
          email: String(d.email ?? ""),
          telefone: d.telefone ? String(d.telefone) : undefined,
          urlSite: d.urlSite ? String(d.urlSite) : undefined,
          emailSuporte: d.emailSuporte ? String(d.emailSuporte) : undefined,
          telefoneSuporte: d.telefoneSuporte ? String(d.telefoneSuporte) : undefined,
          urlSiteSuporte: d.urlSiteSuporte ? String(d.urlSiteSuporte) : undefined,
          ativo: String(d.ativo ?? "true") === "true",
          observacoes: d.observacoes ? String(d.observacoes) : undefined,
          atorLogin: usuario.login,
        };
        if (isEdit && row) {
          return editarFornecedor({ data: { id: row.id, ...payload } });
        }
        return criarFornecedor({ data: payload });
      }}
      onDelete={(r) => excluirFornecedor({ data: { id: r.id, atorLogin: usuario.login } })}
      columns={[
        { header: "Razão Social", render: (r) => <span className="font-medium text-navy">{r.razaoSocial}</span> },
        { header: "CNPJ", className: "font-mono text-xs whitespace-nowrap", render: (r) => r.cnpj },
        { header: "E-mail", className: "text-xs", render: (r) => r.email },
        { header: "Telefone", className: "font-mono text-xs whitespace-nowrap", render: (r) => r.telefone },
        { header: "Suporte", className: "font-mono text-xs whitespace-nowrap", render: (r) => r.telefoneSuporte },
        {
          header: "Status",
          render: (r) => <Pill tone={r.ativo ? "success" : "neutral"}>{r.ativo ? "Ativo" : "Inativo"}</Pill>,
        },
      ]}
      fields={[
        { name: "razaoSocial", label: "Razão Social", required: true, maxLength: 150, placeholder: "Ex: Vivo Empresas S.A." },
        {
          name: "cnpj",
          label: "CNPJ (Numérico ou Alfanumérico)",
          required: true,
          mono: true,
          mask: "cnpj",
          placeholder: "00.000.000/0001-00 ou 12.AB5.678/0001-90",
          hint: "Suporta CNPJ padrão e novo padrão alfanumérico RFB (12 alfanuméricos + 2 dígitos).",
        },
        { name: "email", label: "E-mail Comercial", required: true, mask: "email", maxLength: 100, placeholder: "contato@fornecedor.com.br" },
        { name: "telefone", label: "Telefone Comercial", mask: "phone", placeholder: "(38) 3221-0000" },
        { name: "urlSite", label: "Site Oficial", type: "url", maxLength: 255, placeholder: "https://fornecedor.com.br" },
        { name: "emailSuporte", label: "E-mail de Suporte", mask: "email", maxLength: 100, placeholder: "suporte@fornecedor.com.br" },
        {
          name: "telefoneSuporte",
          label: "Telefone de Suporte",
          mask: "phoneSuporte",
          placeholder: "0800 000 0000 ou 4003-0000",
          hint: "Aceita 8 dígitos (4003-0000), 0800 ou fixo/celular (10-11 dígitos).",
        },
        { name: "urlSiteSuporte", label: "Portal de Chamados / Suporte", type: "url", maxLength: 255, placeholder: "https://suporte.fornecedor.com.br" },
        {
          name: "ativo",
          label: "Status Cadastral",
          required: true,
          options: [
            { value: "true", label: "Ativo" },
            { value: "false", label: "Inativo" },
          ],
        },
        { name: "observacoes", label: "Observações", type: "textarea", full: true, placeholder: "SLA de atendimento, contatos extras, histórico..." },
      ]}
    />
  );
}
