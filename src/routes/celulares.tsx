import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import {
  STATUS_CONSERVACAO_OPCOES,
  STATUS_OPERACIONAL_OPCOES,
  labelStatusConservacao,
  labelStatusOperacional,
  toneStatusOperacional,
} from "@/lib/domain";
import { getCelulares } from "@/server/queries";
import { criarCelular, editarCelular, excluirCelular } from "@/server/mutations";

export const Route = createFileRoute("/celulares")({
  head: () => ({
    meta: [
      { title: "Celulares Móveis" },
      { name: "description", content: "Inventário de smartphones corporativos por IMEI, marca e conservação." },
      { property: "og:title", content: "Celulares Móveis" },
      { property: "og:description", content: "Inventário de smartphones corporativos por IMEI, marca e conservação." },
    ],
  }),
  loader: () => getCelulares(),
  component: Celulares,
});

function Celulares() {
  const { rows, marcas } = Route.useLoaderData();
  const { usuario } = useAuth();
  const hojeIso = new Date().toISOString().slice(0, 10);

  return (
    <InventoryPage
      modulo="CELULARES"
      title="Celulares Móveis"
      subtitle="Controle de smartphones corporativos por IMEI, marca, aquisição e posse atual"
      newLabel="Novo Celular"
      modalTitle="Cadastro de Celular Móvel"
      searchPlaceholder="Buscar por IMEI, marca, modelo ou responsável..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.imei} ${r.marca} ${r.modelo} ${r.resp} ${r.setor}`}
      getAudit={(r) => r.audit}
      deleteConfirmLabel={(r) => `${r.modeloCompleto} (IMEI ${r.imei})`}
      defaultFormData={{
        statusConservacao: "BOM",
        statusOperacional: "DISPONIVEL",
      }}
      mapRowToForm={(r) => ({
        imei: r.imei,
        marcaNome: r.marca,
        modelo: r.modelo,
        dataAquisicao: r.dataAquisicao,
        statusConservacao: r.statusConservacao,
        statusOperacional: r.statusOperacional,
        observacoes: r.observacoes,
      })}
      onSave={async (d, isEdit, row) => {
        const payload = {
          imei: String(d.imei ?? ""),
          marcaNome: String(d.marcaNome ?? ""),
          modelo: String(d.modelo ?? ""),
          dataAquisicao: d.dataAquisicao ? String(d.dataAquisicao) : undefined,
          statusConservacao: String(d.statusConservacao ?? "BOM") as "OTIMO" | "BOM" | "REGULAR" | "RUIM" | "PESSIMO",
          statusOperacional: String(d.statusOperacional ?? "DISPONIVEL") as
            | "DISPONIVEL"
            | "EM_USO"
            | "EM_MANUTENCAO"
            | "COM_DEFEITO",
          observacoes: d.observacoes ? String(d.observacoes) : undefined,
          atorLogin: usuario.login,
        };
        if (isEdit && row) {
          return editarCelular({ data: { id: row.id, ...payload } });
        }
        return criarCelular({ data: payload });
      }}
      onDelete={(r) => excluirCelular({ data: { id: r.id, atorLogin: usuario.login } })}
      columns={[
        { header: "IMEI", className: "font-mono text-xs font-semibold text-navy whitespace-nowrap", render: (r) => r.imei },
        { header: "Marca / Modelo", render: (r) => <span className="font-medium text-navy">{r.modeloCompleto}</span> },
        { header: "Aquisição", className: "text-xs whitespace-nowrap", render: (r) => r.dataAquisicaoFmt },
        { header: "Conservação", className: "text-xs", render: (r) => labelStatusConservacao(r.statusConservacao) },
        {
          header: "Operacional",
          render: (r) => (
            <Pill tone={toneStatusOperacional(r.statusOperacional)}>
              {labelStatusOperacional(r.statusOperacional)}
            </Pill>
          ),
        },
        {
          header: "Posse Atual",
          render: (r) => (
            <div>
              <div className="text-xs font-medium">{r.resp}</div>
              <div className="text-[11px] text-muted-foreground">{r.setor}</div>
            </div>
          ),
        },
      ]}
      fields={[
        { name: "imei", label: "IMEI (15 dígitos)", required: true, mono: true, mask: "imei", placeholder: "354982104567891" },
        {
          name: "marcaNome",
          label: "Marca (Celular)",
          required: true,
          options: marcas,
          hint: "Gerencie marcas em Cadastros → Marcas.",
        },
        { name: "modelo", label: "Modelo", required: true, maxLength: 60, placeholder: "Ex: Galaxy A54 5G" },
        {
          name: "dataAquisicao",
          label: "Data de Aquisição (opcional)",
          type: "date",
          max: hojeIso,
          hint: "Não pode ser data futura.",
        },
        { name: "statusConservacao", label: "Estado de Conservação", required: true, options: STATUS_CONSERVACAO_OPCOES },
        { name: "statusOperacional", label: "Status Operacional", required: true, options: STATUS_OPERACIONAL_OPCOES },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
    />
  );
}
