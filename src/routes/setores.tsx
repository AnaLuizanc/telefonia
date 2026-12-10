import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldAlert, RefreshCw } from "lucide-react";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getSetores } from "@/server/queries";
import { criarSetor, editarSetor, excluirSetor } from "@/server/mutations";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/setores")({
  head: () => ({
    meta: [
      { title: "Setores — Telefonar" },
      { name: "description", content: "Gestão de setores municipais e proteção contra sobrescrita pela API de RH." },
    ],
  }),
  loader: () => getSetores(),
  component: Setores,
});

function Setores() {
  const allRows = Route.useLoaderData();
  const { usuario } = useAuth();
  const [filtroOrigem, setFiltroOrigem] = useState<string>("TODOS");

  const rows =
    filtroOrigem === "TODOS"
      ? allRows
      : allRows.filter((r) => (filtroOrigem === "LOCAL" ? r.editadoLocalmente : !r.editadoLocalmente));

  return (
    <InventoryPage
      modulo="SETORES"
      title="Setores"
      subtitle="Lotações organizacionais sincronizadas da API de RH com trava de preservação para edições locais"
      newLabel="Novo Setor"
      modalTitle="Cadastro de Setor"
      searchPlaceholder="Buscar por setor ou secretaria..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.nome} ${r.secretaria}`}
      getAudit={(r) => r.audit}
      toolbarExtra={
        <select
          className="field w-auto min-w-52"
          value={filtroOrigem}
          onChange={(e) => setFiltroOrigem(e.target.value)}
        >
          <option value="TODOS">Todos os setores ({allRows.length})</option>
          <option value="LOCAL">
            Editados localmente ({allRows.filter((r) => r.editadoLocalmente).length})
          </option>
          <option value="RH">
            Sincronizados API RH ({allRows.filter((r) => !r.editadoLocalmente).length})
          </option>
        </select>
      }
      columns={[
        { header: "Setor", render: (r) => <span className="font-medium text-navy">{r.nome}</span> },
        { header: "Secretaria", render: (r) => r.secretaria },
        {
          header: "Sincronização RH",
          render: (r) =>
            r.editadoLocalmente ? (
              <Pill tone="warning">
                <ShieldAlert className="h-3 w-3" /> Editado localmente
              </Pill>
            ) : (
              <Pill tone="info">
                <RefreshCw className="h-3 w-3" /> Sincronizado RH
              </Pill>
            ),
        },
        {
          header: "Funcionários",
          className: "text-center",
          render: (r) => <span className="font-mono">{r.funcionarios}</span>,
        },
        {
          header: "Ramais",
          className: "text-center",
          render: (r) => <Pill tone={r.ramais > 0 ? "success" : "neutral"}>{r.ramais}</Pill>,
        },
      ]}
      defaultFormData={{ editadoLocalmente: true }}
      fields={[
        { name: "nome", label: "Nome do Setor", required: true, full: true, maxLength: 100, placeholder: "Ex.: Saúde · UBS Centro" },
        { name: "secretaria", label: "Secretaria", required: true, full: true, maxLength: 100, placeholder: "Ex.: Saúde" },
        {
          name: "editadoLocalmente",
          label: "Proteção contra sincronização",
          type: "checkbox",
          full: true,
          placeholder: "Marcar como editado localmente (impede sobrescrita automática pela API de RH)",
        },
      ]}
      mapRowToForm={(r) => ({
        nome: r.nome,
        secretaria: r.secretaria,
        editadoLocalmente: r.editadoLocalmente,
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarSetor({
            data: {
              id: orig.id,
              nome: data.nome,
              secretaria: data.secretaria,
              editadoLocalmente: !!data.editadoLocalmente,
              atorLogin: usuario.login,
            },
          });
        }
        return criarSetor({
          data: {
            nome: data.nome,
            secretaria: data.secretaria,
            editadoLocalmente: !!data.editadoLocalmente,
            atorLogin: usuario.login,
          },
        });
      }}
      onDelete={(r) => excluirSetor({ data: { id: r.id, atorLogin: usuario.login } })}
      deleteConfirmLabel={(r) => `o setor "${r.nome}"`}
    />
  );
}
