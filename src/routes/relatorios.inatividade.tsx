import { createFileRoute } from "@tanstack/react-router";
import { Filter, FileDown, FileSpreadsheet } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { getInatividade } from "@/server/queries";

export const Route = createFileRoute("/relatorios/inatividade")({
  head: () => ({
    meta: [
      { title: "Relatório de Inatividade — SISTEL" },
      { name: "description", content: "Relatório de indisponibilidade prolongada de ramais para glosa de faturas." },
      { property: "og:title", content: "Relatório de Inatividade — SISTEL" },
      { property: "og:description", content: "Relatório de indisponibilidade prolongada de ramais para glosa de faturas." },
    ],
  }),
  loader: () => getInatividade(),
  component: Relatorio,
});

function Relatorio() {
  const { rows, totalHoras } = Route.useLoaderData();
  return (
    <AppShell>
      <PageHeader title="Relatório de Inatividade para Auditoria" subtitle="Base para glosa (abatimento) de faturas por indisponibilidade prolongada" />
      <div className="card-surface grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.5fr_1fr_auto]">
        <div><Label>Data Início</Label><input type="date" className="field" defaultValue="2026-10-01" /></div>
        <div><Label>Data Fim</Label><input type="date" className="field" defaultValue="2026-10-27" /></div>
        <div><Label>Fornecedor / Contrato</Label><select className="field"><option>Todos os contratos</option><option>TelVox · 012/2025</option><option>NetCom · 044/2024</option></select></div>
        <div><Label>Tempo Mínimo (dias)</Label><input type="number" className="field" defaultValue={10} min={1} /></div>
        <div className="flex items-end"><Btn variant="navy" className="w-full"><Filter className="h-4 w-4" /> Filtrar Prévia</Btn></div>
      </div>

      <div className="card-surface mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="font-semibold text-navy">Ramais com indisponibilidade prolongada</h2>
            <p className="text-xs text-muted-foreground">{rows.length} ramais · {totalHoras.toLocaleString("pt-BR")} horas acumuladas no período</p>
          </div>
          <div className="flex gap-2">
            <Btn><FileDown className="h-4 w-4" /> Exportar PDF</Btn>
            <Btn variant="outline"><FileSpreadsheet className="h-4 w-4" /> Excel</Btn>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60"><tr><Th>Ramal</Th><Th>Aparelho / Fornecedor</Th><Th>Setor</Th><Th>Queda</Th><Th className="text-center">Retorno</Th><Th className="text-right">Tempo Acumulado</Th></tr></thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.id} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  <Td className="font-mono font-semibold text-navy">{r.r}</Td>
                  <Td>{r.ap}</Td>
                  <Td>{r.setor}</Td>
                  <Td className="whitespace-nowrap">{r.queda}</Td>
                  <Td className="text-center">{r.ret ? <span className="whitespace-nowrap">{r.ret}</span> : <Pill tone="warning">Em aberto</Pill>}</Td>
                  <Td className="whitespace-nowrap text-right font-semibold text-destructive">{r.total}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
