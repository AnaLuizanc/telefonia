import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  HelpCircle,
  Phone,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { labelStatusMonitoramento, toneStatusMonitoramento } from "@/lib/domain";
import { getDashboard } from "@/server/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Painel de Monitoramento" },
      { name: "description", content: "Monitoramento em tempo real da disponibilidade dos ramais SIP da rede municipal." },
      { property: "og:title", content: "Painel de Monitoramento" },
      { property: "og:description", content: "Monitoramento em tempo real da disponibilidade dos ramais SIP da rede municipal." },
    ],
  }),
  loader: () => getDashboard(),
  component: Dashboard,
});

function Dashboard() {
  const data = Route.useLoaderData();
  const router = useRouter();

  const [q, setQ] = useState("");
  const [secretaria, setSecretaria] = useState("TODAS");
  const [statusFiltro, setStatusFiltro] = useState<"TODOS" | "OFFLINE" | "ONLINE" | "NAO_VERIFICADO">("OFFLINE");
  const [tipoFiltro, setTipoFiltro] = useState("TODOS");
  const [refreshing, setRefreshing] = useState(false);

  const filtrados = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.ramais.filter((r) => {
      if (secretaria !== "TODAS" && r.secretaria !== secretaria) return false;
      if (statusFiltro !== "TODOS" && r.statusMonitoramento !== statusFiltro) return false;
      if (tipoFiltro !== "TODOS" && r.tipo !== tipoFiltro) return false;
      if (term && !`${r.ramal} ${r.setor} ${r.secretaria} ${r.ip}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [data.ramais, q, secretaria, statusFiltro, tipoFiltro]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await router.invalidate();
      toast.success("Painel atualizado");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Painel de Monitoramento"
        subtitle={`Disponibilidade SIP dos ramais ativos · Última varredura: ${data.ultimaVarredura}`}
        actions={
          <div className="flex items-center gap-2">
            {data.naoVerificados > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
                <HelpCircle className="h-3.5 w-3.5" /> {data.naoVerificados} não verificado(s)
              </span>
            )}
            <Btn variant="outline" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Atualizar
            </Btn>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Ramais Ativos
            </span>
            <Phone className="h-5 w-5 text-navy" />
          </div>
          <div className="mt-2 text-3xl font-bold text-navy">{data.total}</div>
          <div className="mt-1 text-xs text-muted-foreground">Habilitados para monitoramento</div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Online · SIP 200 OK
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-emerald-600">{data.online}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {data.total > 0 ? `${Math.round((data.online / data.total) * 100)}% de disponibilidade` : "Sem ramais"}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Offline · Alerta
            </span>
            <AlertTriangle className="h-5 w-5 text-destructive" />
          </div>
          <div className="mt-2 text-3xl font-bold text-destructive">{data.offlineCount}</div>
          <div className="mt-1 text-xs text-muted-foreground">Requerem verificação técnica</div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Setores Afetados
            </span>
            <Building2 className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-amber-600">{data.setoresCriticos}</div>
          <div className="mt-1 text-xs text-muted-foreground">Com ao menos 1 ramal offline</div>
        </div>
      </div>

      <div className="card-surface mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="font-semibold text-navy">Status de Rede dos Ramais</h2>
            <Pill tone="neutral">{filtrados.length} exibidos</Pill>
          </div>
          <div className="grid w-full gap-2 sm:grid-cols-2 lg:flex lg:w-auto lg:items-center">
            <div className="relative min-w-52">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="field pl-9"
                placeholder="Ramal, setor ou IP..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="field"
              value={secretaria}
              onChange={(e) => setSecretaria(e.target.value)}
              aria-label="Filtrar por secretaria"
            >
              <option value="TODAS">Todas as secretarias</option>
              {data.secretarias.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              className="field"
              value={statusFiltro}
              onChange={(e) => setStatusFiltro(e.target.value as typeof statusFiltro)}
              aria-label="Filtrar por status de rede"
            >
              <option value="OFFLINE">Apenas Offline</option>
              <option value="ONLINE">Apenas Online</option>
              <option value="NAO_VERIFICADO">Não Verificados</option>
              <option value="TODOS">Todos os Status</option>
            </select>
            <select
              className="field"
              value={tipoFiltro}
              onChange={(e) => setTipoFiltro(e.target.value)}
              aria-label="Filtrar por tipo"
            >
              <option value="TODOS">Todos os tipos</option>
              <option value="Físico IP">Físico IP</option>
              <option value="Virtual">Virtual</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                <Th>Ramal</Th>
                <Th>Setor / Secretaria</Th>
                <Th>Tipo</Th>
                <Th>Endpoint / IP</Th>
                <Th>Monitoramento</Th>
                <Th>Última Varredura</Th>
                <Th className="text-right">Indisponibilidade</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtrados.map((r) => (
                <tr key={r.ramal} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  <Td className="font-mono font-semibold text-navy">{r.ramal}</Td>
                  <Td>
                    <div className="font-medium text-navy">{r.setor}</div>
                    <div className="text-[11px] text-muted-foreground">{r.secretaria}</div>
                  </Td>
                  <Td>
                    <Pill tone={r.tipo === "Virtual" ? "info" : "neutral"}>{r.tipo}</Pill>
                  </Td>
                  <Td className="font-mono text-xs">{r.ip}</Td>
                  <Td>
                    <Pill tone={toneStatusMonitoramento(r.statusMonitoramento)}>
                      {labelStatusMonitoramento(r.statusMonitoramento)}
                      {r.statusMonitoramento === "OFFLINE" && r.falhas > 0 ? ` · ${r.falhas} falha(s)` : ""}
                    </Pill>
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-xs text-muted-foreground">{r.ultimaVerificacao}</Td>
                  <Td className="whitespace-nowrap text-right">
                    {r.statusMonitoramento === "OFFLINE" ? (
                      <div>
                        <div className="font-semibold text-destructive">{r.tempo}</div>
                        <div className="text-[11px] text-muted-foreground">desde {r.inicio}</div>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </Td>
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr>
                  <Td colSpan={7} className="py-10 text-center text-muted-foreground">
                    Nenhum ramal encontrado para os filtros aplicados.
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
