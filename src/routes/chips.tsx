import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import { calcularSituacaoChip } from "@/lib/domain";
import { getChips } from "@/server/queries";
import { criarChip, editarChip, excluirChip } from "@/server/mutations";

export const Route = createFileRoute("/chips")({
  head: () => ({
    meta: [
      { title: "Chips de Operadora" },
      { name: "description", content: "Cadastro de SIM cards corporativos, ICCID, IMSI, BAN e planos de dados." },
      { property: "og:title", content: "Chips de Operadora" },
      { property: "og:description", content: "Cadastro de SIM cards corporativos, ICCID, IMSI, BAN e planos de dados." },
    ],
  }),
  loader: () => getChips(),
  component: Chips,
});

function Chips() {
  const { rows, fornecedores, contratos } = Route.useLoaderData();
  const { usuario } = useAuth();

  return (
    <InventoryPage
      modulo="CHIPS"
      title="Chips de Operadora (SIM Cards)"
      subtitle="Gestão de linhas móveis, ICCID (18–22 dígitos), IMSI, BAN e disponibilidade derivada de empréstimos"
      newLabel="Novo Chip"
      modalTitle="Cadastro de Chip de Operadora"
      searchPlaceholder="Buscar por linha, ICCID, IMSI, BAN, operadora ou responsável..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) =>
        `${r.linha} ${r.numeroRaw} ${r.iccid} ${r.iccidRaw} ${r.imsi} ${r.ban} ${r.operadora} ${r.responsavel}`
      }
      getAudit={(r) => r.audit}
      deleteConfirmLabel={(r) => `Linha ${r.linha} (ICCID ${r.iccidRaw})`}
      defaultFormData={{ ativo: "true" }}
      mapRowToForm={(r) => ({
        fornecedorNome: r.operadora,
        contratoObjeto: r.contratoOption,
        numero: r.linha,
        iccid: r.iccid,
        imsi: r.imsi,
        ban: r.banRaw,
        dataAtivacao: r.dataAtivacao,
        planoDados: r.planoDados,
        franquiaVoz: r.franquiaVoz,
        cicloFaturamentoInicio: r.cicloFaturamentoInicio,
        cicloFaturamentoFim: r.cicloFaturamentoFim,
        ativo: r.ativo ? "true" : "false",
        observacoes: r.observacoes,
      })}
      onSave={async (d, isEdit, row) => {
        const payload = {
          fornecedorNome: String(d.fornecedorNome ?? ""),
          contratoObjeto: d.contratoObjeto ? String(d.contratoObjeto) : undefined,
          numero: String(d.numero ?? ""),
          iccid: String(d.iccid ?? ""),
          imsi: String(d.imsi ?? ""),
          ban: d.ban ? String(d.ban) : undefined,
          dataAtivacao: d.dataAtivacao ? String(d.dataAtivacao) : undefined,
          planoDados: d.planoDados ? String(d.planoDados) : undefined,
          franquiaVoz: d.franquiaVoz ? String(d.franquiaVoz) : undefined,
          cicloFaturamentoInicio: d.cicloFaturamentoInicio ? String(d.cicloFaturamentoInicio) : undefined,
          cicloFaturamentoFim: d.cicloFaturamentoFim ? String(d.cicloFaturamentoFim) : undefined,
          ativo: String(d.ativo ?? "true") === "true",
          observacoes: d.observacoes ? String(d.observacoes) : undefined,
          atorLogin: usuario.login,
        };
        if (isEdit && row) {
          return editarChip({ data: { id: row.id, ...payload } });
        }
        return criarChip({ data: payload });
      }}
      onDelete={(r) => excluirChip({ data: { id: r.id, atorLogin: usuario.login } })}
      columns={[
        { header: "Linha", className: "font-mono text-xs font-semibold text-navy whitespace-nowrap", render: (r) => r.linha },
        {
          header: "ICCID / IMSI",
          render: (r) => (
            <div className="font-mono text-xs">
              <div>{r.iccid}</div>
              <div className="text-[11px] text-muted-foreground">IMSI {r.imsi}</div>
            </div>
          ),
        },
        {
          header: "Operadora / BAN",
          render: (r) => (
            <div>
              <div className="text-xs font-medium text-navy">{r.operadora}</div>
              <div className="font-mono text-[11px] text-muted-foreground">BAN: {r.ban}</div>
            </div>
          ),
        },
        {
          header: "Plano",
          render: (r) => (
            <div className="text-xs">
              <div>{r.plano}</div>
              <div className="text-[11px] text-muted-foreground">Voz: {r.franquiaVozFmt}</div>
            </div>
          ),
        },
        {
          header: "Situação",
          render: (r) => {
            const sit = calcularSituacaoChip(r.ativo, r.emUso);
            return <Pill tone={sit.tone}>{sit.label}</Pill>;
          },
        },
        {
          header: "Responsável",
          className: "text-xs",
          render: (r) => (r.emUso ? <span className="font-medium text-navy">{r.responsavel}</span> : "—"),
        },
      ]}
      fields={[
        { name: "fornecedorNome", label: "Operadora / Fornecedor", required: true, options: fornecedores },
        { name: "contratoObjeto", label: "Contrato Vinculado (opcional)", options: contratos },
        { name: "numero", label: "Número da Linha (10–11 dígitos)", required: true, mono: true, mask: "phone", placeholder: "(38) 99900-0000" },
        {
          name: "iccid",
          label: "ICCID (18–22 dígitos)",
          required: true,
          mono: true,
          mask: "iccid",
          placeholder: "18-22 dígitos",
        },
        { name: "imsi", label: "IMSI (14–15 dígitos)", required: true, mono: true, mask: "imsi", placeholder: "724100000000001" },
        { name: "ban", label: "BAN / Conta Faturamento", mono: true, mask: "ban", maxLength: 30, placeholder: "BAN-2026-0001" },
        { name: "dataAtivacao", label: "Data de Ativação", type: "date" },
        {
          name: "ativo",
          label: "Status Cadastral",
          required: true,
          options: [
            { value: "true", label: "Ativo" },
            { value: "false", label: "Inativo" },
          ],
          hint: "A disponibilidade (Em Uso vs. Disponível) é derivada automaticamente dos empréstimos ativos.",
        },
        { name: "planoDados", label: "Plano de Dados", maxLength: 100, placeholder: "Ex: 30 GB Corporativo" },
        { name: "franquiaVoz", label: "Franquia de Voz", maxLength: 100, placeholder: "Ex: Ilimitado Brasil" },
        { name: "cicloFaturamentoInicio", label: "Início do Ciclo de Faturamento", type: "date" },
        { name: "cicloFaturamentoFim", label: "Fim do Ciclo de Faturamento", type: "date" },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
    />
  );
}
