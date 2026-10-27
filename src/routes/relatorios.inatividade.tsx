import { createFileRoute } from "@tanstack/react-router";
import { Filter, FileDown, FileSpreadsheet } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";

export const Route = createFileRoute("/relatorios/inatividade")({
  head: () => ({
    meta: [
      { title: "Relatório de Inatividade — SISTEL" },
      { name: "description", content: "Relatório de indisponibilidade prolongada de ramais para glosa de faturas." },
      { property: "og:title", content: "Relatório de Inatividade — SISTEL" },
      { property: "og:description", content: "Relatório de indisponibilidade prolongada de ramais para glosa de faturas." },
    ],
  }),
  component: Relatorio,
});

const rows = [
  { r: "4201", ap: "Softphone · TelVox Contrato 012/2025", setor: "Administração · Protocolo", queda: "15/10/2026 11:30", ret: null, total: "11d 20h (284h)" },
  { r: "5003", ap: "Yealink T31P · TelVox", setor: "Obras · Almoxarifado", queda: "22/10/2026 07:55", ret: null, total: "5d 0h (120h)" },
  { r: "1502", ap: "Grandstream GXP1610 · NetCom", setor: "Fazenda · Tributação", queda: "24/10/2026 09:05", ret: null, total: "3d 23h (95h)" },
  { r: "3020", ap: "Intelbras TIP 125 · NetCom", setor: "Educação · Secretaria", queda: "02/10/2026 08:00", ret: "14/10/2026 10:12", total: "12d 2h (290h)" },
  { r: "2207", ap: "Yealink T31P · TelVox", setor: "Saúde · Vigilância", queda: "05/10/2026 13:40", ret: "17/10/2026 09:00", total: "11d 19h (283h)" },
];

function Relatorio() {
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
            <p className="text-xs text-muted-foreground">5 ramais · 1.072 horas acumuladas no período</p>
          </div>
          <div className="flex gap-2">
            <Btn><FileDown className="h-4 w-4" /> Exportar PDF</Btn>
            <Btn variant="outline"><FileSpreadsheet className="h-4 w-4" /> Excel</Btn>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60"><tr><Th>Ramal</Th><Th>Aparelho / Fornecedor</Th><Th>Setor</Th><Th>Queda</Th><Th>Retorno</Th><Th className="text-right">Tempo Acumulado</Th></tr></thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.r} className="hover:bg-muted/40">
                  <Td className="font-mono font-semibold text-navy">{r.r}</Td>
                  <Td>{r.ap}</Td>
                  <Td>{r.setor}</Td>
                  <Td className="whitespace-nowrap">{r.queda}</Td>
                  <Td>{r.ret ? <span className="whitespace-nowrap">{r.ret}</span> : <Pill tone="warning">Em aberto</Pill>}</Td>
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
