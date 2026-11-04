import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, PhoneCall, CheckCircle2, AlertTriangle, Building, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { getDashboard } from "@/server/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Painel em Tempo Real — SISTEL" },
      { name: "description", content: "Monitoramento em tempo real dos ramais da rede telefônica municipal." },
      { property: "og:title", content: "Painel em Tempo Real — SISTEL" },
      { property: "og:description", content: "Monitoramento em tempo real dos ramais da rede telefônica municipal." },
    ],
  }),
  loader: () => getDashboard(),
  component: Dashboard,
});

function Kpi({ label, value, icon: Icon, tone }: { label: string; value: string; icon: typeof Search; tone: string }) {
  return (
    <div className="card-surface flex items-start justify-between p-5">
      <div>
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className={`mt-2 text-3xl font-semibold ${tone}`}>{value}</div>
      </div>
      <div className={`grid h-10 w-10 place-items-center rounded-md bg-muted ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}

function Dashboard() {
  const { total, ativos, inativos, setoresCriticos, offline } = Route.useLoaderData();
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState("todos");
  const rows = useMemo(
    () =>
      offline.filter(
        (r) =>
          (r.ramal.includes(q) || r.ip.includes(q) || r.setor.toLowerCase().includes(q.toLowerCase())) &&
          (tipo === "todos" || (tipo === "fisico" ? r.tipo === "Físico IP" : r.tipo === "Virtual")),
      ),
    [q, tipo, offline],
  );
  return (
    <AppShell>
      <PageHeader
        title="Dashboard"
        subtitle="Última varredura SIP OPTIONS há 12 segundos · intervalo de 60s"
        actions={<Btn variant="outline"><RefreshCw className="h-4 w-4" /> Atualizar</Btn>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total de Ramais Monitorados" value={String(total)} icon={PhoneCall} tone="text-navy" />
        <Kpi label="Ramais Ativos · SIP 200 OK" value={String(ativos)} icon={CheckCircle2} tone="text-success" />
        <Kpi label="Ramais Inativos · Alerta de Auditoria" value={String(inativos)} icon={AlertTriangle} tone="text-destructive" />
        <Kpi label="Setores Críticos Afetados" value={String(setoresCriticos)} icon={Building} tone="text-warning-foreground" />
      </div>

      <div className="card-surface mt-6 grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input className="field pl-9" placeholder="Buscar por número do ramal ou IP..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="field"><option>Todas as Secretarias</option><option>Saúde</option><option>Educação</option><option>Fazenda</option><option>Administração</option><option>Obras</option></select>
        <select className="field"><option>Status: Todos</option><option>Ativos</option><option>Inativos</option></select>
        <select className="field" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="todos">Tipo: Todos</option><option value="fisico">Físico</option><option value="virtual">Virtual/Softphone</option>
        </select>
      </div>

      <div className="card-surface mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive" />
            <h2 className="font-semibold text-navy">Ramais Offline</h2>
            <Pill tone="danger">{rows.length} registros</Pill>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60"><tr><Th>Ramal</Th><Th>Setor / Secretaria</Th><Th className="text-center">Tipo</Th><Th>IP / URI SIP</Th><Th className="text-center">Falhas</Th><Th>Início da Queda</Th><Th>Inatividade</Th></tr></thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.ramal} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  <Td className="font-mono font-semibold text-navy">{r.ramal}</Td>
                  <Td>{r.setor}</Td>
                  <Td className="text-center"><Pill tone={r.tipo === "Virtual" ? "info" : "neutral"}>{r.tipo}</Pill></Td>
                  <Td className="font-mono text-xs text-muted-foreground">{r.ip}</Td>
                  <Td className="text-center"><Pill tone={r.falhas >= 3 ? "danger" : "warning"}>{r.falhas}/3 Timeout</Pill></Td>
                  <Td className="whitespace-nowrap">{r.inicio}</Td>
                  <Td className="whitespace-nowrap font-medium text-destructive">{r.tempo}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
