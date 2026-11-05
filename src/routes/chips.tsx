import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getChips } from "@/server/queries";
import { criarChip, editarChip } from "@/server/mutations";

export const Route = createFileRoute("/chips")({
  head: () => ({
    meta: [
      { title: "Chips" },
      {
        name: "description",
        content: "Inventário de chips SIM, ICCID, IMSI, linhas e operadoras.",
      },
      { property: "og:title", content: "Chips" },
      {
        property: "og:description",
        content: "Inventário de chips SIM, ICCID, IMSI, linhas e operadoras.",
      },
    ],
  }),
  loader: () => getChips(),
  component: Chips,
});

const tone = {
  Ativo: "success",
  Disponível: "info",
  Bloqueado: "danger",
  Cancelado: "neutral",
} as const;

function Chips() {
  const { rows, fornecedores, contratos } = Route.useLoaderData();
  return (
    <InventoryPage
      title="Chips"
      subtitle="Cartões SIM corporativos, linhas móveis e operadoras"
      newLabel="Novo Chip"
      modalTitle="Cadastro de Chip"
      searchPlaceholder="Buscar por linha, ICCID, IMSI, BAN ou operadora..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) =>
        `${r.linha} ${r.iccid} ${r.imsi} ${r.ban} ${r.operadora} ${r.plano} ${r.franquiaVoz} ${r.contrato}`
      }
      columns={[
        { header: "Linha", className: "font-mono font-semibold", render: (r) => r.linha },
        { header: "ICCID", className: "font-mono text-xs", render: (r) => r.iccid },
        { header: "IMSI", className: "font-mono text-xs", render: (r) => r.imsi },
        { header: "Operadora", render: (r) => r.operadora },
        {
          header: "Plano / Franquia",
          render: (r) => (
            <div>
              <span>{r.plano}</span>
              {r.franquiaVoz && (
                <span className="block text-xs text-muted-foreground">{r.franquiaVoz}</span>
              )}
            </div>
          ),
        },
        { header: "BAN", className: "font-mono text-xs", render: (r) => r.ban },
        { header: "Ativação", render: (r) => r.dataAtivacaoFmt },
        {
          header: "Status",
          render: (r) => (
            <Pill tone={tone[r.status as keyof typeof tone] ?? "neutral"}>{r.status}</Pill>
          ),
        },
      ]}
      fields={[
        {
          name: "fornecedorNome",
          label: "Operadora / Fornecedor",
          required: true,
          options: fornecedores,
        },
        {
          name: "contratoObjeto",
          label: "Contrato de Telefonia",
          options: ["(Nenhum)", ...contratos],
        },
        {
          name: "numero",
          label: "Número da Linha",
          required: true,
          mono: true,
          type: "tel",
          mask: "phone",
          placeholder: "(00) 90000-0000",
        },
        {
          name: "iccid",
          label: "ICCID (SIM Card)",
          required: true,
          mono: true,
          mask: "iccid",
          placeholder: "19-20 dígitos",
        },
        {
          name: "imsi",
          label: "IMSI (Identidade Internacional)",
          required: true,
          mono: true,
          mask: "imsi",
          placeholder: "14-15 dígitos",
        },
        {
          name: "ban",
          label: "BAN (Conta de Faturamento)",
          mono: true,
          placeholder: "Número da conta",
        },
        { name: "dataAtivacao", label: "Data de Ativação", type: "date" },
        {
          name: "planoDados",
          label: "Franquia / Plano de Dados",
          placeholder: "Ex: Corporativo 20GB",
        },
        {
          name: "franquiaVoz",
          label: "Franquia de Voz / Minutos",
          placeholder: "Ex: Ilimitado ou 500 min",
        },
        { name: "cicloFaturamentoInicio", label: "Início do Ciclo de Faturamento", type: "date" },
        { name: "cicloFaturamentoFim", label: "Fim do Ciclo de Faturamento", type: "date" },
        {
          name: "status",
          label: "Status Operacional",
          required: true,
          options: ["Ativo", "Disponível", "Bloqueado", "Cancelado"],
        },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
      mapRowToForm={(r) => ({
        fornecedorNome: r.operadora,
        contratoObjeto: r.contratoOption || "(Nenhum)",
        numero: r.linha,
        iccid: r.iccid,
        imsi: r.imsi,
        ban: r.banRaw,
        dataAtivacao: r.dataAtivacao,
        planoDados: r.planoDados,
        franquiaVoz: r.franquiaVoz,
        cicloFaturamentoInicio: r.cicloFaturamentoInicio,
        cicloFaturamentoFim: r.cicloFaturamentoFim,
        status: r.status,
        observacoes: r.observacoes,
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarChip({
            data: {
              ...(data as unknown as Parameters<typeof editarChip>[0]["data"]),
              id: orig.id,
              iccidOriginal: orig.iccid,
            },
          });
        }
        return criarChip({ data: data as unknown as Parameters<typeof criarChip>[0]["data"] });
      }}
    />
  );
}
