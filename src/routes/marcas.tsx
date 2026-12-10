import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getMarcas } from "@/server/queries";
import { criarMarca, editarMarca, excluirMarca } from "@/server/mutations";
import { labelTipoMarca, TIPOS_MARCA } from "@/lib/domain";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/marcas")({
  head: () => ({
    meta: [
      { title: "Marcas — Telefonar" },
      { name: "description", content: "Cadastro normalizado de marcas de aparelhos fixos e celulares." },
    ],
  }),
  loader: () => getMarcas(),
  component: Marcas,
});

function Marcas() {
  const allRows = Route.useLoaderData();
  const { usuario } = useAuth();
  const [filtroTipo, setFiltroTipo] = useState<string>("TODOS");

  const rows =
    filtroTipo === "TODOS" ? allRows : allRows.filter((r) => r.tipo === filtroTipo);

  return (
    <InventoryPage
      modulo="MARCAS"
      title="Marcas"
      subtitle="Catálogo normalizado de marcas de aparelhos fixos e celulares móveis (unicidade por nome + tipo)"
      newLabel="Nova Marca"
      modalTitle="Cadastro de Marca"
      searchPlaceholder="Buscar por nome da marca..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.nome} ${labelTipoMarca(r.tipo)}`}
      getAudit={(r) => r.audit}
      toolbarExtra={
        <select
          className="field w-auto min-w-44"
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
        >
          <option value="TODOS">Todos os tipos ({allRows.length})</option>
          {TIPOS_MARCA.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label} ({allRows.filter((r) => r.tipo === t.value).length})
            </option>
          ))}
        </select>
      }
      columns={[
        { header: "Nome", render: (r) => <span className="font-medium text-navy">{r.nome}</span> },
        {
          header: "Tipo",
          render: (r) => (
            <Pill tone={r.tipo === "CELULAR" ? "info" : "neutral"}>{labelTipoMarca(r.tipo)}</Pill>
          ),
        },
        {
          header: "Equipamentos vinculados",
          className: "text-center",
          render: (r) => <Pill tone={r.vinculos > 0 ? "success" : "neutral"}>{r.vinculos}</Pill>,
        },
      ]}
      defaultFormData={{ tipo: "APARELHO_FIXO" }}
      fields={[
        { name: "nome", label: "Nome da Marca", required: true, maxLength: 60, placeholder: "Ex.: Yealink, Samsung" },
        { name: "tipo", label: "Tipo de Equipamento", required: true, options: TIPOS_MARCA },
      ]}
      mapRowToForm={(r) => ({
        nome: r.nome,
        tipo: r.tipo,
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarMarca({
            data: { id: orig.id, nome: data.nome, tipo: data.tipo, atorLogin: usuario.login },
          });
        }
        return criarMarca({
          data: { nome: data.nome, tipo: data.tipo, atorLogin: usuario.login },
        });
      }}
      onDelete={(r) => excluirMarca({ data: { id: r.id, atorLogin: usuario.login } })}
      deleteConfirmLabel={(r) => `a marca "${r.nome}" (${labelTipoMarca(r.tipo)})`}
    />
  );
}
