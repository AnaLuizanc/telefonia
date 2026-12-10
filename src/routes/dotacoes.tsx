import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import { getDotacoes } from "@/server/queries";
import { criarDotacao, editarDotacao, excluirDotacao } from "@/server/mutations";

export const Route = createFileRoute("/dotacoes")({
  head: () => ({
    meta: [
      { title: "Dotações Orçamentárias" },
      { name: "description", content: "Cadastro de dotações orçamentárias e centros de custo de telefonia." },
      { property: "og:title", content: "Dotações Orçamentárias" },
      { property: "og:description", content: "Cadastro de dotações orçamentárias e centros de custo de telefonia." },
    ],
  }),
  loader: () => getDotacoes(),
  component: Dotacoes,
});

function Dotacoes() {
  const rows = Route.useLoaderData();
  const { usuario } = useAuth();

  return (
    <InventoryPage
      modulo="DOTACOES"
      title="Dotações Orçamentárias"
      subtitle="Centros de custo vinculados aos ramais telefônicos municipais"
      newLabel="Nova Dotação"
      modalTitle="Cadastro de Dotação"
      searchPlaceholder="Buscar por código, finalidade ou secretaria..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.nome} ${r.finalidade} ${r.secretaria}`}
      getAudit={(r) => r.audit}
      deleteConfirmLabel={(r) => `${r.nome} (${r.secretaria})`}
      mapRowToForm={(r) => ({
        nome: r.nome,
        finalidade: r.finalidadeRaw,
        secretariaResponsavel: r.secretaria,
      })}
      onSave={async (d, isEdit, row) => {
        const payload = {
          nome: String(d.nome ?? ""),
          finalidade: d.finalidade ? String(d.finalidade) : undefined,
          secretariaResponsavel: String(d.secretariaResponsavel ?? ""),
          atorLogin: usuario.login,
        };
        if (isEdit && row) {
          return editarDotacao({ data: { id: row.id, ...payload } });
        }
        return criarDotacao({ data: payload });
      }}
      onDelete={(r) => excluirDotacao({ data: { id: r.id, atorLogin: usuario.login } })}
      columns={[
        { header: "Código da Dotação", className: "font-mono text-xs font-semibold text-navy whitespace-nowrap", render: (r) => r.nome },
        { header: "Finalidade", render: (r) => r.finalidade },
        { header: "Secretaria Responsável", render: (r) => <span className="font-medium">{r.secretaria}</span> },
        {
          header: "Ramais Vinculados",
          className: "text-center",
          render: (r) => <Pill tone={r.ramais > 0 ? "info" : "neutral"}>{r.ramais}</Pill>,
        },
      ]}
      fields={[
        { name: "nome", label: "Código da Dotação", required: true, mono: true, maxLength: 100, placeholder: "Ex: 02.04.01.04.122.0002.2015" },
        { name: "secretariaResponsavel", label: "Secretaria Responsável", required: true, maxLength: 100, placeholder: "Ex: Secretaria Municipal de Administração" },
        { name: "finalidade", label: "Finalidade / Descrição (opcional)", full: true, maxLength: 200, placeholder: "Ex: Custeio de Telefonia Fixa e Link SIP" },
      ]}
    />
  );
}
