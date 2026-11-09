import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, Phone, Smartphone, CreditCard, Search } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { getInventario } from "@/server/queries";

export const Route = createFileRoute("/relatorios/inventario")({
  head: () => ({
    meta: [
      { title: "Relatórios de Inventário" },
      { name: "description", content: "Posição consolidada do inventário de aparelhos, chips e ramais por setor." },
      { property: "og:title", content: "Relatórios de Inventário" },
      { property: "og:description", content: "Posição consolidada do inventário de aparelhos, chips e ramais por setor." },
    ],
  }),
  loader: () => getInventario(),
  component: RelatoriosInventario,
});

type RowItem = {
  setor: string;
  fixos: number;
  moveis: number;
  chips: number;
  ramais: number;
};

function exportarCsv(rowsParaExportar: RowItem[], nomeArquivo: string) {
  const cabecalho = ["Setor", "Aparelhos Fixos", "Celulares", "Chips", "Ramais", "Total de Ativos"];
  const linhas = rowsParaExportar.map((r) => [
    `"${r.setor.replace(/"/g, '""')}"`,
    r.fixos,
    r.moveis,
    r.chips,
    r.ramais,
    r.fixos + r.moveis + r.chips,
  ]);
  const conteudo = [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
  const blob = new Blob(["\uFEFF" + conteudo], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${nomeArquivo}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function RelatoriosInventario() {
  const { cards, rows } = Route.useLoaderData();
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) => r.setor.toLowerCase().includes(term));
  }, [q, rows]);

  const totaisFiltrados = useMemo(() => {
    return filtered.reduce(
      (acc, r) => {
        acc.fixos += r.fixos;
        acc.moveis += r.moveis;
        acc.chips += r.chips;
        acc.ramais += r.ramais;
        acc.totalAtivos += r.fixos + r.moveis + r.chips;
        return acc;
      },
      { fixos: 0, moveis: 0, chips: 0, ramais: 0, totalAtivos: 0 },
    );
  }, [filtered]);

  return (
    <AppShell>
      <PageHeader
        title="Relatórios de Inventário"
        subtitle="Posição consolidada de ativos cadastrados e distribuição por setor"
        actions={
          <Btn
            variant="outline"
            onClick={() =>
              exportarCsv(filtered, `relatorio-inventario-${new Date().toISOString().slice(0, 10)}`)
            }
          >
            <Download className="h-4 w-4" /> Exportar CSV
          </Btn>
        }
      />

      {/* Cards com a quantidade total de aparelhos fixos cadastrados, celulares e chips */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Card 1: Aparelhos Fixos Cadastrados */}
        <div className="card-surface flex flex-col justify-between p-5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total de Aparelhos Fixos
              </span>
              <div className="mt-2 text-3xl font-bold tracking-tight text-navy">
                {cards.fixos.total}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">cadastrados no sistema</div>
            </div>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Phone className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {cards.fixos.emUso} em uso
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-medium text-blue-600">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              {cards.fixos.disponiveis} disponíveis
            </span>
            {cards.fixos.outros > 0 && (
              <>
                <span>·</span>
                <span className="text-muted-foreground">{cards.fixos.outros} outros</span>
              </>
            )}
          </div>
        </div>

        {/* Card 2: Celulares Cadastrados */}
        <div className="card-surface flex flex-col justify-between p-5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total de Celulares
              </span>
              <div className="mt-2 text-3xl font-bold tracking-tight text-navy">
                {cards.celulares.total}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">cadastrados no sistema</div>
            </div>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Smartphone className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium text-amber-600">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {cards.celulares.emprestados} emprestados
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-medium text-blue-600">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              {cards.celulares.disponiveis} disponíveis
            </span>
            {cards.celulares.outros > 0 && (
              <>
                <span>·</span>
                <span className="text-muted-foreground">{cards.celulares.outros} outros</span>
              </>
            )}
          </div>
        </div>

        {/* Card 3: Chips Cadastrados */}
        <div className="card-surface flex flex-col justify-between p-5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total de Chips
              </span>
              <div className="mt-2 text-3xl font-bold tracking-tight text-navy">
                {cards.chips.total}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">cadastrados no sistema</div>
            </div>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-purple-500/10 text-purple-600">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {cards.chips.ativos} ativos
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-medium text-blue-600">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              {cards.chips.disponiveis} disponíveis
            </span>
            {cards.chips.outros > 0 && (
              <>
                <span>·</span>
                <span className="text-muted-foreground">{cards.chips.outros} outros</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tabela Consolidada por Setor */}
      <div className="card-surface mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="field pl-9"
              placeholder="Buscar por setor..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="text-xs text-muted-foreground">
            Exibindo <span className="font-semibold text-navy">{filtered.length}</span> de{" "}
            <span className="font-semibold text-navy">{rows.length}</span> setores com ativos
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <p className="text-sm font-medium text-navy">Nenhum setor encontrado</p>
            <p className="text-xs text-muted-foreground">
              Não encontramos nenhum setor correspondente ao termo "{q}".
            </p>
            <button
              type="button"
              onClick={() => setQ("")}
              className="mt-2 text-xs text-primary underline hover:text-primary/80"
            >
              Limpar pesquisa
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/60">
                <tr>
                  <Th>Setor</Th>
                  <Th className="text-center">Aparelhos Fixos</Th>
                  <Th className="text-center">Celulares</Th>
                  <Th className="text-center">Chips</Th>
                  <Th className="text-center">Ramais</Th>
                  <Th className="text-center">Total de Ativos</Th>
                  <Th className="text-center">Exportar</Th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((r) => (
                  <tr key={r.setor} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                    <Td>
                      <span className="font-medium text-navy">{r.setor}</span>
                    </Td>
                    <Td className="text-center font-mono">{r.fixos}</Td>
                    <Td className="text-center font-mono">{r.moveis}</Td>
                    <Td className="text-center font-mono">{r.chips}</Td>
                    <Td className="text-center font-mono">{r.ramais}</Td>
                    <Td className="text-center">
                      <Pill tone="info">{r.fixos + r.moveis + r.chips}</Pill>
                    </Td>
                    <Td className="text-center">
                      <Btn
                        variant="outline"
                        className="h-8 px-2.5 text-xs"
                        onClick={() =>
                          exportarCsv(
                            [r],
                            `inventario-${r.setor.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
                          )
                        }
                        title={`Exportar dados do setor ${r.setor}`}
                      >
                        <Download className="h-3.5 w-3.5" /> CSV
                      </Btn>
                    </Td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-border bg-muted/50 font-semibold">
                <tr>
                  <Td className="font-bold text-navy">Total Consolidado por Setores</Td>
                  <Td className="text-center font-mono text-navy">{totaisFiltrados.fixos}</Td>
                  <Td className="text-center font-mono text-navy">{totaisFiltrados.moveis}</Td>
                  <Td className="text-center font-mono text-navy">{totaisFiltrados.chips}</Td>
                  <Td className="text-center font-mono text-navy">{totaisFiltrados.ramais}</Td>
                  <Td className="text-center">
                    <Pill tone="info">{totaisFiltrados.totalAtivos}</Pill>
                  </Td>
                  <Td className="text-center" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
