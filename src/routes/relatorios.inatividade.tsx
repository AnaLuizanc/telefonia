import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, Filter, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { getInatividade } from "@/server/queries";

export const Route = createFileRoute("/relatorios/inatividade")({
  head: () => ({
    meta: [
      { title: "Relatório de Inatividade" },
      { name: "description", content: "Relatório de indisponibilidade prolongada de ramais para glosa de faturas." },
      { property: "og:title", content: "Relatório de Inatividade" },
      { property: "og:description", content: "Relatório de indisponibilidade prolongada de ramais para glosa de faturas." },
    ],
  }),
  loader: () => getInatividade(),
  component: RelatorioInatividade,
});

function RelatorioInatividade() {
  const { rows, fornecedores } = Route.useLoaderData();

  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [fornecedor, setFornecedor] = useState("TODOS");
  const [diasMinimos, setDiasMinimos] = useState("0");

  const filtered = useMemo(() => {
    const minDias = Number(diasMinimos) || 0;
    return rows.filter((r) => {
      if (dataInicio && r.quedaIso < dataInicio) return false;
      if (dataFim && r.quedaIso > dataFim) return false;
      if (fornecedor !== "TODOS" && r.fornecedor !== fornecedor) return false;
      if (r.dias < minDias) return false;
      return true;
    });
  }, [rows, dataInicio, dataFim, fornecedor, diasMinimos]);

  const totalHorasFiltrado = useMemo(
    () => filtered.reduce((acc, r) => acc + r.horas, 0),
    [filtered],
  );

  const exportarCsv = () => {
    const cabecalho = ["Ramal", "Aparelho / Fornecedor", "Setor", "Queda", "Retorno", "Horas Acumuladas", "Tempo Acumulado"];
    const linhas = filtered.map((r) => [
      r.r,
      `"${r.ap.replace(/"/g, '""')}"`,
      `"${r.setor.replace(/"/g, '""')}"`,
      r.queda,
      r.ret ?? "Em aberto",
      r.horas,
      `"${r.total}"`,
    ]);
    const conteudo = [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
    const blob = new Blob(["\uFEFF" + conteudo], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `relatorio-inatividade-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AppShell>
      <PageHeader
        title="Relatório de Inatividade para Auditoria"
        subtitle="Base para glosa (abatimento) de faturas por indisponibilidade prolongada de ramais"
        actions={
          <Btn variant="outline" onClick={exportarCsv} disabled={filtered.length === 0}>
            <Download className="h-4 w-4" /> Exportar CSV
          </Btn>
        }
      />

      <div className="card-surface grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.5fr_1fr_auto]">
        <div>
          <Label>Data Início</Label>
          <input
            type="date"
            className="field"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
          />
        </div>
        <div>
          <Label>Data Fim</Label>
          <input
            type="date"
            className="field"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
          />
        </div>
        <div>
          <Label>Fornecedor</Label>
          <select
            className="field"
            value={fornecedor}
            onChange={(e) => setFornecedor(e.target.value)}
          >
            <option value="TODOS">Todos os fornecedores</option>
            {fornecedores.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
            <option value="Softphone">Softphone (Virtual)</option>
          </select>
        </div>
        <div>
          <Label>Tempo Mínimo (dias)</Label>
          <input
            type="number"
            className="field"
            min={0}
            value={diasMinimos}
            onChange={(e) => setDiasMinimos(e.target.value)}
          />
        </div>
        <div className="flex items-end">
          <Btn
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              setDataInicio("");
              setDataFim("");
              setFornecedor("TODOS");
              setDiasMinimos("0");
            }}
          >
            <RotateCcw className="h-4 w-4" /> Limpar
          </Btn>
        </div>
      </div>

      <div className="card-surface mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-primary" />
            <div>
              <h2 className="font-semibold text-navy">Ramais com indisponibilidade registrada</h2>
              <p className="text-xs text-muted-foreground">
                {filtered.length} ocorrência(s) · {totalHorasFiltrado.toLocaleString("pt-BR")} horas acumuladas
              </p>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                <Th>Ramal</Th>
                <Th>Aparelho / Fornecedor</Th>
                <Th>Setor</Th>
                <Th>Queda</Th>
                <Th className="text-center">Retorno</Th>
                <Th className="text-right">Tempo Acumulado</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={r.id} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  <Td className="font-mono font-semibold text-navy">{r.r}</Td>
                  <Td>{r.ap}</Td>
                  <Td>{r.setor}</Td>
                  <Td className="whitespace-nowrap">{r.queda}</Td>
                  <Td className="text-center">
                    {r.ret ? <span className="whitespace-nowrap">{r.ret}</span> : <Pill tone="warning">Em aberto</Pill>}
                  </Td>
                  <Td className="whitespace-nowrap text-right font-semibold text-destructive">{r.total}</Td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <Td colSpan={6} className="py-10 text-center text-muted-foreground">
                    Nenhum registro de inatividade encontrado para os filtros informados.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
