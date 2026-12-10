import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Eye, Lock, Search, X } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { getAuditoria } from "@/server/queries";

export const Route = createFileRoute("/logs")({
  head: () => ({
    meta: [
      { title: "Auditoria do Sistema" },
      { name: "description", content: "Revisões de auditoria no padrão Hibernate Envers de todas as entidades do Telefonar." },
      { property: "og:title", content: "Auditoria do Sistema" },
      { property: "og:description", content: "Revisões de auditoria no padrão Hibernate Envers de todas as entidades do Telefonar." },
    ],
  }),
  loader: () => getAuditoria(),
  component: AuditoriaPage,
});

const OP_META = {
  CRIACAO: { label: "Criação", tone: "success" as const },
  ALTERACAO: { label: "Alteração", tone: "info" as const },
  EXCLUSAO: { label: "Exclusão", tone: "danger" as const },
};

function formatSnapshot(jsonStr: string): string {
  try {
    return JSON.stringify(JSON.parse(jsonStr), null, 2);
  } catch {
    return jsonStr;
  }
}

function AuditoriaPage() {
  const rows = Route.useLoaderData();
  const [q, setQ] = useState("");
  const [entidadeFiltro, setEntidadeFiltro] = useState("TODAS");
  const [opFiltro, setOpFiltro] = useState("TODAS");
  const [viewing, setViewing] = useState<(typeof rows)[number] | null>(null);

  const entidades = useMemo(() => Array.from(new Set(rows.map((r) => r.entidade))).sort(), [rows]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (entidadeFiltro !== "TODAS" && r.entidade !== entidadeFiltro) return false;
      if (opFiltro !== "TODAS" && r.operacao !== opFiltro) return false;
      if (
        term &&
        !`${r.revisao} ${r.entidade} ${r.entidadeId} ${r.usuarioLogin} ${r.resumo}`.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, q, entidadeFiltro, opFiltro]);

  return (
    <AppShell>
      <PageHeader
        title="Auditoria do Sistema"
        subtitle="Histórico de revisões por entidade (padrão Hibernate Envers · campos sigilosos como senhaHash e senhaSip são @NotAudited)"
      />

      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="grid w-full gap-2 sm:grid-cols-3 lg:flex lg:w-auto lg:items-center">
            <div className="relative min-w-60">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="field pl-9"
                placeholder="Buscar revisão, login, entidade ou resumo..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="field"
              value={entidadeFiltro}
              onChange={(e) => setEntidadeFiltro(e.target.value)}
              aria-label="Filtrar por entidade"
            >
              <option value="TODAS">Todas as entidades</option>
              {entidades.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
            <select
              className="field"
              value={opFiltro}
              onChange={(e) => setOpFiltro(e.target.value)}
              aria-label="Filtrar por operação"
            >
              <option value="TODAS">Todas as operações</option>
              <option value="CRIACAO">Criação</option>
              <option value="ALTERACAO">Alteração</option>
              <option value="EXCLUSAO">Exclusão</option>
            </select>
          </div>
          <span className="text-xs text-muted-foreground">
            {filtered.length} de {rows.length} revisões
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                <Th>Revisão</Th>
                <Th>Data / Hora</Th>
                <Th>Usuário (login)</Th>
                <Th>Entidade</Th>
                <Th>ID</Th>
                <Th>Operação</Th>
                <Th>Resumo</Th>
                <Th className="text-right">Snapshot</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => {
                const meta = OP_META[r.operacao] ?? { label: r.operacao, tone: "neutral" as const };
                return (
                  <tr key={r.id} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                    <Td className="font-mono text-xs font-semibold text-navy">{r.revisao}</Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted-foreground">{r.dataHora}</Td>
                    <Td className="font-mono text-xs font-medium text-navy">{r.usuarioLogin}</Td>
                    <Td className="font-medium text-navy">{r.entidade}</Td>
                    <Td className="font-mono text-xs">{r.entidadeId}</Td>
                    <Td>
                      <Pill tone={meta.tone}>{meta.label}</Pill>
                    </Td>
                    <Td className="max-w-sm truncate text-xs">{r.resumo}</Td>
                    <Td className="text-right">
                      <button
                        type="button"
                        onClick={() => setViewing(r)}
                        className="rounded-md border border-border bg-background p-2 text-muted-foreground shadow-sm hover:bg-muted hover:text-navy"
                        title="Ver snapshot da revisão"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </Td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <Td colSpan={8} className="py-8 text-center text-muted-foreground">
                    Nenhuma revisão encontrada para os filtros selecionados.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setViewing(null)} />
          <div className="card-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-navy">
                  Revisão {viewing.revisao} · {viewing.entidade} #{viewing.entidadeId}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Executada por <span className="font-mono text-foreground">{viewing.usuarioLogin}</span> em{" "}
                  {viewing.dataHora}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Pill tone={(OP_META[viewing.operacao] ?? { tone: "neutral" as const }).tone}>
                  {(OP_META[viewing.operacao] ?? { label: viewing.operacao }).label}
                </Pill>
                <span className="text-muted-foreground">{viewing.resumo}</span>
              </div>
              <div className="flex items-center gap-2 rounded-md border border-dashed bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                Campos sensíveis (<code className="font-mono">senhaHash</code>, <code className="font-mono">senha</code>,{" "}
                <code className="font-mono">senhaSip</code>) são omitidos automaticamente conforme{" "}
                <code className="font-mono">@NotAudited</code> do backend.
              </div>
              <pre className="max-h-80 overflow-auto rounded-md border bg-navy/95 p-4 font-mono text-xs text-slate-100">
                {formatSnapshot(viewing.dadosJson)}
              </pre>
            </div>
            <div className="flex justify-end border-t px-6 py-4">
              <Btn type="button" onClick={() => setViewing(null)}>
                Fechar
              </Btn>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
