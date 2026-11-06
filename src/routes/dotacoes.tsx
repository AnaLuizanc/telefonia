import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getDotacoes } from "@/server/queries";
import { criarDotacao, editarDotacao } from "@/server/mutations";

export const Route = createFileRoute("/dotacoes")({
  head: () => ({
    meta: [
      { title: "Dotações Orçamentárias" },
      { name: "description", content: "Gerenciamento das dotações orçamentárias vinculadas aos ramais." },
      { property: "og:title", content: "Dotações Orçamentárias" },
      { property: "og:description", content: "Gerenciamento das dotações orçamentárias vinculadas aos ramais." },
    ],
  }),
  loader: () => getDotacoes(),
  component: Dotacoes,
});

function Dotacoes() {
  const rows = Route.useLoaderData();
  return (
    <InventoryPage
      title="Dotações Orçamentárias"
      subtitle="Dotações orçamentárias e secretarias responsáveis pelos ramais"
      newLabel="Nova Dotação"
      modalTitle="Cadastro de Dotação Orçamentária"
      searchPlaceholder="Buscar por código, finalidade ou secretaria..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.nome} ${r.finalidade} ${r.secretaria}`}
      columns={[
        { header: "Código", className: "font-mono font-semibold", render: (r) => r.nome },
        { header: "Finalidade", render: (r) => r.finalidade },
        { header: "Secretaria Responsável", render: (r) => <span className="font-medium">{r.secretaria}</span> },
        {
          header: "Ramais vinculados",
          render: (r) => <Pill tone={r.ramais > 0 ? "success" : "neutral"}>{r.ramais}</Pill>,
        },
      ]}
      fields={[
        { name: "nome", label: "Código da Dotação", required: true, full: true, mono: true, placeholder: "Ex.: 02.01.04.122.0001.2001" },
        { name: "finalidade", label: "Finalidade", full: true, placeholder: "Ex.: Manutenção da telefonia administrativa" },
        { name: "secretariaResponsavel", label: "Secretaria Responsável", required: true, full: true, placeholder: "Ex.: Secretaria de Administração" },
      ]}
      mapRowToForm={(r) => ({
        nome: r.nome,
        finalidade: r.finalidade === "—" ? "" : r.finalidade,
        secretariaResponsavel: r.secretaria,
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarDotacao({ data: { ...data, id: orig.id } as any });
        }
        return criarDotacao({ data: data as any });
      }}
    />
  );
}
